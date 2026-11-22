#!/usr/bin/env bash
set -euo pipefail

TARGET_BIN="${1:-apps/desktop/src-tauri/target/release/pagewrite-desktop}"

if [[ ! -f "$TARGET_BIN" ]]; then
  echo "Target binary not found at $TARGET_BIN"
  exit 1
fi

TARGET_DIR=$(dirname "$TARGET_BIN")

# Find CEF distribution directory from build artifacts
CEF_DIR=$(find apps/desktop/src-tauri/target -type d -name "cef_linux_x86_64" 2>/dev/null | head -n 1)

if [[ -n "$CEF_DIR" && -d "$CEF_DIR" ]]; then
  echo "Found CEF distribution at $CEF_DIR, copying resources into $TARGET_DIR..."
  cp -u "$CEF_DIR"/*.so* "$TARGET_DIR/" 2>/dev/null || true
  cp -u "$CEF_DIR"/*.bin "$TARGET_DIR/" 2>/dev/null || true
  cp -u "$CEF_DIR"/*.dat "$TARGET_DIR/" 2>/dev/null || true
  cp -u "$CEF_DIR"/*.pak "$TARGET_DIR/" 2>/dev/null || true
  cp -u "$CEF_DIR"/*.json "$TARGET_DIR/" 2>/dev/null || true
  if [[ -d "$CEF_DIR/locales" && ! -d "$TARGET_DIR/locales" ]]; then
    cp -r "$CEF_DIR/locales" "$TARGET_DIR/"
  fi
  # Do not place unprivileged chrome-sandbox in development/local target dirs.
  # If chrome-sandbox is found but not owned by root with mode 4755, Chromium aborts.
  # Removing it allows Chromium to use unprivileged user namespaces.
  rm -f "$TARGET_DIR/chrome-sandbox"
fi

NIX_LIBS=$(nix-shell --run 'echo "$LD_LIBRARY_PATH"')
FULL_RPATH="\$ORIGIN:/usr/lib/x86_64-linux-gnu:/usr/lib64:/lib64:${NIX_LIBS}"

run_patchelf() {
  if command -v patchelf &>/dev/null; then
    patchelf "$@"
  else
    nix-shell -p patchelf --run "patchelf $(printf ' %q' "$@")"
  fi
}

run_patchelf --force-rpath --set-rpath "$FULL_RPATH" "$TARGET_BIN"
echo "Successfully patched RPATH on $TARGET_BIN"

for lib in "$TARGET_DIR"/*.so*; do
  if [[ -f "$lib" ]]; then
    run_patchelf --force-rpath --set-rpath "$FULL_RPATH" "$lib" 2>/dev/null || true
    echo "Successfully patched RPATH on $(basename "$lib")"
  fi
done
