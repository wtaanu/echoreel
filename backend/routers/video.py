"""
Video Router — Text-first voiceover architecture.
User types text → HeyGen renders it in their cloned voice → merged with video.
No manual audio upload needed anywhere.

POST /video/generate              – avatar speaks text in cloned voice
POST /video/voiceover             – text voiceover laid on uploaded video
POST /video/voiceover-on-images   – text voiceover + slideshow from images
POST /video/generate-from-context – auto-script + generate (both platforms)
POST /video/photo-avatar          – photo + text → talking head
GET  /video/status/{id}           – poll HeyGen status
GET  /video/list-avatars          – list avatars
POST /video/info                  – video metadata
POST /video/thumbnail             – extract thumbnail
POST /video/upload-asset          – upload video/image asset to HeyGen
"""

import os
import shutil
import uuid
from typing import Optional, List
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from fastapi.responses import FileResponse, JSONResponse
from services import heygen_service, video_processor

router = APIRouter(prefix="/video", tags=["video"])

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads")
OUTPUT_DIR = os.getenv("OUTPUT_DIR", "outputs")
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(OUTPUT_DIR, exist_ok=True)


def _save_upload(file: UploadFile, subdir: str = "") -> str:
    ext = os.path.splitext(file.filename)[1].lower()
    file_id = uuid.uuid4().hex
    folder = os.path.join(UPLOAD_DIR, subdir) if subdir else UPLOAD_DIR
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, f"{file_id}{ext}")
    with open(path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    return path


# ── 1. Avatar Video: text → avatar speaks in cloned voice ─────────────────────

@router.post("/generate")
async def generate_avatar_video(
    script_text: str = Form(..., description="Text the avatar will speak in your cloned voice"),
    avatar_id: str = Form(..., description="HeyGen avatar ID"),
    voice_id: str = Form(..., description="Your cloned voice ID from HeyGen"),
    aspect_ratio: str = Form("16:9"),
    caption_style: Optional[str] = Form("dynamic_word"),
    background_color: str = Form("#1a1a2e"),
    speed: float = Form(1.0, ge=0.5, le=2.0),
):
    """
    Type your script → HeyGen avatar speaks it in your cloned voice.
    No audio upload. Text is the only voiceover input.
    """
    try:
        result = await heygen_service.generate_avatar_video(
            script_text=script_text,
            avatar_id=avatar_id,
            voice_id=voice_id,
            aspect_ratio=aspect_ratio,
            caption_style=caption_style,
            background_color=background_color,
            speed=speed,
        )
        video_id = result.get("data", {}).get("video_id") or result.get("video_id")
        return JSONResponse(content={
            "success": True,
            "video_id": video_id,
            "message": f"Avatar video queued. Poll /video/status/{video_id}",
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── 2. Voiceover on Uploaded Video: upload video + type text ─────────────────

@router.post("/voiceover")
async def voiceover_on_video(
    video: UploadFile = File(..., description="Background video file"),
    voiceover_text: str = Form(..., description="Text to speak as voiceover in your cloned voice"),
    voice_id: str = Form(..., description="Your cloned voice ID from HeyGen"),
    aspect_ratio: str = Form("16:9"),
    caption_style: Optional[str] = Form("dynamic_word"),
    speed: float = Form(1.0, ge=0.5, le=2.0),
):
    """
    Upload a video + type text → HeyGen renders cloned-voice voiceover on the video.
    No separate audio file needed — text is the only input for the voiceover.
    """
    video_path = _save_upload(video)
    try:
        # Upload video to HeyGen as an asset
        asset_result = await heygen_service.upload_asset(video_path, "video")
        asset_id = (
            asset_result.get("data", {}).get("asset_id")
            or asset_result.get("asset_id")
        )
        if not asset_id:
            raise ValueError(f"No asset_id returned: {asset_result}")

        result = await heygen_service.generate_voiceover_on_video(
            script_text=voiceover_text,
            voice_id=voice_id,
            video_asset_id=asset_id,
            aspect_ratio=aspect_ratio,
            caption_style=caption_style,
            speed=speed,
        )
        video_id = result.get("data", {}).get("video_id") or result.get("video_id")
        return JSONResponse(content={
            "success": True,
            "video_id": video_id,
            "asset_id": asset_id,
            "message": f"Voiceover video queued. Poll /video/status/{video_id}",
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── 3. Voiceover + Slideshow: images + text → video with cloned voice ─────────

@router.post("/voiceover-on-images")
async def voiceover_on_images(
    images: List[UploadFile] = File(..., description="Images for the slideshow"),
    voiceover_text: str = Form(..., description="Text spoken as voiceover in your cloned voice"),
    voice_id: str = Form(..., description="Your cloned voice ID"),
    avatar_id: str = Form(..., description="HeyGen avatar ID"),
    aspect_ratio: str = Form("16:9"),
    duration_per_image: float = Form(3.0),
    transition_duration: float = Form(0.5),
    caption_style: Optional[str] = Form("dynamic_word"),
    speed: float = Form(1.0, ge=0.5, le=2.0),
):
    """
    Upload images + type text → creates slideshow video with your cloned-voice voiceover.
    1. Generates TTS audio from text using your cloned voice
    2. Creates image slideshow video
    3. Merges audio onto slideshow
    No audio upload needed — text is the voiceover source.
    """
    image_paths = [_save_upload(img, "slides") for img in images]

    try:
        # Step 1: Generate TTS from text using cloned voice
        tts_path = os.path.join(OUTPUT_DIR, f"{uuid.uuid4().hex}_vo.mp3")
        tts = await heygen_service.generate_tts_audio(
            text=voiceover_text,
            voice_id=voice_id,
            speed=speed,
            output_path=tts_path,
        )
        audio_path = tts.get("local_path")

        # Step 2: Build slideshow
        slideshow_path = video_processor.images_to_slideshow(
            image_paths=image_paths,
            audio_path=audio_path,
            duration_per_image=duration_per_image,
            transition_duration=transition_duration,
            aspect_ratio=aspect_ratio,
        )

        return FileResponse(slideshow_path, media_type="video/mp4", filename="voiceover_slideshow.mp4")

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── 4. Context-Based Auto-Generate (both platforms) ───────────────────────────

@router.post("/generate-from-context")
async def generate_from_context(
    context: str = Form(..., description="Topic or context — script is auto-generated"),
    avatar_id: str = Form(...),
    voice_id: str = Form(...),
    aspect_ratio: str = Form("16:9"),
    platform: str = Form("youtube", description="youtube | instagram | both"),
    tone: str = Form("professional"),
    caption_style: Optional[str] = Form("dynamic_word"),
    speed: float = Form(1.0),
):
    """
    Provide a topic → script is auto-built → HeyGen renders in cloned voice.
    No text scripting or audio upload needed — just describe your topic.
    """
    script = _build_script(context, platform, tone)

    platforms = ["16:9", "9:16"] if platform == "both" else (
        ["9:16"] if platform == "instagram" else ["16:9"]
    )
    results = {}
    for ar in platforms:
        try:
            gen = await heygen_service.generate_avatar_video(
                script_text=script,
                avatar_id=avatar_id,
                voice_id=voice_id,
                aspect_ratio=ar,
                caption_style=caption_style,
                speed=speed,
            )
            label = "youtube" if ar == "16:9" else "instagram"
            video_id = gen.get("data", {}).get("video_id") or gen.get("video_id")
            results[label] = {"video_id": video_id, "aspect_ratio": ar}
        except Exception as e:
            label = "youtube" if ar == "16:9" else "instagram"
            results[label] = {"error": str(e)}

    return JSONResponse(content={
        "success": True,
        "generated_script": script,
        "platform": platform,
        "tone": tone,
        "results": results,
        "message": "Poll each video_id via /video/status/{video_id}",
    })


def _build_script(context: str, platform: str, tone: str) -> str:
    intros = {
        "professional": "Let me walk you through this clearly.",
        "casual": "Hey! Let's dive into this together.",
        "excited": "This is exciting — let's get into it!",
        "calm": "Let's take a moment to explore this topic.",
    }
    outros = {
        "youtube": " If this was helpful, subscribe for more.",
        "instagram": " Follow for more tips. Drop a comment below!",
        "both": " Follow for more content!",
    }
    return f"{intros.get(tone, intros['professional'])} {context}{outros.get(platform, outros['both'])}"


# ── 5. Photo Avatar: upload photo + type text ─────────────────────────────────

@router.post("/photo-avatar")
async def photo_avatar_video(
    photo: UploadFile = File(..., description="Your photo that will talk"),
    script_text: str = Form(..., description="Text spoken in your cloned voice"),
    voice_id: str = Form(...),
    aspect_ratio: str = Form("16:9"),
    speed: float = Form(1.0),
):
    """Upload a photo + type text → generates a talking head video in your cloned voice."""
    photo_path = _save_upload(photo, "photos")
    try:
        asset = await heygen_service.upload_asset(photo_path, "image")
        photo_id = asset.get("data", {}).get("asset_id") or asset.get("asset_id")
        if not photo_id:
            raise ValueError(f"Asset upload failed: {asset}")

        result = await heygen_service.generate_photo_avatar_video(
            script_text=script_text,
            talking_photo_id=photo_id,
            voice_id=voice_id,
            aspect_ratio=aspect_ratio,
            speed=speed,
        )
        video_id = result.get("data", {}).get("video_id") or result.get("video_id")
        return JSONResponse(content={
            "success": True,
            "video_id": video_id,
            "photo_asset_id": photo_id,
            "message": f"Photo avatar video queued. Poll /video/status/{video_id}",
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── 6. Status ─────────────────────────────────────────────────────────────────

@router.get("/status/{video_id}")
async def get_video_status(video_id: str):
    try:
        result = await heygen_service.get_video_status(video_id)
        data = result.get("data", {})
        return JSONResponse(content={
            "success": True,
            "video_id": video_id,
            "status": data.get("status"),
            "video_url": data.get("video_url"),
            "raw": result,
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── 7. Upload Asset (video/image to HeyGen) ───────────────────────────────────

@router.post("/upload-asset")
async def upload_video_asset(
    file: UploadFile = File(...),
    asset_type: str = Form("video", description="video | image"),
):
    """Upload a video or image to HeyGen and get back an asset_id."""
    path = _save_upload(file)
    try:
        result = await heygen_service.upload_asset(path, asset_type)
        asset_id = result.get("data", {}).get("asset_id") or result.get("asset_id")
        return JSONResponse(content={"success": True, "asset_id": asset_id, "raw": result})
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── 8. List Avatars ───────────────────────────────────────────────────────────

@router.get("/list-avatars")
async def list_avatars():
    try:
        result = await heygen_service.list_avatars()
        return JSONResponse(content={"success": True, "avatars": result})
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── 9. Video Info & Thumbnail ─────────────────────────────────────────────────

@router.post("/info")
async def get_video_info(video: UploadFile = File(...)):
    path = _save_upload(video)
    try:
        info = video_processor.get_video_info(path)
        return JSONResponse(content={"success": True, "info": info})
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/thumbnail")
async def extract_thumbnail(
    video: UploadFile = File(...),
    time_sec: float = Form(1.0),
):
    path = _save_upload(video)
    try:
        thumb = video_processor.generate_thumbnail(path, time_sec)
        return FileResponse(thumb, media_type="image/jpeg", filename="thumbnail.jpg")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
