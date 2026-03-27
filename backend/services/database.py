"""
EchoReel — SQLite Database Layer
Tracks every generated video job so history survives server restarts.
DB file: backend/echoreel.db  (auto-created on first run)
"""

import sqlite3
import os
import json
from datetime import datetime
from typing import Optional, List, Dict, Any

DB_PATH = os.getenv("DB_PATH", os.path.join(os.path.dirname(__file__), "..", "echoreel.db"))


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row          # rows behave like dicts
    conn.execute("PRAGMA journal_mode=WAL") # safe concurrent access
    return conn


def init_db():
    """Create tables if they don't exist. Called once at app startup."""
    with get_conn() as conn:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS jobs (
                id            INTEGER PRIMARY KEY AUTOINCREMENT,
                video_id      TEXT UNIQUE,
                job_type      TEXT NOT NULL,          -- avatar | voiceover | slideshow | photo_avatar | context
                script_text   TEXT,
                avatar_id     TEXT,
                voice_id      TEXT,
                aspect_ratio  TEXT,
                platform      TEXT,                   -- youtube | instagram | both
                caption_style TEXT,
                status        TEXT DEFAULT 'queued',  -- queued | processing | completed | failed
                output_url    TEXT,
                output_path   TEXT,
                error_message TEXT,
                metadata      TEXT,                   -- JSON blob for extra fields
                created_at    TEXT NOT NULL,
                updated_at    TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS assets (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                job_id      INTEGER REFERENCES jobs(id),
                asset_type  TEXT,                     -- video | image | audio
                filename    TEXT,
                file_path   TEXT,
                heygen_asset_id TEXT,
                created_at  TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_jobs_video_id   ON jobs(video_id);
            CREATE INDEX IF NOT EXISTS idx_jobs_status     ON jobs(status);
            CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON jobs(created_at);
        """)


# ── Job CRUD ───────────────────────────────────────────────────────────────────

def create_job(
    job_type: str,
    script_text: str = None,
    avatar_id: str = None,
    voice_id: str = None,
    aspect_ratio: str = None,
    platform: str = None,
    caption_style: str = None,
    metadata: dict = None,
    video_id: str = None,
) -> int:
    """Insert a new job record. Returns the row id."""
    now = datetime.utcnow().isoformat()
    with get_conn() as conn:
        cur = conn.execute(
            """INSERT INTO jobs
               (video_id, job_type, script_text, avatar_id, voice_id,
                aspect_ratio, platform, caption_style, metadata, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                video_id,
                job_type,
                script_text,
                avatar_id,
                voice_id,
                aspect_ratio,
                platform,
                caption_style,
                json.dumps(metadata) if metadata else None,
                now,
                now,
            ),
        )
        return cur.lastrowid


def update_job(
    video_id: str,
    status: str = None,
    output_url: str = None,
    output_path: str = None,
    error_message: str = None,
    metadata: dict = None,
):
    """Update job status / output after polling."""
    now = datetime.utcnow().isoformat()
    fields, values = [], []

    if status        is not None: fields.append("status = ?");        values.append(status)
    if output_url    is not None: fields.append("output_url = ?");    values.append(output_url)
    if output_path   is not None: fields.append("output_path = ?");   values.append(output_path)
    if error_message is not None: fields.append("error_message = ?"); values.append(error_message)
    if metadata      is not None: fields.append("metadata = ?");      values.append(json.dumps(metadata))

    if not fields:
        return

    fields.append("updated_at = ?")
    values.append(now)
    values.append(video_id)

    with get_conn() as conn:
        conn.execute(
            f"UPDATE jobs SET {', '.join(fields)} WHERE video_id = ?",
            values,
        )


def get_job(video_id: str) -> Optional[Dict[str, Any]]:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM jobs WHERE video_id = ?", (video_id,)).fetchone()
        return _row_to_dict(row) if row else None


def list_jobs(
    limit: int = 50,
    offset: int = 0,
    status: str = None,
    job_type: str = None,
    platform: str = None,
) -> List[Dict[str, Any]]:
    query = "SELECT * FROM jobs"
    filters, params = [], []

    if status:   filters.append("status = ?");   params.append(status)
    if job_type: filters.append("job_type = ?"); params.append(job_type)
    if platform: filters.append("platform = ?"); params.append(platform)

    if filters:
        query += " WHERE " + " AND ".join(filters)

    query += " ORDER BY created_at DESC LIMIT ? OFFSET ?"
    params += [limit, offset]

    with get_conn() as conn:
        rows = conn.execute(query, params).fetchall()
        return [_row_to_dict(r) for r in rows]


def get_stats() -> Dict[str, Any]:
    """Summary counts for the dashboard."""
    with get_conn() as conn:
        total     = conn.execute("SELECT COUNT(*) FROM jobs").fetchone()[0]
        completed = conn.execute("SELECT COUNT(*) FROM jobs WHERE status='completed'").fetchone()[0]
        failed    = conn.execute("SELECT COUNT(*) FROM jobs WHERE status='failed'").fetchone()[0]
        queued    = conn.execute("SELECT COUNT(*) FROM jobs WHERE status IN ('queued','processing')").fetchone()[0]
        by_type   = conn.execute(
            "SELECT job_type, COUNT(*) as cnt FROM jobs GROUP BY job_type"
        ).fetchall()
        by_platform = conn.execute(
            "SELECT platform, COUNT(*) as cnt FROM jobs WHERE platform IS NOT NULL GROUP BY platform"
        ).fetchall()
        recent = conn.execute(
            "SELECT * FROM jobs ORDER BY created_at DESC LIMIT 5"
        ).fetchall()
    return {
        "total": total,
        "completed": completed,
        "failed": failed,
        "in_progress": queued,
        "by_type": {r["job_type"]: r["cnt"] for r in by_type},
        "by_platform": {r["platform"]: r["cnt"] for r in by_platform},
        "recent": [_row_to_dict(r) for r in recent],
    }


def _row_to_dict(row: sqlite3.Row) -> Dict[str, Any]:
    d = dict(row)
    if d.get("metadata"):
        try:
            d["metadata"] = json.loads(d["metadata"])
        except Exception:
            pass
    return d
