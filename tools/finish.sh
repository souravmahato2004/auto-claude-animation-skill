#!/bin/zsh
# Step 5 (DELIVER): loudness-normalise the voiceover (two-pass, -14 LUFS, voice untouched otherwise)
# and mux it onto the rendered parts.
# Usage: tools/finish.sh projects/<slug>   (expects audio/vo.mp3, render/parts/{clean,labels}_*.mp4, END seconds in render/END)
set -e
P="$1"; cd "$P"
END=$(cat render/END)
J=$(ffmpeg -hide_banner -i audio/vo.mp3 -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { echo "$J" | python3 -I -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -v error -y -i audio/vo.mp3 -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true,apad" \
  -t "$END" -ar 48000 -c:a aac -b:a 192k render/vo_norm.m4a
mkdir -p final
NAME=$(basename "$P")
for v in clean labels; do
  ls render/parts/${v}_*.mp4 | sort -V | sed "s#^render/parts/#file 'parts/#; s#\$#'#" > render/list_$v.txt
  ffmpeg -v error -y -f concat -safe 0 -i render/list_$v.txt -i render/vo_norm.m4a -map 0:v -map 1:a -c:v copy -c:a copy -shortest -movflags +faststart "final/${NAME}_${v}.mp4"
done
ffmpeg -hide_banner -i "final/${NAME}_labels.mp4" -af ebur128 -f null - 2>&1 | grep -A1 Integrated | tail -1
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate -of compact "final/${NAME}_labels.mp4"
# pop / flash scan: biggest frame-to-frame jumps (should only be at intended flashes)
ffmpeg -v error -i "final/${NAME}_clean.mp4" -vf "scale=108:192,format=gray" -f rawvideo - | python3 -I -c "
import sys
try:
    import numpy as np
except ImportError:
    sys.exit(0)
fps=float(sys.argv[1]); a=np.frombuffer(sys.stdin.buffer.read(),np.uint8).reshape(-1,192,108).astype(float)
d=np.abs(np.diff(a,axis=0)).mean(axis=(1,2)); idx=np.argsort(d)[::-1][:10]
print('largest frame jumps (s, size):', sorted([(round(i/fps,2),round(d[i],1)) for i in idx]))" "$(ffprobe -v error -select_streams v -show_entries stream=r_frame_rate -of csv=p=0 final/${NAME}_clean.mp4 | python3 -I -c 'import sys;a,b=sys.stdin.read().split("/");print(int(a)/int(b))')"
echo "DONE -> $P/final/"
