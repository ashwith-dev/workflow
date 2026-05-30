"""
WorkFlow API - Log Evaluation Routes
Handles task log submission, velocity-based fraud detection,
AI semantic verification, and persistence to Supabase.
"""

import time
import logging

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.services.ai_service import evaluate_worker_log
from app.core.config import supabase, IN_MEMORY_LOGS

# ---------------------------------------------------------------------------
# Router Setup
# ---------------------------------------------------------------------------

router = APIRouter()
logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

VELOCITY_TIME_THRESHOLD_SECONDS = 5
VELOCITY_WORD_COUNT_THRESHOLD = 50

# ---------------------------------------------------------------------------
# Request Schema
# ---------------------------------------------------------------------------

class LogSubmission(BaseModel):
    """
    Pydantic model representing an incoming task log submission.

    Attributes:
        task_description:       The original task assigned to the worker.
        worker_log:             The worker's written account of task completion.
        image_attached:         Whether the worker attached photographic evidence.
        task_opened_timestamp:  Unix timestamp (float) when the task was opened.
        submission_timestamp:   Unix timestamp (float) when the log was submitted.
    """
    task_description: str
    worker_log: str
    image_attached: bool
    task_opened_timestamp: float
    submission_timestamp: float


# ---------------------------------------------------------------------------
# POST /evaluate_log
# ---------------------------------------------------------------------------

@router.post("/evaluate_log")
async def evaluate_log(request: LogSubmission) -> dict:
    """
    Main log evaluation pipeline:
      1. Velocity Check Failsafe  — catches impossibly fast submissions.
      2. AI Semantic Evaluation   — scores log quality via Groq LLM.
      3. Persistence              — writes the result to Supabase or In-Memory fallback.
      4. Response                 — returns evaluation data to the dashboard.
    """

    time_taken: float = request.submission_timestamp - request.task_opened_timestamp
    word_count: int = len(request.worker_log.split())

    logger.info(
        "Velocity check — time_taken=%.2fs, word_count=%d",
        time_taken,
        word_count,
    )

    # -----------------------------------------------------------------------
    # STEP 1 — Velocity Check Failsafe
    # Detect copy-paste or AI-generated logs submitted suspiciously fast.
    # A human cannot legitimately type > 50 words in under 5 seconds.
    # -----------------------------------------------------------------------
    if time_taken < VELOCITY_TIME_THRESHOLD_SECONDS and word_count > VELOCITY_WORD_COUNT_THRESHOLD:
        logger.warning(
            "Velocity failsafe triggered — time_taken=%.2fs, word_count=%d",
            time_taken,
            word_count,
        )
        
        rationale = "System Alert: Typing velocity indicates unauthorized copy-paste or AI generation."
        
        log_record = {
            "id": f"log_fail_{int(time.time() * 1000)}",
            "task_description":      request.task_description,
            "worker_log":            request.worker_log,
            "image_attached":        request.image_attached,
            "task_opened_timestamp": request.task_opened_timestamp,
            "submission_timestamp":  request.submission_timestamp,
            "time_taken_seconds":    round(time_taken, 4),
            "word_count":            word_count,
            "score":                 0,
            "is_flagged":            True,
            "rationale":             rationale,
            "evaluated_at":          time.time(),
        }

        # Try to persist failed velocity log to Supabase so it registers on manager feed
        saved_db = False
        if supabase is not None:
            try:
                response = supabase.table("logs").insert(log_record).execute()
                if response.data:
                    saved_db = True
            except Exception as exc:
                logger.warning("Supabase failsafe insert failed: %s. Saving to local cache.", exc)
        
        if not saved_db:
            IN_MEMORY_LOGS.append(log_record)

        return {
            "score": 0,
            "is_flagged": True,
            "rationale": rationale,
        }

    # -----------------------------------------------------------------------
    # STEP 2 — AI Semantic Evaluation
    # Delegate to the AI service which calls the Groq LLM and returns a
    # structured evaluation of the worker's log against the task description.
    # -----------------------------------------------------------------------
    try:
        score, is_flagged, rationale = await evaluate_worker_log(
            task_description=request.task_description,
            worker_log=request.worker_log,
            image_attached=request.image_attached,
        )
    except Exception as exc:
        logger.exception("AI evaluation failed: %s", exc)
        score = 0
        is_flagged = True
        rationale = "System Error: AI evaluation failed to complete. Flagged for review."

    logger.info("AI evaluation complete — score=%s, is_flagged=%s", score, is_flagged)

    # -----------------------------------------------------------------------
    # STEP 3 — Persist to Supabase or In-Memory Fallback
    # Record the full submission and its evaluation result for audit trails.
    # -----------------------------------------------------------------------
    log_record = {
        "id": f"log_{int(time.time() * 1000)}",
        "task_description":      request.task_description,
        "worker_log":            request.worker_log,
        "image_attached":        request.image_attached,
        "task_opened_timestamp": request.task_opened_timestamp,
        "submission_timestamp":  request.submission_timestamp,
        "time_taken_seconds":    round(time_taken, 4),
        "word_count":            word_count,
        "score":                 score,
        "is_flagged":            is_flagged,
        "rationale":             rationale,
        "evaluated_at":          time.time(),
    }

    saved_db = False
    if supabase is not None:
        try:
            response = supabase.table("logs").insert(log_record).execute()
            if response.data:
                saved_db = True
                logger.info("Log persisted to Supabase — record id: %s", response.data[0].get("id"))
        except Exception as exc:
            logger.warning("Supabase insert failed: %s. Falling back to local in-memory store.", exc)

    if not saved_db:
        IN_MEMORY_LOGS.append(log_record)
        logger.info("Log persisted in-memory (count=%d) — record id: %s", len(IN_MEMORY_LOGS), log_record["id"])

    # -----------------------------------------------------------------------
    # STEP 4 — Return Evaluation Result to Frontend
    # -----------------------------------------------------------------------
    return {
        "score":      score,
        "is_flagged": is_flagged,
        "rationale":  rationale,
    }

# ---------------------------------------------------------------------------
# GET /logs
# ---------------------------------------------------------------------------

@router.get("/logs")
async def get_logs() -> list[dict]:
    """
    Query endpoint for the manager dashboard.
    Retrieves all audited shift logs from Supabase or the local cache,
    sorted chronologically (newest first).
    """
    daily_logs: list[dict] = []
    supabase_success = False

    if supabase is not None:
        try:
            response = (
                supabase.table("logs")
                .select("*")
                .order("evaluated_at", desc=True)
                .execute()
            )
            daily_logs = response.data or []
            supabase_success = True
        except Exception as exc:
            logger.warning("Supabase logs fetch failed: %s. Falling back to local cache.", exc)

    if not supabase_success:
        daily_logs = list(IN_MEMORY_LOGS)
        # Sort by evaluated_at descending
        daily_logs.sort(key=lambda x: x.get("evaluated_at", 0), reverse=True)

    return daily_logs