#!/bin/sh
# Build a compressed drag-to-install image from an already packaged app.
set -eu
if [ "$#" -ne 2 ] || [ ! -d "$1/Contents/MacOS" ]; then
  echo "Usage: sh scripts/dmg.sh path/to/PawShift.app output.dmg" >&2
  exit 1
fi
case "$2" in
  *.dmg) ;;
  *) echo "Use an output filename ending in .dmg" >&2; exit 1 ;;
esac
stage=$(mktemp -d "${TMPDIR:-/tmp}/pawshift-dmg.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
ditto "$1" "$stage/PawShift.app"
codesign --verify --deep --strict --all-architectures "$stage/PawShift.app"
design=$(cd "$(dirname "$0")/macos" && pwd)
test ! -e "$2" || { echo "Choose a new DMG filename" >&2; exit 1; }
swift "$design/background.swift" "$stage"
alias="$stage/Applications"
swift "$design/alias.swift" "$alias"
cat "$alias.icon/..namedfork/rsrc" > "$alias/..namedfork/rsrc"
# Keep the Finder alias flag and enable its custom folder icon.
xattr -wx com.apple.FinderInfo 666472704D414353840000000000000000000000000000000000000000000000 "$alias"
dmgbuild -s "$design/layout.py" -Dapp="$stage/PawShift.app" \
  -Dalias="$alias" -Dbackground="$stage/install.png" PawShift "$2"
hdiutil verify -quiet "$2"
