"""
WorkFlow API - Main Entry Point
AI-powered task accountability and semantic verification platform for Plato manufacturing floor.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.logs import router as logs_router
from app.api.routes.briefing import router as briefing_router
from app.api.routes.tasks import router as tasks_router

# ---------------------------------------------------------------------------
# Application Initialisation
# ---------------------------------------------------------------------------

app = FastAPI(
    title="WorkFlow API",
    description=(
        "AI verification engine for Plato's manufacturing floor. "
        "Provides semantic task validation, shift-log analysis, and "
        "intelligent briefing generation powered by Groq LLMs."
    ),
    version="1.0.0",
)

# ---------------------------------------------------------------------------
# CORS Middleware
# Allow the Next.js frontend (port 3000) to communicate with this API.
# ---------------------------------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------

# Shift / task log routes  →  /api/v1/logs/...
app.include_router(
    logs_router,
    prefix="/api/v1",
    tags=["Logs"],
)

# Shift briefing generation routes  →  /api/v1/briefing/...
app.include_router(
    briefing_router,
    prefix="/api/v1",
    tags=["Briefing"],
)

# Active shift tasks routes  →  /api/v1/...
app.include_router(
    tasks_router,
    prefix="/api/v1",
    tags=["Tasks"],
)

# ---------------------------------------------------------------------------
# Health Check
# ---------------------------------------------------------------------------

@app.get("/", tags=["Health"])
async def root() -> dict:
    """
    Root health-check endpoint.
    Returns a simple JSON payload confirming the API is online and accepting
    requests. Useful for container orchestration liveness probes.
    """
    return {
        "status": "active",
        "api": "WorkFlow API",
        "version": "1.0.0",
        "message": "AI verification engine is operational.",
    }