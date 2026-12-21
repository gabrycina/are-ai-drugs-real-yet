#!/bin/sh
# Turns rendered frames into the files the site serves.
# Usage: encode.sh <folder with wide/ and tall/> <output folder>
# A key frame every 6 frames keeps scrubbing backwards smooth; more would double the size.
set -e
for k in wide tall; do
  [ $k = wide ] && size=1920:1080 || size=780:1560
  ffmpeg -loglevel error -y -framerate 30 -i "$1/$k/%04d.png" -vf "scale=$size:flags=lanczos,format=yuv420p" \
    -c:v libx264 -preset veryslow -profile:v high -g 6 -bf 0 -crf 23 -x264-params aq-mode=3 -an -movflags +faststart "$2/$k.mp4"
  magick "$1/$k/0000.png" -resize "$(echo $size | tr : x)" -quality 58 "$2/$k.avif"
done
ls -l "$2"
