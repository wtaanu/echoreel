"""
Video Processing Service
Handles: merging audio+video, image slideshow creation, caption overlay,
format conversion, and aspect-ratio cropping.
"""

import os
import subprocess
import tempfile
import uuid
from pathlib import Path
from typing import Optional, List
from PIL import Image


OUTPUT_DIR = os.getenv("OUTPUT_DIR", "outputs")
os.makedirs(OUTPUT_DIR, exist_ok=True)


# ── Helpers ───────────────────────────────────────────────────────────────────

def _run_ffmpeg(cmd: List[str]) -> str:
    """Run an ffmpeg command, raise on error, return stdout."""
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg error:\n{result.stderr}")
    return result.stdout


def _output_path(suffix: str = ".mp4") -> str:
    return os.path.join(OUTPUT_DIR, f"{uuid.uuid4().hex}{suffix}")


# ── Core Operations ────────────────────────────────────────────────────────────

def merge_audio_video(video_path: str, audio_path: str, output_path: Optional[str] = None) -> str:
    """
    Replace or mix audio track on a video file.
    Returns path to the merged output video.
    """
    out = output_path or _output_path(".mp4")
    _run_ffmpeg([
        "ffmpeg", "-y",
        "-i", video_path,
        "-i", audio_path,
        "-map", "0:v:0",
        "-map", "1:a:0",
        "-c:v", "copy",
        "-c:a", "aac",
        "-shortest",
        out,
    ])
    return out


def images_to_slideshow(
    image_paths: List[str],
    audio_path: Optional[str] = None,
    duration_per_image: float = 3.0,
    transition_duration: float = 0.5,
    aspect_ratio: str = "16:9",
    output_path: Optional[str] = None,
) -> str:
    """
    Create a video slideshow from a list of images, with optional audio track.
    Supports crossfade transitions between images.
    """
    out = output_path or _output_path(".mp4")

    # Target dimensions
    dimensions = {
        "16:9": (1280, 720),
        "9:16": (720, 1280),
        "1:1": (1080, 1080),
        "4:3": (1280, 960),
        "custom": (1280, 720),
    }
    w, h = dimensions.get(aspect_ratio, (1280, 720))

    # Resize and pad all images to same size
    resized_paths = []
    for i, img_path in enumerate(image_paths):
        img = Image.open(img_path).convert("RGB")
        img.thumbnail((w, h), Image.LANCZOS)
        canvas = Image.new("RGB", (w, h), (0, 0, 0))
        paste_x = (w - img.width) // 2
        paste_y = (h - img.height) // 2
        canvas.paste(img, (paste_x, paste_y))
        tmp_path = os.path.join(OUTPUT_DIR, f"slide_{i:04d}.jpg")
        canvas.save(tmp_path, "JPEG", quality=95)
        resized_paths.append(tmp_path)

    # Build ffmpeg concat with crossfade
    filter_parts = []
    input_args = []
    for path in resized_paths:
        input_args += ["-loop", "1", "-t", str(duration_per_image + transition_duration), "-i", path]

    n = len(resized_paths)
    if n == 1:
        # Single image
        cmd = [
            "ffmpeg", "-y",
            "-loop", "1", "-t", str(duration_per_image), "-i", resized_paths[0],
            "-vf", f"scale={w}:{h}",
            "-c:v", "libx264", "-pix_fmt", "yuv420p",
            out,
        ]
        if audio_path:
            cmd = cmd[:-1] + ["-i", audio_path, "-map", "0:v", "-map", "1:a",
                               "-c:a", "aac", "-shortest", out]
        _run_ffmpeg(cmd)
    else:
        # Multiple images with xfade
        xfade_filter = _build_xfade_filter(n, duration_per_image, transition_duration)
        cmd = ["ffmpeg", "-y"] + input_args
        if audio_path:
            cmd += ["-i", audio_path]
        cmd += [
            "-filter_complex", xfade_filter,
            "-map", "[v]",
        ]
        if audio_path:
            cmd += ["-map", f"{n}:a", "-c:a", "aac", "-shortest"]
        cmd += ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", "25", out]
        _run_ffmpeg(cmd)

    # Cleanup temp images
    for p in resized_paths:
        try:
            os.remove(p)
        except Exception:
            pass

    return out


def _build_xfade_filter(n: int, duration: float, transition: float) -> str:
    """Build an ffmpeg xfade filter chain for n images."""
    parts = []
    offset = duration  # when each crossfade starts
    prev = "[0:v]"
    for i in range(1, n):
        label = "[v]" if i == n - 1 else f"[v{i}]"
        offset_val = round(offset - transition, 3)
        parts.append(
            f"{prev}[{i}:v]xfade=transition=fade:duration={transition}:offset={offset_val}{label}"
        )
        prev = label
        offset += duration
    return ";".join(parts)


def crop_to_aspect_ratio(video_path: str, aspect_ratio: str = "9:16") -> str:
    """Crop a video to a specific aspect ratio (smart center crop)."""
    out = _output_path(".mp4")
    ratio_map = {
        "16:9": "iw:iw*9/16",
        "9:16": "ih*9/16:ih",
        "1:1": "min(iw\\,ih):min(iw\\,ih)",
        "4:3": "iw:iw*3/4",
    }
    crop = ratio_map.get(aspect_ratio, "iw:ih")
    _run_ffmpeg([
        "ffmpeg", "-y", "-i", video_path,
        "-vf", f"crop={crop}",
        "-c:v", "libx264", "-c:a", "copy",
        out,
    ])
    return out


def add_captions_to_video(
    video_path: str,
    captions_srt: str,
    style: str = "dynamic_word",
    output_path: Optional[str] = None,
) -> str:
    """
    Burn captions into a video using ffmpeg's subtitles filter.
    captions_srt: path to an .srt subtitle file.
    style: 'bold_animated' | 'subtitle_style' | 'dynamic_word'
    """
    out = output_path or _output_path(".mp4")

    # Font style based on caption style
    style_map = {
        "bold_animated": "FontSize=28,FontName=Arial,Bold=1,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,Outline=2,Shadow=1,Alignment=2",
        "subtitle_style": "FontSize=22,FontName=Arial,PrimaryColour=&H00FFFFFF,BackColour=&H80000000,Outline=1,Alignment=2",
        "dynamic_word": "FontSize=26,FontName=Arial,Bold=1,PrimaryColour=&H0000FFFF,OutlineColour=&H00000000,Outline=2,Alignment=2",
    }
    font_style = style_map.get(style, style_map["subtitle_style"])

    _run_ffmpeg([
        "ffmpeg", "-y", "-i", video_path,
        "-vf", f"subtitles={captions_srt}:force_style='{font_style}'",
        "-c:a", "copy",
        out,
    ])
    return out


def trim_video(video_path: str, start_sec: float, end_sec: float) -> str:
    """Trim a video to a specific time range."""
    out = _output_path(".mp4")
    duration = end_sec - start_sec
    _run_ffmpeg([
        "ffmpeg", "-y",
        "-ss", str(start_sec),
        "-i", video_path,
        "-t", str(duration),
        "-c:v", "libx264", "-c:a", "aac",
        out,
    ])
    return out


def get_video_info(video_path: str) -> dict:
    """Get metadata about a video file using ffprobe."""
    result = subprocess.run([
        "ffprobe", "-v", "quiet",
        "-print_format", "json",
        "-show_format", "-show_streams",
        video_path,
    ], capture_output=True, text=True)

    if result.returncode != 0:
        return {"error": "Could not read video info"}

    import json
    try:
        info = json.loads(result.stdout)
        fmt = info.get("format", {})
        streams = info.get("streams", [])
        video_stream = next((s for s in streams if s.get("codec_type") == "video"), {})
        audio_stream = next((s for s in streams if s.get("codec_type") == "audio"), {})

        return {
            "duration": float(fmt.get("duration", 0)),
            "size_bytes": int(fmt.get("size", 0)),
            "format": fmt.get("format_name", ""),
            "video": {
                "codec": video_stream.get("codec_name", ""),
                "width": video_stream.get("width", 0),
                "height": video_stream.get("height", 0),
                "fps": eval(video_stream.get("r_frame_rate", "0/1")),
            },
            "audio": {
                "codec": audio_stream.get("codec_name", ""),
                "sample_rate": audio_stream.get("sample_rate", ""),
                "channels": audio_stream.get("channels", 0),
            },
        }
    except Exception:
        return {"error": "Could not parse video info"}


def generate_thumbnail(video_path: str, time_sec: float = 1.0) -> str:
    """Extract a thumbnail frame from a video."""
    out = _output_path(".jpg")
    _run_ffmpeg([
        "ffmpeg", "-y",
        "-ss", str(time_sec),
        "-i", video_path,
        "-vframes", "1",
        "-q:v", "2",
        out,
    ])
    return out


def convert_format(video_path: str, target_format: str = "mp4") -> str:
    """Convert video to a different container format."""
    out = _output_path(f".{target_format}")
    _run_ffmpeg([
        "ffmpeg", "-y", "-i", video_path,
        "-c:v", "libx264", "-c:a", "aac",
        out,
    ])
    return out
