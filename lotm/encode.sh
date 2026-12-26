#!/bin/sh
# frames + audio + subtitles -> out/*.mp4
set -e; cd "$(dirname "$0")"; mkdir -p out
for l in uk ru; do ffmpeg -y -v error -framerate 24 -i "$FRAMES/%05d.jpg" -i "$OUT/audio_$l.wav" -vf "ass=$OUT/subs_$l.ass:fontsdir=$FONTS,format=yuv420p" -c:v libx264 -preset medium -crf 21 -maxrate 3000k -bufsize 6000k -c:a aac -b:a 192k -shortest -movflags +faststart "out/volodar-tain-1-$l.mp4"; done
