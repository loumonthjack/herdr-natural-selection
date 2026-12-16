"""Keep the English text selectable and initially hidden in MP4 players."""
from pathlib import Path
from sys import argv

# ffmpeg can mark the first subtitle track as enabled even with -disposition 0.
# Only touch the track_enabled bit on the authored timed-text track.
def boxes(buf, start, end):
    while start + 8 <= end:
        length = int.from_bytes(buf[start:start+4], 'big')
        if length < 8 or start + length > end:
            raise ValueError("Unexpected MP4 box length")
        yield buf[start+4:start+8], start + 8, start + length
        start += length

def child(buf, bounds, name):
    return next((a,b) for kind,a,b in boxes(buf, *bounds) if kind == name)

def make_optional(path):
    buf = path.read_bytes()
    movie = child(buf, (0,len(buf)), b'moov')
    for kind, start, end in boxes(buf, *movie):
        if kind != b'trak':
            continue
        mdia = child(buf, (start,end), b'mdia')
        hdlr,_ = child(buf, mdia, b'hdlr')
        if buf[hdlr+8:hdlr+12] not in (b'sbtl',b'subt',b'text'):
            continue
        if b'English descriptions' not in buf[mdia[0]:mdia[1]]:
            continue
        head,_ = child(buf, (start,end), b'tkhd')
        flag = head + 3
        with path.open('r+b') as f:
            f.seek(flag)
            f.write(bytes([buf[flag] & 0xfe]))
        return
    raise ValueError("Missing English text track")

for file in argv[1:]:
    make_optional(Path(file))
