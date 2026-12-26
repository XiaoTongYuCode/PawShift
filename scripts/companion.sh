#!/bin/bash
# Build the overlay and the settings surface from the same set of poses.
set -euo pipefail
case "$1" in
  arm64) cpu=arm64 ;;
  x64) cpu=x86_64 ;;
  *) exit 64 ;;
esac
target="$cpu-apple-macosx14.0"
dest="$2"
src=native/companion
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
flags=(-swift-version 5 -O -whole-module-optimization -target "$target")
swiftc "${flags[@]}" "$src"/core/*.swift "$src/Frames.swift" "$src/main.swift" -o "$dest/PawMotion"
cp "$src"/core/*.swift "$tmp/"
# Private preview extensions must be in the same Swift file as their type.
for t in Brain Stage; do
  cat "$src/preview/${t}Preview.swift" >> "$tmp/$t.swift"
done
headers=$(node -p "require('node-api-headers').include_dir")
xcrun clang -target "$target" -O2 -fPIC -I"$headers" -c "$src/preview/bridge.c" -o "$tmp/bridge.o"
swiftc "${flags[@]}" -emit-library -module-name PawStudio "$tmp"/*.swift "$src/preview/Studio.swift" "$tmp/bridge.o" -Xlinker -undefined -Xlinker dynamic_lookup -o "$dest/PawStudio.node"
for item in PawMotion PawStudio.node; do
  codesign --force --sign - "$dest/$item"
done
