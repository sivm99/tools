#!/usr/bin/env bash
# The engine for this machine, and the preview renderer for the browser. `wasm` builds only the renderer.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../engine"

if [ "${1:-}" != wasm ]; then
  cargo build --release --locked -p engine &
  engine=$!
fi
# Its own target folder, so the two builds don't wait for each other's lock.
cargo build --profile wasm --locked -p preview --target wasm32-unknown-unknown --target-dir target/preview
[ -z "${engine:-}" ] || wait "$engine"

install -d ../apps/web/public/wasm
cp target/preview/wasm32-unknown-unknown/wasm/preview.wasm ../apps/web/public/wasm/preview.wasm
