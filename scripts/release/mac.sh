#!/bin/bash
# Sign an isolated copy, staple the ticket and inspect the shipped disk image.
set -euo pipefail
work=$1
arch=$2
version=$3
out=$4
identity=$5
profile=$6
name="PawShift-$version-macOS-$arch.dmg"
image="$work/$name"
mkdir -p "$work/image" "$work/mount"
if [[ ! -f "$out/$name" ]]; then
  ditto "dist/PawShift-darwin-$arch/PawShift.app" "$work/image/PawShift.app"
  python3 scripts/release/sign.py "$work" "$identity"
  sh scripts/dmg.sh "$work/image/PawShift.app" "$image"
  codesign --sign "$identity" --timestamp "$image"
  xcrun notarytool submit "$image" --keychain-profile "$profile" --wait --output-format json > "$out/notary-$arch.json"
  python3 -c 'import json,sys; sys.exit(json.load(open(sys.argv[1]))["status"] != "Accepted")' "$out/notary-$arch.json"
  xcrun stapler staple "$image"
else
  image="$out/$name"
fi
xcrun stapler validate "$image"
spctl -a -t open --context context:primary-signature -vv "$image"
hdiutil verify -quiet "$image"
hdiutil attach -readonly -nobrowse -mountpoint "$work/mount" "$image" >/dev/null
trap 'hdiutil detach "$work/mount" -quiet' EXIT
app="$work/mount/PawShift.app"
codesign --verify --deep --strict --all-architectures "$app"
codesign -dv --verbose=4 "$app" 2>&1 | grep -Fx 'TeamIdentifier=2HLNAHGU24'
spctl -a -t execute -vv "$app"
test "$(defaults read "$app/Contents/Info" CFBundleShortVersionString)" = "$version"
test "$(defaults read "$app/Contents/Info" CFBundleIdentifier)" = studio.pawshift.companion
cpu=$arch
if [[ "$cpu" == x64 ]]; then cpu=x86_64; fi
test "$(lipo -archs "$app/Contents/MacOS/PawShift")" = "$cpu"
for helper in PawMotion PawStudio.node PawUpdate; do
  test "$(lipo -archs "$app/Contents/Resources/$helper")" = "$cpu"
  codesign --verify --strict "$app/Contents/Resources/$helper"
done
if [[ "$image" != "$out/$name" ]]; then
  cmp "$app/Contents/Resources/app.asar" "$work/image/PawShift.app/Contents/Resources/app.asar"
  cp "$image" "$out/$name.tmp"
  mv "$out/$name.tmp" "$out/$name"
fi
