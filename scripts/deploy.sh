#!/usr/bin/env bash
# Puts parts of the site live on hishivam (Tailscale SSH), each as its own release that is swapped in at once.
#   deploy.sh                      what changed since it was last deployed
#   deploy.sh web api engine nginx only these
#   deploy.sh --changed            list what changed, deploy nothing
#   deploy.sh --rollback web       back to the release before (web, api or engine)
# PREBUILT=1 skips building, for CI.
#
# On the server: /opt/tools/{api,engine}/releases/<time>, /var/www/tools.hishivam.com/releases/<time>, each with
# `current` → the live one. Settings: /etc/tools/env (root, 600), see apps/api/.env.example.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
. scripts/parts.sh

REMOTE="${REMOTE:-root@hishivam}"
WEB=/var/www/tools.hishivam.com
REL="$(date -u +%Y%m%d-%H%M%S)"
KEEP=5

log() { echo -e "\033[0;32m$1\033[0m"; }
build() { [ -n "${PREBUILT:-}" ] || "$@"; }
home() { [ "$1" = web ] && echo "$WEB" || echo "/opt/tools/$1"; }

# Runs on the server with these helpers. $1 of each is the part's folder.
remote() {
  ssh "$REMOTE" bash -s <<SH
set -euo pipefail
point() { ln -sfn "releases/\$2" "\$1/current.tmp" && mv -T "\$1/current.tmp" "\$1/current" && echo "\$1 → \$2"; }
others() { ls -1dt "\$1"/releases/*/ | sed 's#/\$##' | grep -vxF "\$(readlink -f "\$1/current")" || true; }
prune() { others "\$1" | tail -n +$KEEP | xargs -r rm -rf --; }
back() { local to; to="\$(others "\$1" | head -1)"; [ -n "\$to" ] || { echo "No other release"; exit 1; }; point "\$1" "\$(basename "\$to")"; }
restart() {
  systemctl restart tools-api
  for _ in \$(seq 40); do sleep 0.25; curl -fsS -o /dev/null http://127.0.0.1:4310/health && echo "API healthy" && return; done
  journalctl -u tools-api -n 20 --no-pager -o cat; return 1
}
mark() { install -d -m755 $WEB/deployed; echo "\$2" > "$WEB/deployed/\$1"; chmod 644 "$WEB/deployed/\$1"; }
$1
SH
}
mark() { echo "mark $1 $(fingerprint "$1")"; }

# Starts from the live release, so only what differs is sent.
upload() {
  local part="$1" dir; dir="$(home "$1")"; shift
  remote "install -d -m755 $dir/releases/$REL; [ ! -d $dir/current ] || cp -a $dir/current/. $dir/releases/$REL/"
  rsync -az --no-owner --no-group "$@" "$REMOTE:$dir/releases/$REL/"
}

deploy_engine() {
  build bash scripts/build-linux-engine.sh
  upload engine engine/dist/tools-engine
  local dir; dir="$(home engine)"
  # Every job starts the engine anew, so nothing has to restart.
  remote "chmod 755 $dir/releases/$REL/tools-engine
answer=\"\$(echo '{}' | $dir/releases/$REL/tools-engine || true)\"
[[ \"\$answer\" == *'\"ok\"'* ]] || { echo 'The engine does not start'; exit 1; }
point $dir $REL; prune $dir; $(mark engine)"
}

deploy_api() {
  build bun run --cwd apps/api build --target=bun-linux-x64
  upload api apps/api/dist/tools-api
  scp -q deploy/tools-api.service "$REMOTE:/etc/systemd/system/tools-api.service"
  local dir; dir="$(home api)"
  remote "chmod 755 $dir/releases/$REL/tools-api; systemctl daemon-reload; systemctl enable -q tools-api; point $dir $REL
if ! restart; then echo 'Putting the release before back'; back $dir; restart; exit 1; fi
prune $dir; $(mark api)"
}

deploy_web() {
  build bun run build:wasm
  build bun run --cwd apps/web build
  # Assets of earlier releases stay, so open tabs keep working.
  remote "install -d -m755 $WEB/releases/$REL; [ ! -d $WEB/current/assets ] || cp -al $WEB/current/assets $WEB/releases/$REL/assets
[ ! -d $WEB/releases/$REL/assets ] || find $WEB/releases/$REL/assets -type f -mtime +30 -delete"
  rsync -a --exclude=.DS_Store --no-owner --no-group apps/web/dist/ "$REMOTE:$WEB/releases/$REL/"
  remote "chmod -R u=rwX,go=rX $WEB/releases/$REL; point $WEB $REL; prune $WEB; $(mark web)"
}

deploy_nginx() {
  local hash; hash="$(bun scripts/theme-hash.ts)"
  sed "s|__THEME_HASH__|$hash|" deploy/nginx/tools-headers.conf | ssh "$REMOTE" "cat > /etc/nginx/snippets/tools-headers.conf.new"
  scp -q deploy/nginx/tools.hishivam.com.conf "$REMOTE:/etc/nginx/conf.d/tools.hishivam.com.conf.new"
  remote "files='/etc/nginx/snippets/tools-headers.conf /etc/nginx/conf.d/tools.hishivam.com.conf'
for f in \$files; do rm -f \$f.bak; [ ! -f \$f ] || cp -a \$f \$f.bak; mv \$f.new \$f; done
if nginx -t; then systemctl reload nginx; $(mark nginx); else
  for f in \$files; do if [ -f \$f.bak ]; then mv \$f.bak \$f; else rm -f \$f; fi; done
  echo 'nginx refused it; the old config is back'; exit 1
fi"
}

case "${1:-}" in
  --changed) changed; exit ;;
  --rollback)
    dir="$(home "${2:?web, api or engine}")"
    remote "back $dir; $([ "$2" != api ] || echo restart); rm -f $WEB/deployed/$2"
    exit ;;
esac

[ -z "$(git status --porcelain)" ] || { echo "Commit first: a release is recorded by what is committed."; exit 1; }
parts="${*:-$(changed)}"
[ -n "$parts" ] || { log "Everything is live already"; exit; }
for part in "${PARTS[@]}"; do
  [[ " $(echo $parts) " == *" $part "* ]] || continue
  log "▸ $part"
  "deploy_$part"
done
curl -fsS -m 15 -o /dev/null "$SITE/" && log "✓ $SITE"
