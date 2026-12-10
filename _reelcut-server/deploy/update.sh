#!/usr/bin/env bash
# Runs every 5 minutes (reelcut-update.timer). Pulls the repo; if _reelcut-server/
# changed, reinstalls packages and restarts. Updates yt-dlp once a day.
set -euo pipefail
BASE=/opt/reelcut
SRC=$BASE/src
cd $SRC

before=$(git rev-parse HEAD:_reelcut-server)
git fetch -q --depth 1 origin main
git reset -q --hard origin/main
after=$(git rev-parse HEAD:_reelcut-server)

restart=0
if [ "$before" != "$after" ]; then
  echo "New ReelCut version $(git rev-parse --short HEAD), deploying"
  $BASE/venv/bin/pip install -q -U -r _reelcut-server/requirements.txt
  cp _reelcut-server/deploy/reelcut-update.service _reelcut-server/deploy/reelcut-update.timer /etc/systemd/system/
  systemctl daemon-reload
  restart=1
fi

# YouTube changes often; keep yt-dlp fresh once a day.
stamp=$BASE/.ytdlp-updated
if [ ! -f $stamp ] || [ -n "$(find $stamp -mmin +1440)" ]; then
  old=$($BASE/venv/bin/pip show yt-dlp | awk '/^Version/{print $2}')
  $BASE/venv/bin/pip install -q -U "yt-dlp[default]"
  new=$($BASE/venv/bin/pip show yt-dlp | awk '/^Version/{print $2}')
  touch $stamp
  [ "$old" != "$new" ] && { echo "yt-dlp $old -> $new"; restart=1; }
fi

[ $restart = 1 ] && systemctl restart reelcut.service
exit 0
