#!/bin/zsh
# 3D finish: voiceover two-pass loudnorm (-14 LUFS, TP -1.5) + silence pad to the video length, mux, QA.
# Usage: tools/finish3d.sh projects/<slug> <out-name>     (reads render/video.mp4 + audio/vo.mp3, writes final/<out-name>_clean.mp4)
set -e
P="$1"; N="$2"
V="$P/render/video.mp4"; A="$P/audio/vo.mp3"; O="$P/final/${N}_clean.mp4"; mkdir -p "$P/final"
J=$(ffmpeg -hide_banner -i "$A" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$J" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
VD=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")
ffmpeg -v error -y -i "$A" -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000,apad=whole_dur=$VD" -c:a aac -b:a 256k "$P/audio/vo_norm.m4a"
ffmpeg -v error -y -i "$V" -i "$P/audio/vo_norm.m4a" -map 0:v:0 -map 1:a:0 -c:v copy -c:a copy -shortest "$O"
echo "== $O"; ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate -of compact "$O"
ffmpeg -hide_banner -i "$O" -af ebur128=peak=true -f null - 2>&1 | grep -A12 "Summary" | grep -E "I:|Peak:"
