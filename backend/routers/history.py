"""
History Router — Query all past video generation jobs from SQLite.

GET /history/jobs              — list all jobs (paginated, filterable)
GET /history/jobs/{video_id}   — single job detail
GET /history/stats             — counts by status / type / platform
DELETE /history/jobs/{video_id} — remove a record (file stays on disk)
"""

from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from services import database

router = APIRouter(prefix="/history", tags=["history"])


@router.get("/jobs")
async def list_jobs(
    limit:    int            = Query(50,  ge=1, le=200),
    offset:   int            = Query(0,   ge=0),
    status:   Optional[str]  = Query(None, description="queued | processing | completed | failed"),
    job_type: Optional[str]  = Query(None, description="avatar | voiceover | slideshow | photo_avatar | context"),
    platform: Optional[str]  = Query(None, description="youtube | instagram | both"),
):
    """
    Return paginated job history — newest first.
    Use ?status=completed to see only finished videos.
    Use ?platform=instagram to filter by platform.
    """
    jobs = database.list_jobs(
        limit=limit,
        offset=offset,
        status=status,
        job_type=job_type,
        platform=platform,
    )
    return {
        "total_returned": len(jobs),
        "limit": limit,
        "offset": offset,
        "jobs": jobs,
    }


@router.get("/jobs/{video_id}")
async def get_job(video_id: str):
    """Return full detail for one job by its HeyGen video_id."""
    job = database.get_job(video_id)
    if not job:
        raise HTTPException(status_code=404, detail=f"No job found for video_id={video_id}")
    return job


@router.get("/stats")
async def get_stats():
    """
    Summary stats: total jobs, completed, failed, in-progress,
    breakdown by type and platform, and the 5 most recent jobs.
    """
    return database.get_stats()


@router.delete("/jobs/{video_id}")
async def delete_job(video_id: str):
    """Remove a job record from history (does not delete the output file)."""
    job = database.get_job(video_id)
    if not job:
        raise HTTPException(status_code=404, detail=f"No job found for video_id={video_id}")
    from services.database import get_conn
    with get_conn() as conn:
        conn.execute("DELETE FROM jobs WHERE video_id = ?", (video_id,))
    return {"success": True, "deleted_video_id": video_id}
