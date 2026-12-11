"""ReelCut — MP3/MP4 downloader with online trimming.

FastAPI backend wrapping yt-dlp + ffmpeg. Jobs run in a small thread pool,
report progress over polling, and their files are deleted after FILE_TTL.
"""
from __future__ import annotations

import hmac
import json
import os
import re
import shutil
import subprocess
import tempfile
import threading
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlparse
from typing import Literal, Optional

import yt_dlp
from yt_dlp.utils import download_range_func
from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

# ---------------------------------------------------------------- config ----
WORK_DIR = Path(os.getenv("WORK_DIR", tempfile.gettempdir())) / "reelcut"
WORK_DIR.mkdir(parents=True, exist_ok=True)
FILE_TTL = int(os.getenv("FILE_TTL", "1800"))              # seconds a result is kept
MAX_DURATION = int(os.getenv("MAX_DURATION", "10800"))      # longest source allowed (s)
MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "95"))   # Cloudflare free plan caps uploads at 100 MB
WORKERS = int(os.getenv("WORKERS", "2"))
RATE_LIMIT = int(os.getenv("RATE_LIMIT", "60"))           # jobs per visitor per hour
MAX_ACTIVE = int(os.getenv("MAX_ACTIVE", "12"))           # jobs waiting or running at once
ACCESS_KEY = os.getenv("ACCESS_KEY", "").strip()      # password for the page; empty = open to all

# YouTube blocks cloud servers unless you pass a signed-in browser's cookies.
# Put an exported cookies.txt at COOKIES_FILE (default /opt/reelcut/cookies.txt);
# it's picked up on the next download, no restart needed. yt-dlp writes cookies
# back, so it works on its own copy in WORK_DIR.
COOKIES_SRC = Path(os.getenv("COOKIES_FILE", "/opt/reelcut/cookies.txt"))
if os.getenv("YTDLP_COOKIES"):
    COOKIES_SRC = WORK_DIR / "cookies-env.txt"
    COOKIES_SRC.write_text(os.environ["YTDLP_COOKIES"])


def cookies_file() -> Optional[str]:
    try:
        if not COOKIES_SRC.is_file():
            return None
        copy = WORK_DIR / "cookies.txt"
        if not copy.exists() or copy.stat().st_mtime < COOKIES_SRC.stat().st_mtime:
            shutil.copyfile(COOKIES_SRC, copy)
        return str(copy)
    except OSError:
        return None


STATIC_DIR = Path(os.getenv("STATIC_DIR", Path(__file__).parent / "static"))
ALLOWED_ORIGINS = [o.strip() for o in os.getenv(
    "ALLOWED_ORIGINS", "https://islamhassadya.com,https://www.islamhassadya.com").split(",") if o.strip()]

app = FastAPI(title="ReelCut", docs_url="/api/docs")
app.add_middleware(CORSMiddleware, allow_origins=ALLOWED_ORIGINS, allow_methods=["GET", "POST"],
                   allow_headers=["*"], allow_credentials=False, expose_headers=["Content-Disposition"])


@app.middleware("http")
async def require_key(request: Request, call_next):
    """With ACCESS_KEY set, every API call needs it (header, or ?key= for file links)."""
    path = request.url.path
    if ACCESS_KEY and path.startswith("/api/") and path not in ("/api/health", "/api/docs", "/openapi.json") \
            and request.method != "OPTIONS":
        given = request.headers.get("x-reelcut-key") or request.query_params.get("key") or ""
        if not hmac.compare_digest(given.encode(), ACCESS_KEY.encode()):
            return JSONResponse({"detail": "Wrong or missing password."}, status_code=401,
                                headers={"Access-Control-Allow-Origin": request.headers.get("origin", "")}
                                if request.headers.get("origin") in ALLOWED_ORIGINS else None)
    return await call_next(request)


pool = ThreadPoolExecutor(max_workers=WORKERS)
jobs: dict[str, dict] = {}
jobs_lock = threading.Lock()


# --------------------------------------------------------------- helpers ----
def base_opts() -> dict:
    opts = {"quiet": True, "no_warnings": True, "noplaylist": True}
    cf = cookies_file()
    if cf:
        opts["cookiefile"] = cf
    return opts


def safe_name(name: str) -> str:
    name = re.sub(r"[^\w\s.\-]", "", name, flags=re.UNICODE).strip()
    return re.sub(r"\s+", " ", name)[:120] or "reelcut"


def fmt_ts(sec: float) -> str:
    sec = int(round(sec))
    h, rem = divmod(sec, 3600)
    m, s = divmod(rem, 60)
    return f"{h}h{m:02d}m{s:02d}s" if h else f"{m}m{s:02d}s"


def update(job_id: str, **kw) -> None:
    with jobs_lock:
        if job_id in jobs:
            jobs[job_id].update(kw)


hits: dict[str, list[float]] = {}


def admit(request: Request) -> None:
    """Per-visitor rate limit and a cap on the queue, so one person can't hog the server."""
    ip = request.client.host if request.client else "?"
    if ip in ("127.0.0.1", "::1"):  # reached through the Cloudflare tunnel on this machine
        ip = request.headers.get("cf-connecting-ip") or ip
    now = time.time()
    with jobs_lock:
        recent = [t for t in hits.get(ip, []) if now - t < 3600]
        if len(recent) >= RATE_LIMIT:
            raise HTTPException(429, "You've hit the hourly limit. Try again a bit later.")
        active = sum(1 for j in jobs.values() if j["status"] in ("queued", "downloading", "processing"))
        if active >= MAX_ACTIVE:
            raise HTTPException(503, "The server is busy right now. Try again in a minute.")
        recent.append(now)
        hits[ip] = recent


def validate_range(start: Optional[float], end: Optional[float], duration: Optional[float]):
    if start is not None and start < 0:
        raise HTTPException(400, "Start time can't be negative.")
    if start is not None and end is not None and end <= start:
        raise HTTPException(400, "End time must be after start time.")
    if duration and end is not None and end > duration + 1:
        raise HTTPException(400, "End time is past the end of the media.")


def cleanup_loop() -> None:
    while True:
        time.sleep(60)
        now = time.time()
        with jobs_lock:
            expired = [k for k, j in jobs.items() if now - j["created"] > FILE_TTL]
            for k in expired:
                jobs.pop(k, None)
        for k in expired:
            shutil.rmtree(WORK_DIR / k, ignore_errors=True)


threading.Thread(target=cleanup_loop, daemon=True).start()


# ------------------------------------------------------------------ info ----
@app.get("/api/info")
def info(url: str):
    if not re.match(r"^https?://", url):
        raise HTTPException(400, "Paste a full link starting with http:// or https://")
    try:
        with yt_dlp.YoutubeDL({**base_opts(), "skip_download": True}) as ydl:
            data = ydl.extract_info(url, download=False)
    except yt_dlp.utils.DownloadError as e:
        raise HTTPException(422, clean_error(str(e)))
    if data.get("_type") == "playlist":
        entries = [e for e in (data.get("entries") or []) if e]
        if not entries:
            raise HTTPException(422, "That playlist is empty.")
        data = entries[0]

    fmts = data.get("formats") or []
    heights = sorted(
        {f["height"] for f in fmts if f.get("height") and f.get("vcodec") != "none"},
        reverse=True,
    )
    has_video = bool(heights) or any(f.get("vcodec") not in (None, "none") for f in fmts)
    if not fmts and data.get("vcodec") not in (None, "none"):
        has_video = True
    duration = data.get("duration")

    # Direct file links (generic extractor) carry no metadata: ask ffprobe.
    direct = None
    if data.get("extractor_key") == "Generic":
        direct = data.get("url") or (fmts[-1].get("url") if fmts else None)
        if direct and re.match(r"^https?://", direct):
            probe = ffprobe(direct)
            duration = duration or probe.get("duration")
            if probe.get("height"):
                heights = [probe["height"]]
            has_video = probe.get("has_video", has_video)

    return {
        "title": data.get("title") or "Untitled",
        "uploader": data.get("uploader") or data.get("channel") or urlparse(data.get("webpage_url") or url).netloc,
        "duration": duration,
        "thumbnail": data.get("thumbnail"),
        "webpage_url": data.get("webpage_url") or url,
        "heights": [h for h in heights if h >= 144][:8],
        "has_video": has_video,
        "extractor": data.get("extractor_key"),
        "view_count": data.get("view_count"),
        "preview": preview_for(data, direct),
    }


def ffprobe(url: str) -> dict:
    try:
        res = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,height",
             "-of", "json", url], capture_output=True, text=True, timeout=20)
        d = json.loads(res.stdout or "{}")
    except Exception:  # noqa: BLE001
        return {}
    streams = d.get("streams") or []
    vids = [st for st in streams if st.get("codec_type") == "video" and st.get("height")]
    out = {"has_video": bool(vids)} if streams else {}
    if vids:
        out["height"] = max(st["height"] for st in vids)
    try:
        out["duration"] = float(d["format"]["duration"])
    except (KeyError, TypeError, ValueError):
        pass
    return out


def preview_for(data: dict, direct: Optional[str]) -> Optional[dict]:
    """How the page can play the source for previewing a cut."""
    key = data.get("extractor_key") or ""
    if key == "Youtube" and data.get("id"):
        return {"type": "youtube", "id": data["id"]}
    if key == "Vimeo" and str(data.get("id", "")).isdigit():
        return {"type": "vimeo", "id": data["id"]}
    if key == "Dailymotion" and data.get("id"):
        return {"type": "dailymotion", "id": data["id"]}
    if direct:
        return {"type": "media", "url": direct}
    return None


def clean_error(msg: str) -> str:
    msg = re.sub(r"\x1b\[[0-9;]*m", "", msg).replace("ERROR: ", "")
    if "confirm you" in msg and "bot" in msg:
        return ("YouTube is blocking the server as a bot. It needs a fresh cookies.txt "
                "from a signed-in browser (see the ReelCut README).")
    if "Unsupported URL" in msg:
        return "That site or link isn't supported."
    return msg.split("\n")[0][:300]


# -------------------------------------------------------------- download ----
class DownloadReq(BaseModel):
    url: str
    kind: Literal["mp3", "mp4"] = "mp4"
    quality: str = Field("best", description="mp4: max height e.g. '720'; mp3: bitrate e.g. '320'")
    start: Optional[float] = None
    end: Optional[float] = None
    duration: Optional[float] = None
    title: Optional[str] = None


@app.post("/api/download")
def start_download(req: DownloadReq, request: Request):
    if req.duration and req.duration > MAX_DURATION:
        raise HTTPException(400, f"Media longer than {MAX_DURATION // 60} minutes isn't allowed here.")
    validate_range(req.start, req.end, req.duration)
    admit(request)
    job_id = uuid.uuid4().hex[:12]
    with jobs_lock:
        jobs[job_id] = {"status": "queued", "progress": 0, "created": time.time(),
                        "message": "Waiting in line…", "file": None, "name": None}
    pool.submit(run_download, job_id, req)
    return {"job_id": job_id}


def run_download(job_id: str, req: DownloadReq) -> None:
    out = WORK_DIR / job_id
    out.mkdir(parents=True, exist_ok=True)
    trimmed = req.start is not None or req.end is not None

    def hook(d):
        if d["status"] == "downloading":
            total = d.get("total_bytes") or d.get("total_bytes_estimate")
            pct = (d.get("downloaded_bytes", 0) / total * 100) if total else None
            update(job_id, status="downloading",
                   progress=round(min(pct, 99), 1) if pct is not None else None,
                   message="Downloading…" + (f" {d.get('_speed_str', '').strip()}" if d.get("_speed_str") else ""))
        elif d["status"] == "finished":
            update(job_id, status="processing", progress=None, message="Converting with ffmpeg…")

    opts = {
        **base_opts(),
        "outtmpl": str(out / "media.%(ext)s"),
        "progress_hooks": [hook],
        "postprocessor_hooks": [lambda d: d["status"] == "started" and
                                update(job_id, status="processing", progress=None,
                                       message="Converting with ffmpeg…")],
    }
    if req.kind == "mp3":
        bitrate = req.quality if req.quality.isdigit() else "192"
        opts.update({
            "format": "bestaudio/best",
            "postprocessors": [{"key": "FFmpegExtractAudio", "preferredcodec": "mp3",
                                "preferredquality": bitrate}],
        })
    else:
        h = req.quality if req.quality.isdigit() else "4320"
        opts.update({
            "format": (f"bv*[height<={h}][vcodec^=avc1]+ba[ext=m4a]/"
                       f"bv*[height<={h}][ext=mp4]+ba[ext=m4a]/"
                       f"bv*[height<={h}]+ba/b[height<={h}]/b"),
            "merge_output_format": "mp4",
            "postprocessors": [{"key": "FFmpegVideoRemuxer", "preferedformat": "mp4"}],
        })
    if trimmed:
        start = req.start or 0
        end = req.end if req.end is not None else float("inf")
        opts["download_ranges"] = download_range_func(None, [(start, end)])
        opts["force_keyframes_at_cuts"] = True
        update(job_id, status="downloading", progress=None, message="Grabbing your clip…")

    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            ydl.download([req.url])
        files = [p for p in out.iterdir() if p.suffix.lower() == f".{req.kind}"]
        if not files:
            raise RuntimeError("Conversion produced no file.")
        title = safe_name(req.title or "reelcut")
        suffix = f" [{fmt_ts(req.start or 0)}-{fmt_ts(req.end)}]" if trimmed and req.end else ""
        update(job_id, status="done", progress=100, message="Ready",
               file=str(files[0]), name=f"{title}{suffix}.{req.kind}",
               size=files[0].stat().st_size)
    except Exception as e:  # noqa: BLE001
        update(job_id, status="error", message=clean_error(str(e)))


# ---------------------------------------------------------------- upload ----
@app.post("/api/cut")
async def cut_upload(
    request: Request,
    file: UploadFile = File(...),
    kind: Literal["mp3", "mp4"] = Form("mp4"),
    start: Optional[float] = Form(None),
    end: Optional[float] = Form(None),
    quality: str = Form("192"),
):
    validate_range(start, end, None)
    admit(request)
    job_id = uuid.uuid4().hex[:12]
    out = WORK_DIR / job_id
    out.mkdir(parents=True, exist_ok=True)
    src = out / ("source" + Path(file.filename or "x.bin").suffix.lower()[:8])
    limit, written = MAX_UPLOAD_MB * 1024 * 1024, 0
    with src.open("wb") as fh:
        while chunk := await file.read(1024 * 1024):
            written += len(chunk)
            if written > limit:
                fh.close()
                shutil.rmtree(out, ignore_errors=True)
                raise HTTPException(413, f"Files over {MAX_UPLOAD_MB} MB aren't allowed.")
            fh.write(chunk)
    with jobs_lock:
        jobs[job_id] = {"status": "processing", "progress": None, "created": time.time(),
                        "message": "Cutting with ffmpeg…", "file": None, "name": None}
    stem = safe_name(Path(file.filename or "clip").stem)
    pool.submit(run_cut, job_id, src, kind, start, end, quality, stem)
    return {"job_id": job_id}


def run_cut(job_id, src: Path, kind, start, end, quality, stem) -> None:
    dst = src.parent / f"out.{kind}"
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"]
    if start:
        cmd += ["-ss", str(start)]
    cmd += ["-i", str(src)]
    if end is not None:
        cmd += ["-t", str(end - (start or 0))]
    if kind == "mp3":
        br = quality if quality.isdigit() else "192"
        cmd += ["-vn", "-c:a", "libmp3lame", "-b:a", f"{br}k"]
    else:
        cmd += ["-c:v", "libx264", "-preset", "veryfast", "-crf", "21",
                "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-pix_fmt", "yuv420p"]
    cmd.append(str(dst))
    try:
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=3600)
        if res.returncode != 0 or not dst.exists():
            raise RuntimeError(res.stderr.strip().splitlines()[-1] if res.stderr.strip() else "ffmpeg failed")
        src.unlink(missing_ok=True)
        suffix = f" [{fmt_ts(start or 0)}-{fmt_ts(end)}]" if end is not None else ""
        update(job_id, status="done", progress=100, message="Ready", file=str(dst),
               name=f"{stem}{suffix}.{kind}", size=dst.stat().st_size)
    except Exception as e:  # noqa: BLE001
        update(job_id, status="error", message=str(e)[:300])


# ------------------------------------------------------------------ jobs ----
@app.get("/api/jobs/{job_id}")
def job_status(job_id: str):
    job = jobs.get(job_id)
    if not job:
        raise HTTPException(404, "Job not found or expired.")
    return {k: v for k, v in job.items() if k != "file"}


@app.get("/api/jobs/{job_id}/file")
def job_file(job_id: str):
    job = jobs.get(job_id)
    if not job or job["status"] != "done" or not job.get("file"):
        raise HTTPException(404, "File not ready or expired.")
    media = "audio/mpeg" if job["file"].endswith(".mp3") else "video/mp4"
    return FileResponse(job["file"], media_type=media, filename=job["name"])


# ------------------------------------------------------------- bgutil control ----
@app.get("/api/bgutil/status")
def bgutil_status():
    try:
        res = subprocess.run(["sudo", "systemctl", "is-active", "bgutil-provider"],
                             capture_output=True, text=True, timeout=10)
        active = res.stdout.strip() == "active"
        return {"active": active}
    except Exception:
        return {"active": False}


@app.post("/api/bgutil/start")
def start_bgutil():
    try:
        subprocess.run(["sudo", "systemctl", "start", "bgutil-provider"], check=True, timeout=15)
        return {"status": "started"}
    except subprocess.CalledProcessError:
        raise HTTPException(500, "Failed to start the YouTube helper. Check the server logs.")


@app.post("/api/bgutil/stop")
def stop_bgutil():
    try:
        subprocess.run(["sudo", "systemctl", "stop", "bgutil-provider"], check=True, timeout=15)
        return {"status": "stopped"}
    except subprocess.CalledProcessError:
        raise HTTPException(500, "Failed to stop the YouTube helper.")


@app.get("/api/health")
def health():
    return JSONResponse({"ok": True, "yt_dlp": yt_dlp.version.__version__, "locked": bool(ACCESS_KEY),
                         "max_duration": MAX_DURATION, "max_upload_mb": MAX_UPLOAD_MB})


@app.get("/api/check")
def check_key():
    """Returns 200 only when the password is right (the middleware rejects it otherwise)."""
    return Response(status_code=204)


if STATIC_DIR.is_dir():  # local dev: serve the page too
    app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="static")
