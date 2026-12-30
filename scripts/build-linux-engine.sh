#!/usr/bin/env bash
# A static linux-x64 engine in engine/dist. Everything in it is Rust, so this also works from a Mac.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../engine"

target=x86_64-unknown-linux-musl
rustup target add "$target" >/dev/null 2>&1
export CARGO_TARGET_X86_64_UNKNOWN_LINUX_MUSL_LINKER=rust-lld
export RUSTFLAGS="-C target-cpu=x86-64-v3"
cargo build --profile dist --locked -p engine --target "$target" --target-dir target/linux
install -d dist
cp "target/linux/$target/dist/tools-engine" dist/tools-engine
