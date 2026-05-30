"""
WorkFlow API - Shift Briefing Routes
Fetches today's evaluated logs from Supabase and synthesises an
AI-generated manager briefing via the Groq LLM service.
"""

import logging
from datetime import datetime, timezone, date

from fastapi import APIRouter, HTTPException

from app.services.ai_service import generate_manager_briefing
from app.core.config import supabase, IN_MEMORY_LOGS

# ---------------------------------------------------------------------------
# Router Setup
# ---------------------------------------------------------------------------

router = APIRouter()
logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _format_logs_for_briefing(logs: list[dict]) -> str:
    """
    Converts a list of raw Supabase log records into a structured,
    human-readable string that the LLM can reason over effectively.

    Each entry surfaces the fields most relevant to a shift manager:
    task description, the worker's own words, the AI score, flag status,
    and the AI's rationale — in a numbered block format.

    Args:
        logs: List of log dicts returned directly from Supabase.

    Returns:
        A formatted multi-line string ready for LLM prompt injection.
    """
    sections: list[str] = []

    for index, log in enumerate(logs, start=1):
        flagged_label = "YES ⚠️" if log.get("is_flagged") else "NO ✅"

        section = (
            f"--- Log #{index} ---\n"
            f"Task Description : {log.get('task_description', 'N/A')}\n"
            f"Worker Log       : {log.get('worker_log', 'N/A')}\n"
            f"Image Attached   : {'Yes' if log.get('image_attached') else 'No'}\n"
            f"AI Score         : {log.get('score', 'N/A')} / 100\n"
            f"Flagged          : {flagged_label}\n"
            f"Rationale        : {log.get('rationale', 'N/A')}\n"
        )
        sections.append(section)

    return "\n".join(sections)


# ---------------------------------------------------------------------------
# GET /generate_briefing
# ---------------------------------------------------------------------------

@router.get("/generate_briefing")
async def generate_briefing() -> dict:
    """
    End-of-shift briefing pipeline:
      1. Query Supabase for all logs submitted today (UTC).
      2. Return an early response if no logs exist.
      3. Format logs into an LLM-digestible string.
      4. Call the AI service to synthesise a manager briefing paragraph.
      5. Return the briefing to the frontend dashboard.
    """

    # -----------------------------------------------------------------------
    # STEP 1 — Determine today's UTC date window
    # All timestamps are stored as Unix floats (evaluated_at). We convert
    # today's midnight boundaries to floats for a clean Supabase range query,
    # keeping everything in UTC to avoid timezone-related data gaps.
    # -----------------------------------------------------------------------

    today: date = datetime.now(timezone.utc).date()

    # Start of today  →  e.g. 2024-06-10 00:00:00 UTC
    start_of_day = datetime(
        today.year, today.month, today.day,
        tzinfo=timezone.utc,
    ).timestamp()

    # Start of tomorrow  →  exclusive upper bound
    end_of_day = datetime(
        today.year, today.month, today.day + 1,
        tzinfo=timezone.utc,
    ).timestamp()

    logger.info(
        "Fetching logs for %s (%.0f → %.0f UTC)",
        today.isoformat(),
        start_of_day,
        end_of_day,
    )

    # -----------------------------------------------------------------------
    # STEP 2 — Query Supabase `logs` table for today's records (or fallback)
    # -----------------------------------------------------------------------

    daily_logs: list[dict] = []
    supabase_success = False

    if supabase is not None:
        try:
            response = (
                supabase.table("logs")
                .select(
                    "task_description, worker_log, image_attached, "
                    "score, is_flagged, rationale, evaluated_at"
                )
                .gte("evaluated_at", start_of_day)   # evaluated_at >= start_of_day
                .lt("evaluated_at", end_of_day)       # evaluated_at <  end_of_day
                .order("evaluated_at", desc=False)    # chronological order
                .execute()
            )
            daily_logs = response.data or []
            supabase_success = True
        except Exception as exc:
            logger.warning("Supabase briefing query failed: %s. Falling back to local cache.", exc)

    if not supabase_success:
        # Filter IN_MEMORY_LOGS for evaluated_at within [start_of_day, end_of_day]
        daily_logs = [
            log for log in IN_MEMORY_LOGS
            if start_of_day <= log.get("evaluated_at", 0) < end_of_day
        ]
        # Sort chronologically by evaluated_at
        daily_logs.sort(key=lambda x: x.get("evaluated_at", 0))

    logger.info("Retrieved %d log(s) for %s.", len(daily_logs), today.isoformat())

    # -----------------------------------------------------------------------
    # STEP 3 — Early return when no logs exist for the day
    # -----------------------------------------------------------------------

    if not daily_logs:
        return {"briefing": "No logs submitted today."}

    # -----------------------------------------------------------------------
    # STEP 4 — Format logs and generate AI briefing
    # The formatted string gives the LLM clear, labelled context about every
    # task attempted today, including flags and scores, so the briefing
    # paragraph it produces is grounded in real shift data.
    # -----------------------------------------------------------------------

    formatted_logs: str = _format_logs_for_briefing(daily_logs)

    logger.debug("Formatted log payload sent to AI service:\n%s", formatted_logs)

    try:
        briefing_text: str = await generate_manager_briefing(formatted_logs)
    except Exception as exc:
        logger.exception("AI briefing generation failed: %s", exc)
        raise HTTPException(
            status_code=502,
            detail="AI briefing service is unavailable. Please try again shortly.",
        ) from exc

    logger.info("Manager briefing generated successfully (%d chars).", len(briefing_text))

    # -----------------------------------------------------------------------
    # STEP 5 — Return the synthesised briefing to the frontend
    # -----------------------------------------------------------------------

    return {"briefing": briefing_text}