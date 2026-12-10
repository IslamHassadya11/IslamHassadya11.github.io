# ReelCut server

The engine behind **islamhassadya.com/reelcut/**, an MP3/MP4 downloader and cutter.
The page lives in `/reelcut/` (served by GitHub Pages). This folder holds the API. GitHub
Pages skips folders that start with `_`, so this one isn't published on the site.

- `app/main.py`: FastAPI + yt-dlp + ffmpeg. Works with any site yt-dlp supports (1,000+), plus direct media links. Endpoints: `/api/info`, `/api/download`,
  `/api/cut` (upload a file and trim it), `/api/jobs/{id}`, `/api/jobs/{id}/file`, `/api/health`.
- Runs on the Oracle VM as the `reelcut` systemd service on `127.0.0.1:8010`, with Caddy in front
  of it for HTTPS at `https://reelcut-api.islamhassadya.com`. That name points straight at the
  server (Cloudflare proxy **off**): Cloudflare's free plan doesn't allow serving video through
  its network or tunnels.
- **Private:** the page asks for a password (`ACCESS_KEY`) once per browser, and the API refuses
  every request without it.

## Deploying

**Once:**

1. Oracle console: the instance's subnet → Security List → add two ingress rules, source
   `0.0.0.0/0`, TCP, destination ports `80` and `443`.
2. Cloudflare DNS: add an `A` record `reelcut-api` → the server's public IP, proxy status
   **DNS only** (grey cloud).
3. On the server:

```bash
curl -fsSL https://raw.githubusercontent.com/IslamHassadya11/islamhassadya11.github.io/main/_reelcut-server/deploy/install.sh | bash
```

It installs everything, opens the ports in the server's own firewall, gets the HTTPS
certificate, and prints your password.

**After that, push to GitHub and you're done.** The server checks every 5 minutes and redeploys
when `_reelcut-server/` changes. Changes to `/reelcut/` go live through GitHub Pages as usual.
yt-dlp updates itself once a day.

## Settings

In `/opt/reelcut/reelcut.env` on the server (then `sudo systemctl restart reelcut`):

| Setting | Default | Meaning |
|---|---|---|
| `ACCESS_KEY` | made by the installer | The password. Change it here; every browser then asks again |
| `MAX_DURATION` | `10800` | Longest video allowed, in seconds |
| `MAX_UPLOAD_MB` | `1024` | Largest upload for "Cut a file" |
| `FILE_TTL` | `1800` | Seconds a finished file stays downloadable |
| `RATE_LIMIT` | `60` | Jobs per hour |
| `WORKERS` | `2` | Jobs that run at the same time |
| `ALLOWED_ORIGINS` | islamhassadya.com | Sites allowed to call the API |
| `YTDLP_COOKIES` | none | Contents of a `cookies.txt`, if a site asks you to sign in or YouTube says "confirm you're not a bot" |

## Handy commands

```bash
sudo journalctl -u reelcut -f              # live log
sudo journalctl -u reelcut-update -n 20    # what the auto-deploy did
sudo systemctl start reelcut-update        # deploy right now instead of waiting 5 minutes
sudo grep ACCESS_KEY /opt/reelcut/reelcut.env   # show the password
```

## Running it on your computer

```bash
pip install -r requirements.txt
cd app && STATIC_DIR=../../reelcut ALLOWED_ORIGINS=http://localhost:8010 uvicorn main:app --port 8010
```

Then open http://localhost:8010 and set `window.REELCUT_API = ""` in `reelcut/config.js` while testing.

Only download content you own or have permission to use.
