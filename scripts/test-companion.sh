#!/bin/bash
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp native/companion/core/*.swift "$tmp/"
for t in Brain Stage; do
  cat "native/companion/preview/${t}Preview.swift" >> "$tmp/$t.swift"
done
swiftc -O -whole-module-optimization -swift-version 5 "$tmp"/*.swift native/companion/Frames.swift tests/companion/main.swift -o "$tmp/check"
"$tmp/check"
