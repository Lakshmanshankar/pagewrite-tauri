#!/usr/bin/env bash
set -euo pipefail

TARGET_BIN="${1:-apps/desktop/src-tauri/target/release/pagewrite-desktop}"

if [[ ! -f "$TARGET_BIN" ]]; then
  echo "Target binary not found at $TARGET_BIN"
  exit 1
fi

NIX_LIBS=$(nix-shell --run 'echo "$LD_LIBRARY_PATH"')
FULL_RPATH="/usr/lib/x86_64-linux-gnu:/usr/lib64:/lib64:${NIX_LIBS}"

patchelf --force-rpath --set-rpath "$FULL_RPATH" "$TARGET_BIN"
echo "Successfully patched RPATH on $TARGET_BIN"
