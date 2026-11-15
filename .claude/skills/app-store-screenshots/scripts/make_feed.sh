#!/bin/bash
# Turns a photo into a camera feed for Chromium's fake camera (a Y4M video), cut to 3:4 portrait like a phone camera.
#   make_feed.sh photo.jpg camera.y4m
# Then launch Chromium with --use-fake-ui-for-media-stream --use-fake-device-for-media-stream
# --use-file-for-fake-video-capture=camera.y4m and grant the camera permission. The file is large (about 80 MB):
# keep it out of the repository.
set -euo pipefail
IN=${1:?photo to show in the camera}
OUT=${2:?output .y4m}
TMP=$(mktemp --suffix=.png)
trap 'rm -f "$TMP"' EXIT
# Any input format, upright (phone photos carry their rotation in EXIF), no metadata, 3:4 portrait.
convert "$IN" -auto-orient -strip -resize 1440x1920^ -gravity center -extent 1440x1920 "$TMP"
ffmpeg -hide_banner -loglevel error -y -loop 1 -i "$TMP" -t 2 -r 10 -vf format=yuv420p "$OUT"
ls -la "$OUT"
