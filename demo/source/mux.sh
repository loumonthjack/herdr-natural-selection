#!/bin/bash
set -euo pipefail

encode() {
    local output="$1" bitrate="$2"
    shift 2
    ffmpeg -hide_banner -loglevel error -i picture.mp4 \
        -f f32le -ar 48000 -ac 2 -i audio.f32 -f ffmetadata -i chapters.txt -i story.srt \
        -map 0:v:0 -map 1:a:0 -map 3:s:0 -map_metadata 2 -map_chapters 2 \
        "$@" -c:a aac -b:a "$bitrate" -af volume=1dB \
        -c:s mov_text -disposition:s:0 0 -metadata:s:s:0 language=eng \
        -metadata:s:s:0 handler_name="English descriptions" \
        -movflags +faststart -y "$output"
}
encode Natural-Selection.mp4 224k -c:v copy
encode Natural-Selection-720p.mp4 144k -vf 'scale=1280:720:flags=lanczos' \
    -c:v libx264 -threads 5 -preset fast -pix_fmt yuv420p -crf 21 -maxrate 2300k -bufsize 4100k
ffmpeg -hide_banner -loglevel error -ss 86.5 -i Natural-Selection.mp4 -frames:v 1 -q:v 1 -y Cover.jpg
python3 -B optional_captions.py Natural-Selection.mp4 Natural-Selection-720p.mp4
