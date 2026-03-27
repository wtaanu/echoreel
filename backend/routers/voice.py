"""
Voice Router
POST /voice/analyze  – upload audio/video, get tone/energy/rhythm analysis
POST /voice/clone    – clone a voice via HeyGen
GET  /voice/list     – list available HeyGen voices
POST /voice/tts      – generate TTS audio
"""

import os
import shutil
import uuid
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse, JSONResponse
from services.voice_analyzer import analyze_voice
from services import heygen_service

router = APIRouter(prefix="/voice", tags=["voice"])

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

ALLOWED_AUDIO_EXTS = {".mp3", ".wav", ".m4a", ".ogg", ".flac", ".aac"}
ALLOWED_VIDEO_EXTS = {".mp4", ".mov", ".avi", ".mkv", ".webm"}
ALLOWED_EXTS = ALLOWED_AUDIO_EXTS | ALLOWED_VIDEO_EXTS


@router.post("/analyze")
async def analyze_voice_endpoint(
    file: UploadFile = File(..., description="Audio or video file to analyze"),
):
    """Analyze voice characteristics: tone, energy, rhythm, pitch."""
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXTS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {sorted(ALLOWED_EXTS)}",
        )

    # Save uploaded file
    file_id = uuid.uuid4().hex
    save_path = os.path.join(UPLOAD_DIR, f"{file_id}{ext}")
    with open(save_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    try:
        result = analyze_voice(save_path)
        return JSONResponse(content={"success": True, "analysis": result, "file_id": file_id})
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        import traceback
        raise HTTPException(
            status_code=500,
            detail=f"Analysis failed: {str(e)}\n\nTraceback:\n{traceback.format_exc()}"
        )


@router.post("/clone")
async def clone_voice(
    file: UploadFile = File(..., description="Audio sample for voice cloning (min 30s recommended)"),
    voice_name: str = Form(..., description="Name for the cloned voice"),
):
    """Clone a voice from an audio sample using HeyGen."""
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_AUDIO_EXTS | ALLOWED_VIDEO_EXTS:
        raise HTTPException(status_code=400, detail=f"Unsupported file type '{ext}'")

    file_id = uuid.uuid4().hex
    save_path = os.path.join(UPLOAD_DIR, f"{file_id}{ext}")
    with open(save_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    try:
        result = await heygen_service.clone_voice(save_path, voice_name)
        return JSONResponse(content={"success": True, "clone_result": result})
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Voice cloning failed: {str(e)}")


@router.get("/list")
async def list_voices():
    """List all available HeyGen voices."""
    try:
        result = await heygen_service.list_voices()
        return JSONResponse(content={"success": True, "voices": result})
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch voices: {str(e)}")


@router.post("/tts")
async def text_to_speech(
    text: str = Form(..., description="Text to convert to speech"),
    voice_id: str = Form(..., description="HeyGen voice ID to use"),
    speed: float = Form(1.0, description="Playback speed (0.5–2.0)"),
):
    """Generate TTS audio from text using a HeyGen voice."""
    try:
        result = await heygen_service.generate_tts_audio(text, voice_id, speed)
        return JSONResponse(content={"success": True, "tts_result": result})
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"TTS generation failed: {str(e)}")
