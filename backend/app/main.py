import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from .database import Base, engine
from . import models  # noqa: F401  (register tables)
from .auth_routes import router as auth_router
from .api_routes import router as api_router
from .multiplayer import router as mp_router


@asynccontextmanager
async def lifespan(app):
    Base.metadata.create_all(engine)
    yield

app = FastAPI(title="TypeSmart API", version="1.0.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware,
                   allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
                   allow_methods=["*"], allow_headers=["*"])
app.include_router(auth_router)
app.include_router(api_router)
app.include_router(mp_router)


@app.get("/api/health")
def health():
    return {"status": "ok"}

# Serve the built frontend (frontend/dist) when present — single-process deployment.
_dist = os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "dist")
class SPAFiles(StaticFiles):
    """Serve index.html for unknown paths so client-side routes (/dashboard, /nature…) survive a refresh."""
    async def get_response(self, path, scope):
        try:
            return await super().get_response(path, scope)
        except Exception:
            if path.startswith(("api/", "ws/")):
                raise
            return await super().get_response("index.html", scope)

if os.path.isdir(_dist):
    app.mount("/", SPAFiles(directory=_dist, html=True), name="spa")
