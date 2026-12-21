#!/bin/sh
# Turns rendered frames into the files the site serves.
# Each frame holds the picture above and its mask, at half size, below.
# Usage: encode.sh <folder with wide/ wide-mask/ tall/ tall-mask/> <output folder>
# A key frame every 6 frames keeps scrubbing backwards smooth; more would double the size.
set -e
for k in wide tall; do
  [ $k = wide ] && size=1920:1080 || size=780:1560
  [ $k = wide ] && half=960:540 || half=390:780
  ffmpeg -loglevel error -y -framerate 30 -i "$1/$k/%04d.png" -framerate 30 -i "$1/$k-mask/%04d.png" \
    -filter_complex "[0]scale=$size:flags=lanczos,format=yuv420p,pad=iw:ih*3/2:0:0:white[p];[1]scale=$half:flags=lanczos,format=yuv420p[m];[p][m]overlay=0:H*2/3" \
    -c:v libx264 -preset veryslow -profile:v high -g 6 -bf 0 -crf 23 -x264-params aq-mode=3 -an -movflags +faststart "$2/$k.mp4"
  magick "$1/$k/0000.png" -resize "$(echo $size | tr : x)" -quality 58 "$2/$k.avif"
done
ls -l "$2"
