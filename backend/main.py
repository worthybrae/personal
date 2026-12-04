import os
from pathlib import Path
from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, HTMLResponse, RedirectResponse
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()

frontend_port = os.getenv("FRONTEND_PORT", "5176")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        f"http://localhost:{frontend_port}",
        "https://worthyrae.com",
        "https://www.worthyrae.com",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

STATIC_DIR = Path(__file__).parent / "static"


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/analytics/overview")
async def analytics_overview():
    from analytics import get_overview
    return get_overview()


@app.get("/api/analytics/projects")
async def analytics_projects():
    from analytics import get_project_analytics
    return {"projects": get_project_analytics()}


@app.get("/api/analytics/project/{slug}")
async def analytics_project_detail(slug: str):
    from analytics import get_project_detail
    return get_project_detail(slug)


@app.get("/api/analytics/pages")
async def analytics_pages():
    from analytics import get_page_views
    return {"pages": get_page_views()}


@app.get("/api/blog")
async def blog_list():
    from blog import list_posts
    return {"posts": list_posts()}


@app.get("/api/blog/{slug}")
async def blog_detail(slug: str):
    from blog import get_post
    post = get_post(slug)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    return post


@app.get("/api/music/catalog")
async def music_catalog():
    from music import get_catalog
    catalog = get_catalog()
    if catalog is None:
        raise HTTPException(status_code=503, detail="music catalog unavailable")
    return catalog


@app.get("/api/music/stream/{track_id}")
async def music_stream(track_id: str):
    from music import get_stream_url
    url = get_stream_url(track_id)
    if url is None:
        raise HTTPException(status_code=404, detail="unknown track")
    return RedirectResponse(url, status_code=302)


@app.post("/api/music/plays/{track_id}")
async def music_record_play(track_id: str):
    from music import record_play, get_play_stats
    if not record_play(track_id):
        raise HTTPException(status_code=404, detail="unknown track")
    # Return the fresh stat so the client can update its display immediately.
    return get_play_stats()


@app.get("/api/music/plays/stats")
async def music_play_stats():
    from music import get_play_stats
    return get_play_stats()


@app.get("/api/music/art/{track_id}")
async def music_art(track_id: str):
    from music import get_catalog, get_art
    catalog = get_catalog()
    if catalog is None:
        raise HTTPException(status_code=503, detail="music catalog unavailable")
    art_bytes = get_art(track_id)
    if art_bytes is None:
        raise HTTPException(status_code=404, detail="unknown track or no artwork")
    return Response(
        content=art_bytes,
        media_type="image/jpeg",
        headers={"Cache-Control": "public, max-age=86400"}
    )


@app.get("/api/spotify/now-playing")
def spotify_now_playing():
    from spotify import get_now_playing
    return get_now_playing()

@app.get("/api/spotify/top-tracks")
def spotify_top_tracks():
    from spotify import get_top_tracks
    return get_top_tracks()

@app.get("/api/spotify/callback")
def spotify_callback(code: str):
    """One-time OAuth callback to capture refresh token."""
    from spotify import _get_client
    _get_client()
    return {"status": "authenticated"}


@app.get("/api/github/activity")
def github_activity():
    from github import get_activity
    return get_activity()


@app.get("/api/letterboxd/recent")
def letterboxd_recent():
    from letterboxd import get_recent_films
    return get_recent_films()


@app.get("/sitemap.xml")
async def sitemap():
    from seo import build_sitemap
    return Response(
        content=build_sitemap(),
        media_type="application/xml",
        headers={"Cache-Control": "public, max-age=3600"},
    )


# The work list and project pages moved from /feed and /work/* to /code.
# Permanent redirects keep old links and search results working.
@app.get("/feed")
async def legacy_feed():
    return RedirectResponse("/code", status_code=301)


@app.get("/work/{slug:path}")
async def legacy_work(slug: str):
    return RedirectResponse(f"/code/{slug.strip('/')}", status_code=301)


# The koi pond piece was replaced by the lava lamp.
@app.get("/art/koi-pond")
async def legacy_koi_pond():
    return RedirectResponse("/art/lava-lamp", status_code=301)


# Serve frontend static files (JS, CSS, assets)
if STATIC_DIR.exists():
    app.mount("/assets", StaticFiles(directory=STATIC_DIR / "assets"), name="assets")

    @app.get("/{path:path}")
    async def spa_fallback(path: str):
        from seo import render_index

        file = STATIC_DIR / path
        if file.is_file() and file.name != "index.html":
            return FileResponse(file)

        # Every other path is a client route. Serve index.html with the SEO
        # block rewritten for that route so crawlers and link unfurlers get
        # real metadata instead of the home-page defaults.
        document = render_index(path)
        if document is None:
            return FileResponse(STATIC_DIR / "index.html")
        return HTMLResponse(document)


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", "8001"))
    uvicorn.run(app, host="0.0.0.0", port=port)
