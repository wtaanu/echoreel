"""
HeyGen API Service
Text → Cloned Voice TTS → Voiceover → Video (no manual audio upload).
"""

import os
import httpx
import asyncio
import aiofiles
from typing import Optional
from dotenv import load_dotenv

load_dotenv()

HEYGEN_API_KEY = os.getenv("HEYGEN_API_KEY", "")
HEYGEN_BASE_URL = os.getenv("HEYGEN_BASE_URL", "https://api.heygen.com")

HEADERS = {
    "X-Api-Key": HEYGEN_API_KEY,
    "Content-Type": "application/json",
    "Accept": "application/json",
}


# ── Listing ───────────────────────────────────────────────────────────────────

async def list_avatars() -> dict:
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.get(f"{HEYGEN_BASE_URL}/v2/avatars", headers=HEADERS)
        resp.raise_for_status()
        return resp.json()


async def list_voices() -> dict:
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.get(f"{HEYGEN_BASE_URL}/v2/voices", headers=HEADERS)
        resp.raise_for_status()
        return resp.json()


# ── Voice Clone ───────────────────────────────────────────────────────────────

async def clone_voice(audio_file_path: str, voice_name: str) -> dict:
    """Upload audio sample to HeyGen to create a cloned voice (one-time setup)."""
    async with httpx.AsyncClient(timeout=120) as client:
        with open(audio_file_path, "rb") as f:
            files = {"file": (os.path.basename(audio_file_path), f, "audio/wav")}
            data = {"name": voice_name}
            resp = await client.post(
                f"{HEYGEN_BASE_URL}/v2/voice_clone",
                headers={"X-Api-Key": HEYGEN_API_KEY, "Accept": "application/json"},
                files=files,
                data=data,
            )
        resp.raise_for_status()
        return resp.json()


# ── TTS Audio (text → cloned voice audio file) ────────────────────────────────

async def generate_tts_audio(
    text: str,
    voice_id: str,
    speed: float = 1.0,
    output_path: Optional[str] = None,
) -> dict:
    """
    Convert text to speech using a HeyGen voice (cloned or stock).
    Downloads the audio file to output_path if provided.
    Returns: { audio_url, local_path, raw }
    """
    payload = {"text": text, "voice_id": voice_id, "speed": speed}
    async with httpx.AsyncClient(timeout=60) as client:
        resp = await client.post(f"{HEYGEN_BASE_URL}/v2/tts", headers=HEADERS, json=payload)
        resp.raise_for_status()
        result = resp.json()

    audio_url = result.get("data", {}).get("audio_url") or result.get("audio_url")
    local_path = None

    if audio_url and output_path:
        async with httpx.AsyncClient(timeout=120) as client:
            dl = await client.get(audio_url)
            dl.raise_for_status()
            async with aiofiles.open(output_path, "wb") as f:
                await f.write(dl.content)
        local_path = output_path

    return {"audio_url": audio_url, "local_path": local_path, "raw": result}


# ── Avatar Video (text → voiceover in cloned voice, avatar speaks) ────────────

async def generate_avatar_video(
    script_text: str,
    avatar_id: str,
    voice_id: str,
    aspect_ratio: str = "16:9",
    caption_style: Optional[str] = None,
    avatar_style: str = "normal",
    background_color: str = "#1a1a2e",
    speed: float = 1.0,
) -> dict:
    """
    Generate a talking-head avatar video via HeyGen.
    Text is spoken in the cloned voice — no audio upload needed ever.
    """
    dimensions = {
        "16:9": {"width": 1280, "height": 720},
        "9:16": {"width": 720, "height": 1280},
        "1:1": {"width": 1080, "height": 1080},
        "4:3": {"width": 1280, "height": 960},
    }.get(aspect_ratio, {"width": 1280, "height": 720})

    payload = {
        "video_inputs": [{
            "character": {"type": "avatar", "avatar_id": avatar_id, "avatar_style": avatar_style},
            "voice": {"type": "text", "input_text": script_text, "voice_id": voice_id, "speed": speed},
            "background": {"type": "color", "value": background_color},
        }],
        "dimension": dimensions,
        "aspect_ratio": aspect_ratio,
        "caption": caption_style is not None,
    }

    async with httpx.AsyncClient(timeout=60) as client:
        resp = await client.post(f"{HEYGEN_BASE_URL}/v2/video/generate", headers=HEADERS, json=payload)
        resp.raise_for_status()
        return resp.json()


# ── Voiceover on Uploaded Video (text → cloned voice → laid on video) ─────────

async def generate_voiceover_on_video(
    script_text: str,
    voice_id: str,
    video_asset_id: str,
    aspect_ratio: str = "16:9",
    caption_style: Optional[str] = "dynamic_word",
    speed: float = 1.0,
) -> dict:
    """
    Lay a cloned-voice voiceover on an uploaded video background.
    User types text only — no audio upload needed.
    video_asset_id: obtained by uploading video via /v1/asset first.
    """
    dimensions = {
        "16:9": {"width": 1280, "height": 720},
        "9:16": {"width": 720, "height": 1280},
        "1:1": {"width": 1080, "height": 1080},
    }.get(aspect_ratio, {"width": 1280, "height": 720})

    payload = {
        "video_inputs": [{
            "character": {"type": "voiceover"},
            "voice": {"type": "text", "input_text": script_text, "voice_id": voice_id, "speed": speed},
            "background": {"type": "video", "video_asset_id": video_asset_id},
        }],
        "dimension": dimensions,
        "caption": caption_style is not None,
    }

    async with httpx.AsyncClient(timeout=60) as client:
        resp = await client.post(f"{HEYGEN_BASE_URL}/v2/video/generate", headers=HEADERS, json=payload)
        resp.raise_for_status()
        return resp.json()


# ── Photo Avatar (photo + text → talking head video) ─────────────────────────

async def generate_photo_avatar_video(
    script_text: str,
    talking_photo_id: str,
    voice_id: str,
    aspect_ratio: str = "16:9",
    speed: float = 1.0,
) -> dict:
    dimensions = {
        "16:9": {"width": 1280, "height": 720},
        "9:16": {"width": 720, "height": 1280},
        "1:1": {"width": 1080, "height": 1080},
    }.get(aspect_ratio, {"width": 1280, "height": 720})

    payload = {
        "video_inputs": [{
            "character": {"type": "talking_photo", "talking_photo_id": talking_photo_id},
            "voice": {"type": "text", "input_text": script_text, "voice_id": voice_id, "speed": speed},
        }],
        "dimension": dimensions,
    }

    async with httpx.AsyncClient(timeout=60) as client:
        resp = await client.post(f"{HEYGEN_BASE_URL}/v2/video/generate", headers=HEADERS, json=payload)
        resp.raise_for_status()
        return resp.json()


# ── Status & Polling ──────────────────────────────────────────────────────────

async def get_video_status(video_id: str) -> dict:
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.get(
            f"{HEYGEN_BASE_URL}/v1/video_status.get",
            headers=HEADERS,
            params={"video_id": video_id},
        )
        resp.raise_for_status()
        return resp.json()


async def poll_video_until_complete(video_id: str, max_wait_seconds: int = 600, poll_interval: int = 10) -> dict:
    elapsed = 0
    while elapsed < max_wait_seconds:
        status_data = await get_video_status(video_id)
        data = status_data.get("data", {})
        status = data.get("status", "")
        if status == "completed":
            return {"success": True, "video_url": data.get("video_url"), "status": status, "data": data}
        elif status in ["failed", "error"]:
            return {"success": False, "error": data.get("error", "Generation failed"), "status": status}
        await asyncio.sleep(poll_interval)
        elapsed += poll_interval
    return {"success": False, "error": "Timeout waiting for video generation", "status": "timeout"}


# ── Asset Upload ──────────────────────────────────────────────────────────────

async def upload_asset(file_path: str, asset_type: str = "video") -> dict:
    """Upload video/image to HeyGen and get back an asset_id for use in generation."""
    content_type_map = {"image": "image/jpeg", "video": "video/mp4", "audio": "audio/wav"}
    content_type = content_type_map.get(asset_type, "application/octet-stream")

    async with httpx.AsyncClient(timeout=120) as client:
        with open(file_path, "rb") as f:
            files = {"file": (os.path.basename(file_path), f, content_type)}
            resp = await client.post(
                f"{HEYGEN_BASE_URL}/v1/asset",
                headers={"X-Api-Key": HEYGEN_API_KEY, "Accept": "application/json"},
                files=files,
            )
        resp.raise_for_status()
        return resp.json()
