# EchoReel — Setup Guide

> AI Voice Analysis + HeyGen Video Generation Studio

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Python | 3.10+ | [python.org](https://python.org) |
| Node.js | 18+ | [nodejs.org](https://nodejs.org) |
| ffmpeg | Any | See below |

### Install ffmpeg

```bash
# Ubuntu / Debian
sudo apt-get install ffmpeg

# macOS
brew install ffmpeg

# Windows — download from https://ffmpeg.org/download.html
# Add ffmpeg.exe to your PATH
```

---

## Quick Start (Recommended)

```bash
cd EchoReel
./start.sh
```

This script:
1. Creates a Python virtual environment and installs dependencies
2. Installs npm packages for the frontend
3. Starts both servers simultaneously

Then open **http://localhost:5173** in your browser.

---

## Manual Setup

### Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env and set HEYGEN_API_KEY

# Start server
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install --legacy-peer-deps
npm run dev
```

---

## Configuration

Edit `backend/.env`:

```env
HEYGEN_API_KEY=your_key_here     # Required — get from app.heygen.com
HEYGEN_BASE_URL=https://api.heygen.com
UPLOAD_DIR=uploads
OUTPUT_DIR=outputs
MAX_FILE_SIZE_MB=500
ALLOWED_ORIGINS=http://localhost:5173
```

---

## How to Get HeyGen IDs

1. Go to [app.heygen.com](https://app.heygen.com)
2. **Avatar ID**: Avatars → Select an avatar → Copy its ID
3. **Voice ID**: Voice → My Voices or Premium Voices → Copy ID
4. **API Key**: Settings → API → Create key

---

## Features

### Voice Analyzer (`/analyze` tab)
- Upload any audio or video file
- Detects: tone, energy level, pitch range, rhythm, speech rate
- Visualizes voice profile as a radar chart
- Recommends caption style + avatar tone

### Video Generator (`/generate` tab)
- **Avatar Script mode**: Write your own voiceover text
- **AI from Context mode**: Describe a topic → script is auto-generated
- Select YouTube (16:9), Instagram (9:16), or both simultaneously
- Apply voice profile settings from analysis

### Audio + Video Merge (`/merge` tab)
- Upload any video + audio file
- Replace audio track with generated voiceover
- Download the merged MP4

### Image Slideshow (`/slideshow` tab)
- Upload multiple images
- Add an audio track
- Configure duration per image + crossfade transitions
- Export as video in any aspect ratio

### Command Bar (`/command` tab)
```
/generate-video "Use my cloned voice to explain this MySQL schema"
/analyze-voice
/help
```

---

## API Reference

Full interactive docs at **http://localhost:8000/docs**

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/voice/analyze` | POST | Analyze voice from audio/video |
| `/api/voice/clone` | POST | Clone voice via HeyGen |
| `/api/voice/list` | GET | List HeyGen voices |
| `/api/voice/tts` | POST | Text-to-speech audio |
| `/api/video/generate` | POST | Generate HeyGen avatar video |
| `/api/video/generate-from-context` | POST | Auto-script + generate |
| `/api/video/status/{id}` | GET | Poll video status |
| `/api/video/merge` | POST | Merge audio onto video |
| `/api/video/slideshow` | POST | Images → slideshow video |
| `/api/video/thumbnail` | POST | Extract video thumbnail |
| `/api/video/list-avatars` | GET | List HeyGen avatars |

---

## Project Structure

```
EchoReel/
├── backend/
│   ├── main.py                    # FastAPI app entry point
│   ├── requirements.txt
│   ├── .env.example
│   ├── routers/
│   │   ├── voice.py               # Voice analysis & cloning endpoints
│   │   └── video.py               # Video generation & processing endpoints
│   └── services/
│       ├── voice_analyzer.py      # librosa-based voice analysis
│       ├── heygen_service.py      # HeyGen API client
│       └── video_processor.py     # ffmpeg video processing
├── frontend/
│   ├── src/
│   │   ├── App.jsx                # Main app with tab navigation
│   │   ├── components/
│   │   │   ├── VoiceAnalysisPanel.jsx
│   │   │   ├── VideoGeneratorPanel.jsx
│   │   │   ├── MergePanel.jsx
│   │   │   ├── SlideshowPanel.jsx
│   │   │   ├── CommandBar.jsx
│   │   │   ├── UploadZone.jsx
│   │   │   └── VoiceWave.jsx
│   │   └── utils/
│   │       └── api.js             # Axios API client
│   ├── package.json
│   └── vite.config.js             # Proxy: /api → localhost:8000
├── start.sh                       # Start both servers
├── start-backend.sh
├── start-frontend.sh
└── SETUP.md
```
