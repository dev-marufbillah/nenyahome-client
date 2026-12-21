#!/usr/bin/env python3
"""
Scroll-video-tour frame pipeline.

Joins the room clips (in filename order) with smooth dissolve transitions,
extracts still frames at two sizes (desktop / mobile), and writes a
manifest.json the VideoTour component uses to scrub a full-screen canvas
from page scroll. Room captions switch at the midpoint of each transition.

Usage:
  FFMPEG=/path/to/ffmpeg FFPROBE=/path/to/ffprobe \
  python3 scripts/make-tour-frames.py <src_dir> <out_dir>

src_dir must contain clips named like:
  1-outside.mp4 2-living.mp4 3-kitchen.mp4 4-bedroom.mp4
out_dir gets: desktop/f0001.jpg..., small/f0001.jpg..., manifest.json
"""
import glob
import json
import math
import os
import subprocess
import sys

FFMPEG = os.environ.get("FFMPEG", "ffmpeg")
FFPROBE = os.environ.get("FFPROBE", "ffprobe")
XF = 0.7  # crossfade seconds between clips
ROOMS = [
    ("Welcome Outside", "From the sky above, down to your front door."),
    ("Living Room", "Morning light and long, easy evenings."),
    ("Kitchen", "Cook, gather and celebrate together."),
    ("Bedroom", "Sleep deep. Dream bigger."),
]
TARGET_FRAMES = 260  # aim for ~this many extracted frames total


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        sys.stderr.write(r.stderr[-3000:])
        raise SystemExit(f"FAILED: {' '.join(cmd[:3])} ...")
    return r.stdout


def probe(path):
    out = run([FFPROBE, "-v", "error", "-select_streams", "v:0",
               "-show_entries", "stream=width,height", "-show_entries",
               "format=duration", "-of", "json", path])
    d = json.loads(out)
    st = d["streams"][0]
    return float(d["format"]["duration"]), int(st["width"]), int(st["height"])


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else "../raw-videos"
    out_dir = sys.argv[2] if len(sys.argv) > 2 else "public/tour"
    clips = sorted(glob.glob(os.path.join(src, "*.mp4")))
    if not clips:
        raise SystemExit(f"No .mp4 clips found in {src}")
    print("Clips:", [os.path.basename(c) for c in clips])

    info = [probe(c) for c in clips]
    durs = [d for d, _, _ in info]
    # Common frame: width 1280, height = tallest scaled input (even), capped.
    heights = [1280 * h / w for _, w, h in info]
    H = int(max(heights))
    H = min(H, 1600)
    if H % 2:
        H += 1
    print(f"Common size 1280x{H}, durations {[round(d,2) for d in durs]}")

    tmp = os.path.join(out_dir, "_work")
    os.makedirs(tmp, exist_ok=True)
    norm = []
    for i, c in enumerate(clips):
        dst = os.path.join(tmp, f"n{i}.mp4")
        vf = (f"scale=1280:{H}:force_original_aspect_ratio=increase,"
              f"crop=1280:{H},fps=30,format=yuv420p,settb=AVTB,setpts=PTS-STARTPTS")
        run([FFMPEG, "-y", "-v", "error", "-i", c, "-vf", vf,
             "-c:v", "libx264", "-preset", "veryfast", "-an", dst])
        norm.append(dst)

    # Xfade chain (dissolve). offset_k = sum(d_0..d_k) - (k+1)*XF
    if len(norm) == 1:
        combined = norm[0]
        total = durs[0]
        starts = [0.0]
    else:
        parts = []
        for i in range(len(norm)):
            parts.append(f"[{i}:v]")
        fc = ""
        prev = "[0:v]"
        acc = durs[0]
        for k in range(1, len(norm)):
            off = acc - XF
            label = f"[v{k}]" if k < len(norm) - 1 else "[out]"
            fc += f"{prev}[{k}:v]xfade=transition=dissolve:duration={XF}:offset={off:.3f}{label};"
            prev = label
            acc = acc - XF + durs[k]
        fc = fc.rstrip(";")
        combined = os.path.join(tmp, "combined.mp4")
        cmd = [FFMPEG, "-y", "-v", "error"]
        for n in norm:
            cmd += ["-i", n]
        cmd += ["-filter_complex", fc, "-map", "[out]", "-c:v", "libx264",
                "-preset", "veryfast", "-pix_fmt", "yuv420p", combined]
        run(cmd)
        total = acc
        starts = [0.0]
        for k in range(1, len(durs)):
            starts.append(starts[-1] + durs[k - 1] - XF)
    print(f"Combined duration {total:.2f}s, room starts {[round(s,2) for s in starts]}")

    fps = max(3, min(8, round(TARGET_FRAMES / total))) if total > 0 else 6
    print(f"Extracting at {fps} fps")

    counts = {}
    for name, width in (("desktop", 960), ("small", 640)):
        ddir = os.path.join(out_dir, name)
        os.makedirs(ddir, exist_ok=True)
        run([FFMPEG, "-y", "-v", "error", "-i", combined,
             "-vf", f"fps={fps},scale={width}:-2", "-q:v", "4",
             os.path.join(ddir, "f%04d.jpg")])
        counts[name] = len(glob.glob(os.path.join(ddir, "f*.jpg")))
    n = counts["desktop"]
    print("Frames:", counts)

    def frame_at(t):
        return max(1, min(n, int(t * fps) + 1))

    rooms = []
    for i in range(len(clips)):
        lo = 0.0 if i == 0 else starts[i] + XF / 2
        hi = total if i == len(clips) - 1 else starts[i + 1] + XF / 2
        f0, f1 = frame_at(lo), frame_at(hi)
        poster_f = (f0 + f1) // 2
        label, sub = ROOMS[i] if i < len(ROOMS) else (f"Room {i+1}", "")
        rooms.append({
            "label": label,
            "sub": sub,
            "startFrame": f0,
            "endFrame": f1,
            "poster": f"desktop/f{poster_f:04d}.jpg",
        })

    manifest = {
        "fps": fps,
        "frames": n,
        "rooms": rooms,
        "source": [os.path.basename(c) for c in clips],
    }
    with open(os.path.join(out_dir, "manifest.json"), "w") as f:
        json.dump(manifest, f, indent=1)
    # clean work files, keep manifest + frames only
    for fpath in glob.glob(os.path.join(tmp, "*")):
        os.remove(fpath)
    os.rmdir(tmp)
    print("Wrote", os.path.join(out_dir, "manifest.json"))


if __name__ == "__main__":
    main()
