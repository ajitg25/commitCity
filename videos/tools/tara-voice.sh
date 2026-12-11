#!/usr/bin/env bash
# Gitropolis narration voice: macOS "Tara" (en_IN), free and offline, "fixed" pronunciation.
# Approved for the City Chat launch video (2026-12-11). Reuse this for future videos.
#
# Usage: videos/tools/tara-voice.sh out.wav "Gitropolis now has City Chat."
#   - writes a 48 kHz stereo WAV
#   - "Gitropolis" is respelled so Tara says it clearly ("Git-trop-oh-lis")
#   - rate 175 words/min (the approved pace; the final video was then sped up 1.25x)
set -euo pipefail
out="$1"; shift
text="$*"
# Pronunciation fixes: add more respellings here as needed.
text="${text//Gitropolis/Git-trop-oh-lis}"
text="${text//gitropolis/Git-trop-oh-lis}"
tmp="$(mktemp -t tara).aiff"
say -v Tara -r 175 -o "$tmp" "$text"
ffmpeg -loglevel error -y -i "$tmp" -ar 48000 -ac 2 "$out"
rm -f "$tmp"
