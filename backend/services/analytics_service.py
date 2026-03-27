"""
EchoReel Analytics Service
Fetches LIVE stats from YouTube Data API v3 and Instagram Graph API.

YouTube setup (free):
  1. Go to https://console.cloud.google.com → New project
  2. Enable "YouTube Data API v3"
  3. Create credentials → API Key
  4. Set YOUTUBE_API_KEY in .env

Instagram setup:
  1. Convert your Instagram account to Creator/Business
  2. Connect to a Facebook Page
  3. Create a Facebook App at https://developers.facebook.com
  4. Add Instagram Graph API product
  5. Generate a long-lived access token
  6. Set INSTAGRAM_ACCESS_TOKEN + INSTAGRAM_USER_ID in .env
"""

import os
import httpx
from typing import Optional

YOUTUBE_API_KEY   = os.getenv("YOUTUBE_API_KEY", "")
YOUTUBE_CHANNEL   = os.getenv("YOUTUBE_CHANNEL_HANDLE", "anulogiclab")

INSTAGRAM_TOKEN   = os.getenv("INSTAGRAM_ACCESS_TOKEN", "")
INSTAGRAM_USER_ID = os.getenv("INSTAGRAM_USER_ID", "")

YT_BASE  = "https://www.googleapis.com/youtube/v3"
IG_BASE  = "https://graph.instagram.com/v19.0"


# ── YouTube ────────────────────────────────────────────────────────────────────

async def get_youtube_channel_stats() -> dict:
    """
    Returns live channel stats: subscribers, total views, video count,
    plus the 10 most recent videos with their view/like/comment counts.
    Requires YOUTUBE_API_KEY in .env.
    """
    if not YOUTUBE_API_KEY:
        return {"error": "YOUTUBE_API_KEY not set in .env"}

    async with httpx.AsyncClient(timeout=15) as client:
        # 1. Resolve channel handle → channel ID
        search_resp = await client.get(f"{YT_BASE}/channels", params={
            "part":       "snippet,statistics",
            "forHandle":  YOUTUBE_CHANNEL,
            "key":        YOUTUBE_API_KEY,
        })
        search_resp.raise_for_status()
        data = search_resp.json()

        items = data.get("items", [])
        if not items:
            return {"error": f"Channel '@{YOUTUBE_CHANNEL}' not found. Check YOUTUBE_CHANNEL_HANDLE in .env"}

        channel    = items[0]
        channel_id = channel["id"]
        stats      = channel.get("statistics", {})
        snippet    = channel.get("snippet", {})

        channel_data = {
            "channel_id":      channel_id,
            "title":           snippet.get("title"),
            "description":     snippet.get("description", "")[:200],
            "published_at":    snippet.get("publishedAt"),
            "thumbnail":       snippet.get("thumbnails", {}).get("medium", {}).get("url"),
            "subscribers":     int(stats.get("subscriberCount", 0)),
            "total_views":     int(stats.get("viewCount", 0)),
            "video_count":     int(stats.get("videoCount", 0)),
            "hidden_sub_count": stats.get("hiddenSubscriberCount", False),
        }

        # 2. Get recent videos
        uploads_resp = await client.get(f"{YT_BASE}/search", params={
            "part":       "snippet",
            "channelId":  channel_id,
            "order":      "date",
            "maxResults": 10,
            "type":       "video",
            "key":        YOUTUBE_API_KEY,
        })
        uploads_resp.raise_for_status()
        uploads = uploads_resp.json()

        video_ids = [
            item["id"]["videoId"]
            for item in uploads.get("items", [])
            if item.get("id", {}).get("videoId")
        ]

        videos = []
        if video_ids:
            # 3. Batch-fetch video stats
            stats_resp = await client.get(f"{YT_BASE}/videos", params={
                "part":  "snippet,statistics",
                "id":    ",".join(video_ids),
                "key":   YOUTUBE_API_KEY,
            })
            stats_resp.raise_for_status()
            for v in stats_resp.json().get("items", []):
                vs = v.get("statistics", {})
                sn = v.get("snippet", {})
                videos.append({
                    "video_id":     v["id"],
                    "title":        sn.get("title"),
                    "published_at": sn.get("publishedAt"),
                    "thumbnail":    sn.get("thumbnails", {}).get("medium", {}).get("url"),
                    "url":          f"https://www.youtube.com/watch?v={v['id']}",
                    "views":        int(vs.get("viewCount",    0)),
                    "likes":        int(vs.get("likeCount",    0)),
                    "comments":     int(vs.get("commentCount", 0)),
                    "favorites":    int(vs.get("favoriteCount", 0)),
                })

        return {
            "platform": "youtube",
            "channel":  channel_data,
            "recent_videos": videos,
        }


async def get_youtube_video_stats(video_id: str) -> dict:
    """Fetch stats for a single YouTube video by ID or URL."""
    if not YOUTUBE_API_KEY:
        return {"error": "YOUTUBE_API_KEY not set in .env"}

    # Extract video ID from URL if full URL passed
    if "watch?v=" in video_id:
        video_id = video_id.split("watch?v=")[-1].split("&")[0]
    elif "youtu.be/" in video_id:
        video_id = video_id.split("youtu.be/")[-1].split("?")[0]

    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.get(f"{YT_BASE}/videos", params={
            "part": "snippet,statistics",
            "id":   video_id,
            "key":  YOUTUBE_API_KEY,
        })
        resp.raise_for_status()
        items = resp.json().get("items", [])
        if not items:
            return {"error": f"Video '{video_id}' not found"}

        v  = items[0]
        vs = v.get("statistics", {})
        sn = v.get("snippet", {})
        return {
            "video_id":     v["id"],
            "title":        sn.get("title"),
            "channel":      sn.get("channelTitle"),
            "published_at": sn.get("publishedAt"),
            "thumbnail":    sn.get("thumbnails", {}).get("medium", {}).get("url"),
            "url":          f"https://www.youtube.com/watch?v={v['id']}",
            "views":        int(vs.get("viewCount",    0)),
            "likes":        int(vs.get("likeCount",    0)),
            "comments":     int(vs.get("commentCount", 0)),
        }


# ── Instagram ──────────────────────────────────────────────────────────────────

async def get_instagram_profile_stats() -> dict:
    """
    Returns live Instagram profile stats: followers, following, media count
    plus recent posts with likes and comments.
    Requires INSTAGRAM_ACCESS_TOKEN + INSTAGRAM_USER_ID in .env.
    See services/analytics_service.py header for setup instructions.
    """
    if not INSTAGRAM_TOKEN or not INSTAGRAM_USER_ID:
        return {
            "error": "Instagram API not configured",
            "setup": (
                "1. Convert Instagram to Business/Creator account\n"
                "2. Connect to a Facebook Page\n"
                "3. Create a Facebook App at developers.facebook.com\n"
                "4. Generate access token with instagram_basic + pages_read_engagement\n"
                "5. Set INSTAGRAM_ACCESS_TOKEN and INSTAGRAM_USER_ID in backend/.env"
            )
        }

    async with httpx.AsyncClient(timeout=15) as client:
        # Profile stats
        profile_resp = await client.get(
            f"{IG_BASE}/{INSTAGRAM_USER_ID}",
            params={
                "fields": "id,username,name,biography,followers_count,follows_count,media_count,profile_picture_url,website",
                "access_token": INSTAGRAM_TOKEN,
            }
        )
        profile_resp.raise_for_status()
        profile = profile_resp.json()

        # Recent media
        media_resp = await client.get(
            f"{IG_BASE}/{INSTAGRAM_USER_ID}/media",
            params={
                "fields":       "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count",
                "limit":        12,
                "access_token": INSTAGRAM_TOKEN,
            }
        )
        media_resp.raise_for_status()
        media_data = media_resp.json()

        posts = []
        for m in media_data.get("data", []):
            posts.append({
                "id":             m.get("id"),
                "caption":        (m.get("caption") or "")[:120],
                "type":           m.get("media_type"),
                "url":            m.get("permalink"),
                "thumbnail":      m.get("thumbnail_url") or m.get("media_url"),
                "published_at":   m.get("timestamp"),
                "likes":          m.get("like_count", 0),
                "comments":       m.get("comments_count", 0),
            })

        return {
            "platform":        "instagram",
            "username":        profile.get("username"),
            "name":            profile.get("name"),
            "bio":             profile.get("biography", "")[:200],
            "followers":       profile.get("followers_count", 0),
            "following":       profile.get("follows_count", 0),
            "media_count":     profile.get("media_count", 0),
            "profile_picture": profile.get("profile_picture_url"),
            "website":         profile.get("website"),
            "recent_posts":    posts,
        }
