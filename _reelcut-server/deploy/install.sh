#!/usr/bin/env bash
# One-time install of the ReelCut server on the Oracle VM (Ubuntu, Arm or x86).
# Before running it: open ports 80 and 443 in the Oracle console, and point the DNS
# record for reelcut-api.islamhassadya.com at this server (Cloudflare proxy OFF).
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

echo "==> Installing system packages"
sudo apt-get update -qq
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq git ffmpeg python3-venv unzip curl caddy iptables-persistent >/dev/null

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
  KEY=$(python3 -c "import secrets; print(secrets.token_urlsafe(9))")
  echo "ACCESS_KEY=$KEY" | sudo tee -a $BASE/reelcut.env >/dev/null
  NEW_KEY=1
fi
sudo chmod 600 $BASE/reelcut.env

echo "==> Opening ports 80 and 443 in this server's firewall"
for port in 80 443; do
  if ! sudo iptables -C INPUT -p tcp --dport $port -m state --state NEW -j ACCEPT 2>/dev/null; then
    # Oracle's Ubuntu images end the INPUT chain with a REJECT rule: insert above it.
    pos=$(sudo iptables -L INPUT --line-numbers -n | awk '/REJECT/ {print $1; exit}')
    if [ -n "$pos" ]; then
      sudo iptables -I INPUT "$pos" -p tcp --dport $port -m state --state NEW -j ACCEPT
    else
      sudo iptables -A INPUT -p tcp --dport $port -m state --state NEW -j ACCEPT
    fi
  fi
done
sudo netfilter-persistent save >/dev/null 2>&1 || true

echo "==> Setting up HTTPS for $DOMAIN (Caddy gets a free certificate by itself)"
CADDYFILE=/etc/caddy/Caddyfile
if [ -f $CADDYFILE ] && ! grep -q "ReelCut" $CADDYFILE && ! grep -q "/usr/share/caddy" $CADDYFILE; then
  echo "$CADDYFILE already has your own settings, so I left it alone. Add this to it:"
  sed "s/__DOMAIN__/$DOMAIN/" $SRC/_reelcut-server/deploy/Caddyfile
else
  sed "s/__DOMAIN__/$DOMAIN/" $SRC/_reelcut-server/deploy/Caddyfile | sudo tee $CADDYFILE >/dev/null
fi
sudo systemctl enable -q caddy
sudo systemctl reload-or-restart caddy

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
  echo "ReelCut is running."
  if curl -fsS --max-time 20 "https://$DOMAIN/api/health" >/dev/null 2>&1; then
    echo "It answers at https://$DOMAIN"
  else
    echo "https://$DOMAIN isn't answering yet. The certificate can take a minute."
    echo "If it still doesn't work, check the Oracle ports and the DNS record (proxy OFF)."
  fi
  if [ "${NEW_KEY:-0}" = 1 ]; then
    echo
    echo "  Your ReelCut password:  $KEY"
    echo
    echo "Type it once on islamhassadya.com/reelcut in each browser."
  fi
  echo "To see the password again:  sudo grep ACCESS_KEY $BASE/reelcut.env"
else
  echo "ReelCut didn't start. See the log:  sudo journalctl -u reelcut -n 50"
  exit 1
fi
