{ pkgs ? import <nixpkgs> {} }:

let
  libraries = with pkgs; [
    gtk3
    webkitgtk_4_1
    glib
    cairo
    pango
    atk
    gdk-pixbuf
    libsoup_3
    dbus
    librsvg
    libx11
    xz
  ];
in
pkgs.mkShell {
  buildInputs = with pkgs; [
    pkg-config
    patchelf
  ] ++ libraries;

  shellHook = ''
    export PATH="$HOME/.cargo/bin:$PATH"
    export LD_LIBRARY_PATH="${pkgs.lib.makeLibraryPath libraries}:$LD_LIBRARY_PATH"
  '';
}
