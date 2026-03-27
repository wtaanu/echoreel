"""
Analytics Router — Live channel stats for YouTube and Instagram.

GET /analytics/youtube          – channel stats + 10 recent videos
GET /analytics/youtube/video    – single video stats by URL or ID
GET /analytics/instagram        – profile stats + 12 recent posts
GET /analytics/combined         – both platforms in one call
"""

from fastapi import APIRouter, Query, HTTPException
from fastapi.responses import JSONResponse
from services import analytics_service

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/youtube")
async def youtube_stats():
    """Live YouTube channel stats for @anulogiclab."""
    try:
        result = await analytics_service.get_youtube_channel_stats()
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
        return JSONResponse(content={"success": True, **result})
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"YouTube API error: {str(e)}")


@router.get("/youtube/video")
async def youtube_video_stats(
    url: str = Query(..., description="YouTube video URL or video ID"),
):
    """Live stats for a specific YouTube video."""
    try:
        result = await analytics_service.get_youtube_video_stats(url)
        if "error" in result:
            raise HTTPException(status_code=404, detail=result["error"])
        return JSONResponse(content={"success": True, **result})
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"YouTube API error: {str(e)}")


@router.get("/instagram")
async def instagram_stats():
    """Live Instagram profile stats for @anutechaitools."""
    try:
        result = await analytics_service.get_instagram_profile_stats()
        if "error" in result:
            return JSONResponse(
                status_code=400,
                content={"success": False, **result}
            )
        return JSONResponse(content={"success": True, **result})
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Instagram API error: {str(e)}")


@router.get("/combined")
async def combined_stats():
    """Fetch YouTube + Instagram stats in a single call."""
    import asyncio
    yt_task = analytics_service.get_youtube_channel_stats()
    ig_task = analytics_service.get_instagram_profile_stats()
    yt, ig  = await asyncio.gather(yt_task, ig_task, return_exceptions=True)

    return JSONResponse(content={
        "success":   True,
        "youtube":   yt  if not isinstance(yt, Exception) else {"error": str(yt)},
        "instagram": ig  if not isinstance(ig, Exception) else {"error": str(ig)},
    })
