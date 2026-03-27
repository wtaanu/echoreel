"""
EchoReel Backend — Text-first voiceover architecture.
User types text → HeyGen renders in cloned voice → merged with video.
All jobs are persisted to SQLite (echoreel.db) — survives server restarts.
"""

import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from routers import voice, video, history, analytics

load_dotenv()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: initialise DB tables
    from services.database import init_db
    init_db()
    yield
    # Shutdown: nothing to clean up


app = FastAPI(
    title="EchoReel API",
    description=(
        "Voice analysis + AI video generation studio. "
        "Text-first voiceover: type text → HeyGen renders in your cloned voice → video. "
        "All jobs tracked in SQLite — history survives restarts."
    ),
    version="2.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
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
app.include_router(voice.router,   prefix="/api")
app.include_router(video.router,   prefix="/api")
app.include_router(history.router,   prefix="/api")
app.include_router(analytics.router, prefix="/api")


@app.get("/")
async def root():
    return {
        "name": "EchoReel API",
        "version": "2.1.0",
        "architecture": "text-first voiceover — no audio upload needed",
        "persistence": "SQLite (echoreel.db) — all jobs saved across restarts",
        "docs": "/docs",
        "endpoints": {
            "voice_analyze":          "POST /api/voice/analyze",
            "voice_clone":            "POST /api/voice/clone  (one-time setup)",
            "voice_list":             "GET  /api/voice/list",
            "video_avatar":           "POST /api/video/generate",
            "video_voiceover":        "POST /api/video/voiceover",
            "video_voiceover_images": "POST /api/video/voiceover-on-images",
            "video_context":          "POST /api/video/generate-from-context",
            "video_photo_avatar":     "POST /api/video/photo-avatar",
            "video_status":           "GET  /api/video/status/{video_id}",
            "video_list_avatars":     "GET  /api/video/list-avatars",
            "history_list":           "GET  /api/history/jobs",
            "history_job":            "GET  /api/history/jobs/{video_id}",
            "history_stats":          "GET  /api/history/stats",
        },
    }


@app.get("/health")
async def health():
    import shutil
    from services.database import get_stats
    try:
        stats = get_stats()
        db_ok = True
    except Exception:
        stats = {}
        db_ok = False

    return {
        "status": "healthy",
        "ffmpeg_available": shutil.which("ffmpeg") is not None,
        "heygen_api_key_configured": bool(os.getenv("HEYGEN_API_KEY")),
        "database_ok": db_ok,
        "total_jobs": stats.get("total", 0),
        "completed_jobs": stats.get("completed", 0),
        "architecture": "text-first — no audio upload for voiceover",
        "default_avatar_id": os.getenv("DEFAULT_AVATAR_ID", "87c9b91436aa4886acd9516f9c05c5d2"),
        "default_avatar_identity_id": os.getenv("DEFAULT_AVATAR_IDENTITY_ID", "98022a99cd7147aabbb51b6ed4777ebb"),
        "default_voice_id_configured": bool(os.getenv("DEFAULT_VOICE_ID")),
    }
