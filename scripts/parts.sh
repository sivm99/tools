# Sourced by deploy.sh. What each part is made of, and which parts differ from what is live.

SITE="https://tools.hishivam.com"
PARTS=(engine api nginx web)

sources() {
  case "$1" in
    engine) echo engine/crates/engine engine/Cargo.toml engine/Cargo.lock scripts/build-linux-engine.sh ;;
    api) echo apps/api package.json bun.lock deploy/tools-api.service ;;
    nginx) echo deploy/nginx apps/web/index.html ;;
    web) echo apps/web apps/api/src/lib package.json bun.lock engine/crates/preview engine/.cargo engine/Cargo.toml engine/Cargo.lock ;;
    *) echo "Unknown part: $1" >&2; return 1 ;;
  esac
}

# A fingerprint of the committed sources, the same on every machine.
fingerprint() { local paths; paths="$(sources "$1")"; git ls-tree -r HEAD -- $paths | git hash-object --stdin; }

# Every deploy leaves its fingerprint on the site, so a failed one is picked up by the next push.
changed() {
  local part live
  for part in "${PARTS[@]}"; do
    live="$(curl -fsS -m 10 "$SITE/.deployed/$part" 2>/dev/null || true)"
    [ "$live" = "$(fingerprint "$part")" ] || echo "$part"
  done
}
