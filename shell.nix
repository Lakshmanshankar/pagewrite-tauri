{ pkgs ? import <nixpkgs> {} }:

let
  libraries = with pkgs; [
    gtk4
    glib
    cairo
    pango
    atk
    at-spi2-core
    gdk-pixbuf
    graphene
    wayland
    dbus
    librsvg
    libx11
    libxcomposite
    libxdamage
    libxext
    libxfixes
    libxrandr
    libxcb
    libxcursor
    libxi
    libxtst
    libxrender
    libxscrnsaver
    mesa
    libGL
    libgbm
    alsa-lib
    nspr
    nss
    cups
    libxkbcommon
    udev
    libdrm
    expat
    fontconfig
    freetype
  ];
in
pkgs.mkShell {
  buildInputs = with pkgs; [
    pkg-config
    patchelf
    cmake
    ninja
  ] ++ libraries;

  shellHook = ''
    export PATH="$HOME/.cargo/bin:$PATH"
    export LD_LIBRARY_PATH="${pkgs.lib.makeLibraryPath libraries}:$PWD/apps/desktop/src-tauri/target/debug:$PWD/apps/desktop/src-tauri/target/release:$LD_LIBRARY_PATH"
  '';
}
