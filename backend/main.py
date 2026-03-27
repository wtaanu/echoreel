"""
EchoReel Backend — Text-first voiceover architecture.
User types text → HeyGen renders in cloned voice → merged with video.
"""

import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from routers import voice, video

load_dotenv()

app = FastAPI(
    title="EchoReel API",
    description=(
        "Voice analysis + AI video generation studio. "
        "Text-first voiceover: type text → HeyGen renders in your cloned voice → video. "
        "No audio upload needed for voiceover generation."
    ),
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

allowed_origins = os.getenv(
    "ALLOWED_ORIGINS",
    "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

OUTPUT_DIR = os.getenv("OUTPUT_DIR", "outputs")
UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads")
os.makedirs(OUTPUT_DIR, exist_ok=True)
os.makedirs(UPLOAD_DIR, exist_ok=True)

app.mount("/outputs", StaticFiles(directory=OUTPUT_DIR), name="outputs")
app.include_router(voice.router, prefix="/api")
app.include_router(video.router, prefix="/api")


@app.get("/")
async def root():
    return {
        "name": "EchoReel API",
        "version": "2.0.0",
        "architecture": "text-first voiceover — no audio upload needed",
        "docs": "/docs",
        "endpoints": {
            "voice_analyze":          "POST /api/voice/analyze",
            "voice_clone":            "POST /api/voice/clone  (one-time setup)",
            "voice_list":             "GET  /api/voice/list",
            "video_avatar":           "POST /api/video/generate         (text → avatar speaks)",
            "video_voiceover":        "POST /api/video/voiceover        (video + text → voiceover)",
            "video_voiceover_images": "POST /api/video/voiceover-on-images (images + text → slideshow+vo)",
            "video_context":          "POST /api/video/generate-from-context",
            "video_photo_avatar":     "POST /api/video/photo-avatar     (photo + text → talking head)",
            "video_status":           "GET  /api/video/status/{video_id}",
            "video_list_avatars":     "GET  /api/video/list-avatars",
            "video_upload_asset":     "POST /api/video/upload-asset",
            "video_info":             "POST /api/video/info",
            "video_thumbnail":        "POST /api/video/thumbnail",
        },
    }


@app.get("/health")
async def health():
    import shutil
    return {
        "status": "healthy",
        "ffmpeg_available": shutil.which("ffmpeg") is not None,
        "heygen_api_key_configured": bool(os.getenv("HEYGEN_API_KEY")),
        "architecture": "text-first — no audio upload for voiceover",
    }
