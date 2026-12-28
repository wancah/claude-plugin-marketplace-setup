#!/bin/sh
# Two-pass loudness to -14 LUFS, limited in true peak; works with ffmpeg 6 (the library's mux.sh needs 7)
set -e
cd "$(dirname "$0")"
M=$(ffmpeg -hide_banner -nostats -i out/mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=14:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
G=$(echo "$M" | sed -n 's/.*"input_i" : "\(.*\)".*/\1/p' | awk '{printf "%.2f", -14 - $1 + 0.4}')
ffmpeg -y -loglevel error -i out/video.mp4 -i out/mix.wav -filter_complex "[0:v]noise=c0s=1:allf=t,scale=in_range=tv:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p[v];[1:a]volume=${G}dB,aresample=192000,alimiter=limit=0.80:attack=4:release=120:level=disabled:latency=1,aresample=48000[a]" \
  -map "[v]" -map "[a]" -c:v libx264 -preset medium -crf 18 -r 30 -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -t 50 -movflags +faststart in-the-picture.mp4
ffmpeg -y -loglevel error -ss 39.8 -i in-the-picture.mp4 -frames:v 1 -q:v 2 poster.jpg
ffmpeg -hide_banner -nostats -i in-the-picture.mp4 -vn -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|LRA|Peak):"
