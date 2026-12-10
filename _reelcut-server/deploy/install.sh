#!/usr/bin/env bash
# One-time install of the ReelCut server on the Oracle VM (Ubuntu, Arm or x86).
# The address reelcut-api.islamhassadya.com reaches it through your Cloudflare tunnel
# (route -> http://localhost:8010), so the server's IP stays hidden.
# Run on the server:
#   curl -fsSL https://raw.githubusercontent.com/IslamHassadya11/islamhassadya11.github.io/main/_reelcut-server/deploy/install.sh | bash
#
# After this, the server checks GitHub every 5 minutes and deploys any change to
# _reelcut-server/ by itself, and updates yt-dlp once a day. Safe to run again.
set -euo pipefail

REPO="https://github.com/IslamHassadya11/islamhassadya11.github.io.git"
BASE=/opt/reelcut
SRC=$BASE/src
RUN_USER="${SUDO_USER:-$USER}"
DOMAIN="${REELCUT_DOMAIN:-reelcut-api.islamhassadya.com}"
if [ ! -r /dev/tty ] && [ -z "${REELCUT_PASSWORD:-}" ] && ! sudo grep -qs '^ACCESS_KEY=.' $BASE/reelcut.env; then
  echo "Run this in a normal terminal so it can ask for your password."; exit 1
fi

echo "==> Installing system packages"
sudo apt-get update -qq
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq git ffmpeg python3-venv unzip curl >/dev/null

echo "==> Installing Deno (yt-dlp needs it for YouTube)"
if ! command -v deno >/dev/null 2>&1; then
  case "$(uname -m)" in
    aarch64|arm64) ARCH=aarch64 ;;
    *) ARCH=x86_64 ;;
  esac
  tmp=$(mktemp -d)
  curl -fsSL -o "$tmp/deno.zip" "https://github.com/denoland/deno/releases/latest/download/deno-$ARCH-unknown-linux-gnu.zip"
  sudo unzip -o -q "$tmp/deno.zip" -d /usr/local/bin
  rm -rf "$tmp"
fi
deno --version | head -1

echo "==> Getting the code from GitHub (only the _reelcut-server folder)"
sudo mkdir -p $BASE/work
sudo chown "$RUN_USER" $BASE/work
if [ ! -d $SRC/.git ]; then
  sudo git clone -q --depth 1 --filter=blob:none --sparse "$REPO" $SRC
  sudo git -C $SRC sparse-checkout set _reelcut-server
else
  sudo git -C $SRC fetch -q --depth 1 origin main
  sudo git -C $SRC reset -q --hard origin/main
fi

echo "==> Installing Python packages"
[ -d $BASE/venv ] || sudo python3 -m venv $BASE/venv
sudo $BASE/venv/bin/pip install -q -U pip
sudo $BASE/venv/bin/pip install -q -U -r $SRC/_reelcut-server/requirements.txt

# Settings, including the password, live here (see README). Readable by root only.
if [ ! -f $BASE/reelcut.env ]; then
  echo "# ReelCut settings (see _reelcut-server/README.md)" | sudo tee $BASE/reelcut.env >/dev/null
fi
if ! sudo grep -q '^ACCESS_KEY=.' $BASE/reelcut.env; then
  KEY="${REELCUT_PASSWORD:-}"
  while [ -z "$KEY" ]; do
    echo
    read -r -p "Choose your ReelCut password (you'll type it on the website): " KEY < /dev/tty
  done
  echo "ACCESS_KEY=$KEY" | sudo tee -a $BASE/reelcut.env >/dev/null
  echo "Password saved."
fi
sudo chmod 600 $BASE/reelcut.env

echo "==> Setting up the services"
sed "s/__USER__/$RUN_USER/" $SRC/_reelcut-server/deploy/reelcut.service | sudo tee /etc/systemd/system/reelcut.service >/dev/null
sudo cp $SRC/_reelcut-server/deploy/reelcut-update.service /etc/systemd/system/
sudo cp $SRC/_reelcut-server/deploy/reelcut-update.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable -q --now reelcut.service reelcut-update.timer
sudo systemctl restart reelcut.service

sleep 3
if curl -fsS http://127.0.0.1:8010/api/health >/dev/null; then
  echo
  echo "ReelCut is running on this server (port 8010)."
  if curl -fsS --max-time 15 "https://$DOMAIN/api/health" >/dev/null 2>&1; then
    echo "It answers at https://$DOMAIN"
  else
    echo "Last step: in Cloudflare, add the tunnel route $DOMAIN -> http://localhost:8010"
  fi
  echo "To change the password later:  sudo nano $BASE/reelcut.env  then  sudo systemctl restart reelcut"
else
  echo "ReelCut didn't start. See the log:  sudo journalctl -u reelcut -n 50"
  exit 1
fi
