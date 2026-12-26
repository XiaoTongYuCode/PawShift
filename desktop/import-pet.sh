#!/bin/sh
# macOS. Input is a data file. PawShift alone validates and saves preferences.
set -eu
umask 077
[ "$#" -ge 1 ] && [ "$#" -le 2 ] || exit 64
src=$1
case "$src" in /*) ;; *) src="$PWD/$src" ;; esac
preview=${2:-}
if [ -n "$preview" ]; then
  case "$preview" in *[!0-9a-f]*) exit 64 ;; esac
  [ "${#preview}" -eq 32 ] || exit 64
  preview="$preview-"
fi
[ -f "$src" ] && [ ! -L "$src" ] && [ "$(/usr/bin/stat -f %z "$src")" -le 8192 ] ||
  { echo 'Expected a regular UTF-8 JSON file up to 8192 bytes' >&2; exit 65; }
profile=${PAWSHIFT_TEST_PROFILE:-"$HOME/Library/Application Support/PawShift"}
dir="$profile/PetInbox"
/bin/mkdir -p "$dir"
[ ! -L "$dir" ] || exit 65
job="$dir/$preview$(/usr/bin/uuidgen)"
trap '/bin/rm -f "$job.tmp"' EXIT
/bin/cat <"$src" >"$job.tmp"
/bin/mv "$job.tmp" "$job.pawcursor.json"
n=0
while [ "$n" -lt 100 ]; do
  if [ -f "$job.result.json" ]; then
    /bin/cat "$job.result.json"
    /usr/bin/grep -q '^{"ok":true,' "$job.result.json" || exit 65
    exit 0
  fi
  if [ "$n" -eq 8 ] && [ -z "${PAWSHIFT_TEST_PROFILE:-}" ]; then
    bundle=$(cd "$(/usr/bin/dirname "$0")/../.." && pwd -P)
    if [ -f "$bundle/Contents/MacOS/PawShift" ]; then /usr/bin/open -g "$bundle" || :; fi
  fi
  /bin/sleep 0.1
  n=$((n+1))
done
echo "Queued for PawShift. Check $job.result.json after it opens." >&2
exit 75
