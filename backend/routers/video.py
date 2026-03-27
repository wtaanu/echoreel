"""
Video Router — Text-first voiceover architecture.
User types text → HeyGen renders it in their cloned voice → merged with video.
Every job is saved to SQLite via database.py — history survives restarts.

POST /video/generate              – avatar speaks text in cloned voice
POST /video/voiceover             – text voiceover laid on uploaded video
POST /video/voiceover-on-images   – text voiceover + slideshow from images
POST /video/generate-from-context – auto-script + generate (both platforms)
POST /video/photo-avatar          – photo + text → talking head
GET  /video/status/{id}           – poll HeyGen status (also updates DB)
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
from services import heygen_service, video_processor, database

router = APIRouter(prefix="/video", tags=["video"])

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads")
OUTPUT_DIR = os.getenv("OUTPUT_DIR", "outputs")
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Pre-configured avatar defaults (from .env or hardcoded fallback)
DEFAULT_AVATAR_ID          = os.getenv("DEFAULT_AVATAR_ID",          "87c9b91436aa4886acd9516f9c05c5d2")
DEFAULT_AVATAR_IDENTITY_ID = os.getenv("DEFAULT_AVATAR_IDENTITY_ID", "98022a99cd7147aabbb51b6ed4777ebb")
DEFAULT_VOICE_ID           = os.getenv("DEFAULT_VOICE_ID",           "")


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
    script_text:      str            = Form(..., description="Text the avatar will speak in your cloned voice"),
    avatar_id:        Optional[str]  = Form(None, description="HeyGen avatar look ID (defaults to your pre-configured avatar)"),
    voice_id:         Optional[str]  = Form(None, description="Your cloned voice ID (defaults to DEFAULT_VOICE_ID in .env)"),
    aspect_ratio:     str            = Form("16:9"),
    caption_style:    Optional[str]  = Form("dynamic_word"),
    background_color: str            = Form("#1a1a2e"),
    speed:            float          = Form(1.0, ge=0.5, le=2.0),
):
    """
    Type your script → HeyGen avatar speaks it in your cloned voice.
    No audio upload. Text is the only voiceover input.
    avatar_id and voice_id fall back to .env defaults if not provided.
    """
    resolved_avatar_id = avatar_id or DEFAULT_AVATAR_ID
    resolved_voice_id  = voice_id  or DEFAULT_VOICE_ID
    if not resolved_voice_id:
        raise HTTPException(status_code=400, detail="voice_id is required — set DEFAULT_VOICE_ID in .env or pass it in the request.")

    platform = "youtube" if aspect_ratio == "16:9" else "instagram"
    job_row_id = database.create_job(
        job_type="avatar",
        script_text=script_text,
        avatar_id=resolved_avatar_id,
        voice_id=resolved_voice_id,
        aspect_ratio=aspect_ratio,
        platform=platform,
        caption_style=caption_style,
        metadata={"background_color": background_color, "speed": speed},
    )

    try:
        result = await heygen_service.generate_avatar_video(
            script_text=script_text,
            avatar_id=resolved_avatar_id,
            voice_id=resolved_voice_id,
            aspect_ratio=aspect_ratio,
            caption_style=caption_style,
            background_color=background_color,
            speed=speed,
        )
        video_id = result.get("data", {}).get("video_id") or result.get("video_id")
        database.update_job(video_id=None, status="queued", metadata={"db_row": job_row_id})
        # Store the heygen video_id back on the row
        from services.database import get_conn
        with get_conn() as conn:
            conn.execute("UPDATE jobs SET video_id=? WHERE id=?", (video_id, job_row_id))

        return JSONResponse(content={
            "success": True,
            "video_id": video_id,
            "db_job_id": job_row_id,
            "message": f"Avatar video queued. Poll /video/status/{video_id}",
        })
    except Exception as e:
        from services.database import get_conn
        with get_conn() as conn:
            conn.execute("UPDATE jobs SET status='failed', error_message=? WHERE id=?", (str(e), job_row_id))
        raise HTTPException(status_code=500, detail=str(e))


# ── 2. Voiceover on Uploaded Video: upload video + type text ─────────────────

@router.post("/voiceover")
async def voiceover_on_video(
    video:          UploadFile       = File(..., description="Background video file"),
    voiceover_text: str              = Form(..., description="Text to speak as voiceover in your cloned voice"),
    voice_id:       Optional[str]    = Form(None),
    aspect_ratio:   str              = Form("16:9"),
    caption_style:  Optional[str]    = Form("dynamic_word"),
    speed:          float            = Form(1.0, ge=0.5, le=2.0),
):
    resolved_voice_id = voice_id or DEFAULT_VOICE_ID
    if not resolved_voice_id:
        raise HTTPException(status_code=400, detail="voice_id is required.")

    video_path = _save_upload(video)
    platform   = "youtube" if aspect_ratio == "16:9" else "instagram"
    job_row_id = database.create_job(
        job_type="voiceover",
        script_text=voiceover_text,
        voice_id=resolved_voice_id,
        aspect_ratio=aspect_ratio,
        platform=platform,
        caption_style=caption_style,
        metadata={"speed": speed, "source_file": os.path.basename(video_path)},
    )

    try:
        asset_result = await heygen_service.upload_asset(video_path, "video")
        asset_id = asset_result.get("data", {}).get("asset_id") or asset_result.get("asset_id")
        if not asset_id:
            raise ValueError(f"No asset_id returned: {asset_result}")

        result = await heygen_service.generate_voiceover_on_video(
            script_text=voiceover_text,
            voice_id=resolved_voice_id,
            video_asset_id=asset_id,
            aspect_ratio=aspect_ratio,
            caption_style=caption_style,
            speed=speed,
        )
        video_id = result.get("data", {}).get("video_id") or result.get("video_id")
        from services.database import get_conn
        with get_conn() as conn:
            conn.execute("UPDATE jobs SET video_id=?, status='queued' WHERE id=?", (video_id, job_row_id))

        return JSONResponse(content={
            "success": True,
            "video_id": video_id,
            "asset_id": asset_id,
            "db_job_id": job_row_id,
            "message": f"Voiceover video queued. Poll /video/status/{video_id}",
        })
    except Exception as e:
        from services.database import get_conn
        with get_conn() as conn:
            conn.execute("UPDATE jobs SET status='failed', error_message=? WHERE id=?", (str(e), job_row_id))
        raise HTTPException(status_code=500, detail=str(e))


# ── 3. Voiceover + Slideshow: images + text → video with cloned voice ─────────

@router.post("/voiceover-on-images")
async def voiceover_on_images(
    images:              List[UploadFile] = File(...),
    voiceover_text:      str              = Form(...),
    voice_id:            Optional[str]    = Form(None),
    avatar_id:           Optional[str]    = Form(None),
    aspect_ratio:        str              = Form("16:9"),
    duration_per_image:  float            = Form(3.0),
    transition_duration: float            = Form(0.5),
    caption_style:       Optional[str]    = Form("dynamic_word"),
    speed:               float            = Form(1.0, ge=0.5, le=2.0),
):
    resolved_voice_id  = voice_id  or DEFAULT_VOICE_ID
    resolved_avatar_id = avatar_id or DEFAULT_AVATAR_ID
    if not resolved_voice_id:
        raise HTTPException(status_code=400, detail="voice_id is required.")

    image_paths = [_save_upload(img, "slides") for img in images]
    platform    = "youtube" if aspect_ratio == "16:9" else "instagram"
    job_row_id  = database.create_job(
        job_type="slideshow",
        script_text=voiceover_text,
        avatar_id=resolved_avatar_id,
        voice_id=resolved_voice_id,
        aspect_ratio=aspect_ratio,
        platform=platform,
        metadata={"image_count": len(image_paths), "duration_per_image": duration_per_image},
    )

    try:
        tts_path = os.path.join(OUTPUT_DIR, f"{uuid.uuid4().hex}_vo.mp3")
        tts = await heygen_service.generate_tts_audio(
            text=voiceover_text,
            voice_id=resolved_voice_id,
            speed=speed,
            output_path=tts_path,
        )
        audio_path = tts.get("local_path")

        slideshow_path = video_processor.images_to_slideshow(
            image_paths=image_paths,
            audio_path=audio_path,
            duration_per_image=duration_per_image,
            transition_duration=transition_duration,
            aspect_ratio=aspect_ratio,
        )
        from services.database import get_conn
        with get_conn() as conn:
            conn.execute(
                "UPDATE jobs SET status='completed', output_path=? WHERE id=?",
                (slideshow_path, job_row_id),
            )

        return FileResponse(slideshow_path, media_type="video/mp4", filename="voiceover_slideshow.mp4")

    except Exception as e:
        from services.database import get_conn
        with get_conn() as conn:
            conn.execute("UPDATE jobs SET status='failed', error_message=? WHERE id=?", (str(e), job_row_id))
        raise HTTPException(status_code=500, detail=str(e))


# ── 4. Context-Based Auto-Generate ────────────────────────────────────────────

@router.post("/generate-from-context")
async def generate_from_context(
    context:       str           = Form(...),
    avatar_id:     Optional[str] = Form(None),
    voice_id:      Optional[str] = Form(None),
    aspect_ratio:  str           = Form("16:9"),
    platform:      str           = Form("youtube"),
    tone:          str           = Form("professional"),
    caption_style: Optional[str] = Form("dynamic_word"),
    speed:         float         = Form(1.0),
):
    resolved_avatar_id = avatar_id or DEFAULT_AVATAR_ID
    resolved_voice_id  = voice_id  or DEFAULT_VOICE_ID
    if not resolved_voice_id:
        raise HTTPException(status_code=400, detail="voice_id is required.")

    script    = _build_script(context, platform, tone)
    platforms = ["16:9", "9:16"] if platform == "both" else (["9:16"] if platform == "instagram" else ["16:9"])
    results   = {}

    for ar in platforms:
        label      = "youtube" if ar == "16:9" else "instagram"
        job_row_id = database.create_job(
            job_type="context",
            script_text=script,
            avatar_id=resolved_avatar_id,
            voice_id=resolved_voice_id,
            aspect_ratio=ar,
            platform=label,
            caption_style=caption_style,
            metadata={"context": context, "tone": tone},
        )
        try:
            gen      = await heygen_service.generate_avatar_video(
                script_text=script,
                avatar_id=resolved_avatar_id,
                voice_id=resolved_voice_id,
                aspect_ratio=ar,
                caption_style=caption_style,
                speed=speed,
            )
            video_id = gen.get("data", {}).get("video_id") or gen.get("video_id")
            from services.database import get_conn
            with get_conn() as conn:
                conn.execute("UPDATE jobs SET video_id=?, status='queued' WHERE id=?", (video_id, job_row_id))
            results[label] = {"video_id": video_id, "aspect_ratio": ar, "db_job_id": job_row_id}
        except Exception as e:
            from services.database import get_conn
            with get_conn() as conn:
                conn.execute("UPDATE jobs SET status='failed', error_message=? WHERE id=?", (str(e), job_row_id))
            results[label] = {"error": str(e)}

    return JSONResponse(content={
        "success": True,
        "generated_script": script,
        "platform": platform,
        "tone": tone,
        "results": results,
    })


def _build_script(context: str, platform: str, tone: str) -> str:
    intros = {
        "professional": "Let me walk you through this clearly.",
        "casual":       "Hey! Let's dive into this together.",
        "excited":      "This is exciting — let's get into it!",
        "calm":         "Let's take a moment to explore this topic.",
    }
    outros = {
        "youtube":   " If this was helpful, subscribe for more.",
        "instagram": " Follow for more tips. Drop a comment below!",
        "both":      " Follow for more content!",
    }
    return f"{intros.get(tone, intros['professional'])} {context}{outros.get(platform, outros['both'])}"


# ── 5. Photo Avatar ───────────────────────────────────────────────────────────

@router.post("/photo-avatar")
async def photo_avatar_video(
    photo:        UploadFile    = File(...),
    script_text:  str           = Form(...),
    voice_id:     Optional[str] = Form(None),
    aspect_ratio: str           = Form("16:9"),
    speed:        float         = Form(1.0),
):
    resolved_voice_id = voice_id or DEFAULT_VOICE_ID
    if not resolved_voice_id:
        raise HTTPException(status_code=400, detail="voice_id is required.")

    photo_path = _save_upload(photo, "photos")
    platform   = "youtube" if aspect_ratio == "16:9" else "instagram"
    job_row_id = database.create_job(
        job_type="photo_avatar",
        script_text=script_text,
        voice_id=resolved_voice_id,
        aspect_ratio=aspect_ratio,
        platform=platform,
        metadata={"photo_file": os.path.basename(photo_path)},
    )

    try:
        asset    = await heygen_service.upload_asset(photo_path, "image")
        photo_id = asset.get("data", {}).get("asset_id") or asset.get("asset_id")
        if not photo_id:
            raise ValueError(f"Asset upload failed: {asset}")

        result   = await heygen_service.generate_photo_avatar_video(
            script_text=script_text,
            talking_photo_id=photo_id,
            voice_id=resolved_voice_id,
            aspect_ratio=aspect_ratio,
            speed=speed,
        )
        video_id = result.get("data", {}).get("video_id") or result.get("video_id")
        from services.database import get_conn
        with get_conn() as conn:
            conn.execute("UPDATE jobs SET video_id=?, status='queued' WHERE id=?", (video_id, job_row_id))

        return JSONResponse(content={
            "success": True,
            "video_id": video_id,
            "photo_asset_id": photo_id,
            "db_job_id": job_row_id,
            "message": f"Photo avatar video queued. Poll /video/status/{video_id}",
        })
    except Exception as e:
        from services.database import get_conn
        with get_conn() as conn:
            conn.execute("UPDATE jobs SET status='failed', error_message=? WHERE id=?", (str(e), job_row_id))
        raise HTTPException(status_code=500, detail=str(e))


# ── 6. Status — also syncs DB record ─────────────────────────────────────────

@router.get("/status/{video_id}")
async def get_video_status(video_id: str):
    try:
        result = await heygen_service.get_video_status(video_id)
        data   = result.get("data", {})
        status = data.get("status")
        url    = data.get("video_url")

        # Keep DB in sync
        database.update_job(
            video_id=video_id,
            status=status,
            output_url=url if url else None,
        )

        return JSONResponse(content={
            "success":   True,
            "video_id":  video_id,
            "status":    status,
            "video_url": url,
            "raw":       result,
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── 7. Upload Asset ───────────────────────────────────────────────────────────

@router.post("/upload-asset")
async def upload_video_asset(
    file:       UploadFile = File(...),
    asset_type: str        = Form("video"),
):
    path = _save_upload(file)
    try:
        result   = await heygen_service.upload_asset(path, asset_type)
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
    video:    UploadFile = File(...),
    time_sec: float      = Form(1.0),
):
    path = _save_upload(video)
    try:
        thumb = video_processor.generate_thumbnail(path, time_sec)
        return FileResponse(thumb, media_type="image/jpeg", filename="thumbnail.jpg")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
