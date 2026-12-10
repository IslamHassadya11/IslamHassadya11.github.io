# ReelCut server

The engine behind **islamhassadya.com/reelcut/**, an MP3/MP4 downloader and cutter.
The page lives in `/reelcut/` (served by GitHub Pages). This folder holds the API. GitHub
Pages skips folders that start with `_`, so this one isn't published on the site.

- `app/main.py`: FastAPI + yt-dlp + ffmpeg. Works with any site yt-dlp supports (1,000+), plus direct media links. Endpoints: `/api/info`, `/api/download`,
  `/api/cut` (upload a file and trim it), `/api/jobs/{id}`, `/api/jobs/{id}/file`, `/api/health`.
- Runs on the Oracle VM as the `reelcut` systemd service on `127.0.0.1:8010`. The Cloudflare
  tunnel publishes it as `https://reelcut-api.islamhassadya.com`, so the server's IP stays hidden.
- **Private:** the page asks for a password (`ACCESS_KEY`) once per browser, and the API refuses
  every request without it. The password lives only on the server, never in this public repo.
- Note: Cloudflare's free plan formally doesn't allow serving video through its network or
  tunnels. For one person's occasional downloads that's unlikely to be noticed; if Cloudflare ever
  emails about it, move file delivery to Cloudflare R2 (allowed) or a DNS-only subdomain.

## Deploying

**Once:**

1. On the server, run this and type your password when it asks:

```bash
curl -fsSL https://raw.githubusercontent.com/IslamHassadya11/islamhassadya11.github.io/main/_reelcut-server/deploy/install.sh | bash
```

2. Cloudflare: **Networking → Tunnels →** the tunnel that has `jobs.islamhassadya.com` **→ Routes → Add route → Published application**:
   subdomain `reelcut-api`, domain `islamhassadya.com`, service `http://localhost:8010`.

**After that, push to GitHub and you're done.** The server checks every 5 minutes and redeploys
when `_reelcut-server/` changes. Changes to `/reelcut/` go live through GitHub Pages as usual.
yt-dlp updates itself once a day.

## Settings

In `/opt/reelcut/reelcut.env` on the server (then `sudo systemctl restart reelcut`):

| Setting | Default | Meaning |
|---|---|---|
| `ACCESS_KEY` | asked by the installer | The password. Change it here; every browser then asks again |
| `MAX_DURATION` | `10800` | Longest video allowed, in seconds |
| `MAX_UPLOAD_MB` | `95` | Largest upload for "Cut a file" (Cloudflare's free plan stops at 100 MB) |
| `FILE_TTL` | `1800` | Seconds a finished file stays downloadable |
| `RATE_LIMIT` | `60` | Jobs per hour |
| `WORKERS` | `2` | Jobs that run at the same time |
| `ALLOWED_ORIGINS` | islamhassadya.com | Sites allowed to call the API |
| `COOKIES_FILE` | `/opt/reelcut/cookies.txt` | Cookies from a signed-in browser, for YouTube's "confirm you're not a bot" (see below) |

## YouTube says "confirm you're not a bot"

YouTube blocks cloud servers unless the request looks signed in. Use a spare Google account,
since YouTube can restrict accounts used this way.

1. In Chrome, install the extension **Get cookies.txt LOCALLY** and allow it in Incognito.
2. Open an Incognito window, sign in to YouTube, open youtube.com, and export the cookies with
   the extension. Then close the Incognito window, so YouTube doesn't replace those cookies.
3. Rename the file to `cookies.txt` and upload it:
   `scp -i oracle.key cookies.txt ubuntu@SERVER-IP:~`
4. On the server: `sudo mv ~/cookies.txt /opt/reelcut/cookies.txt`

It's used on the next download. Repeat when YouTube starts blocking again (cookies expire).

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
