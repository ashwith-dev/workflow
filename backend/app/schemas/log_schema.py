"""
WorkFlow API - Pydantic Schemas
Request validation and response serialisation models for the log evaluation
and manager briefing pipelines. All Field metadata surfaces directly in the
FastAPI auto-generated Swagger UI (/docs) for clear API documentation.
"""

from pydantic import BaseModel, Field

# ---------------------------------------------------------------------------
# Request Schemas  (Frontend → API)
# ---------------------------------------------------------------------------

class LogSubmissionRequest(BaseModel):
    """
    Validates the incoming POST body from the frontend when a worker submits
    a shift log for AI evaluation.

    All fields are required — the frontend must supply every value before
    the endpoint will accept the request, preventing partial submissions
    from reaching the AI evaluation pipeline.
    """

    task_description: str = Field(
        ...,
        min_length=10,
        max_length=2000,
        title="Task Description",
        description=(
            "The original task assigned to the worker by the shift manager. "
            "Used as the ground-truth reference during AI semantic evaluation."
        ),
        examples=["Inspect and seal 200 units of eco-kraft boxes on Line 3, "
                  "ensuring no tears or misaligned flaps before palletising."],
    )

    worker_log: str = Field(
        ...,
        min_length=1,
        max_length=5000,
        title="Worker Log",
        description=(
            "The raw, free-text log submitted by the worker describing what "
            "they did to complete the task. This is the untrusted input that "
            "the AI auditor evaluates for accuracy, specificity, and integrity."
        ),
        examples=["Completed inspection of 200 kraft boxes on Line 3. Found 3 units "
                  "with misaligned flaps and set them aside for rework. Remaining "
                  "197 units were sealed and moved to Pallet Bay 4 by 14:35."],
    )

    image_attached: bool = Field(
        ...,
        title="Image Attached",
        description=(
            "Indicates whether the worker uploaded photographic evidence of "
            "task completion alongside this log submission. A value of true "
            "may positively influence the AI evaluation score."
        ),
        examples=[True],
    )

    task_opened_timestamp: float = Field(
        ...,
        gt=0,
        title="Task Opened Timestamp",
        description=(
            "Unix epoch timestamp (seconds, UTC) recorded the moment the "
            "worker opened and viewed the assigned task on their device. "
            "Used in conjunction with submission_timestamp for the velocity "
            "check failsafe that detects implausibly fast submissions."
        ),
        examples=[1718012400.0],
    )

    submission_timestamp: float = Field(
        ...,
        gt=0,
        title="Submission Timestamp",
        description=(
            "Unix epoch timestamp (seconds, UTC) recorded at the exact moment "
            "the worker tapped 'Submit'. The delta between this value and "
            "task_opened_timestamp determines whether the submission velocity "
            "is physically plausible for a human typist."
        ),
        examples=[1718012947.5],
    )

    model_config = {
        "json_schema_extra": {
            "example": {
                "task_description": (
                    "Inspect and seal 200 units of eco-kraft boxes on Line 3, "
                    "ensuring no tears or misaligned flaps before palletising."
                ),
                "worker_log": (
                    "Completed inspection of 200 kraft boxes on Line 3. Found 3 units "
                    "with misaligned flaps and set them aside for rework. Remaining "
                    "197 units were sealed and moved to Pallet Bay 4 by 14:35."
                ),
                "image_attached": True,
                "task_opened_timestamp": 1718012400.0,
                "submission_timestamp":  1718012947.5,
            }
        }
    }


# ---------------------------------------------------------------------------
# Response Schemas  (API → Frontend)
# ---------------------------------------------------------------------------

class LogEvaluationResponse(BaseModel):
    """
    Structures the JSON payload returned to the frontend after the AI has
    evaluated a worker's log submission.

    The frontend consumes these three fields to update the manager dashboard
    task card: rendering the score badge, setting the flag indicator colour,
    and displaying the AI's one-sentence rationale beneath the log entry.
    """

    score: int = Field(
        ...,
        ge=0,
        le=100,
        title="Evaluation Score",
        description=(
            "Integer quality score assigned by the AI auditor, ranging from "
            "0 (completely fraudulent or irrelevant) to 100 (exemplary, "
            "detailed, and fully verifiable). Scores below 50 are automatically "
            "accompanied by is_flagged=true."
        ),
        examples=[82],
    )

    is_flagged: bool = Field(
        ...,
        title="Flagged for Review",
        description=(
            "True if the AI determined the log requires human manager review. "
            "Triggers include: a score below 50, generic or templated language, "
            "absence of task-specific detail, or a failed velocity check."
        ),
        examples=[False],
    )

    rationale: str = Field(
        ...,
        title="AI Rationale",
        description=(
            "A single, concise sentence from the AI auditor explaining the "
            "score and flag decision. Displayed on the manager dashboard beneath "
            "each evaluated log entry to give actionable context at a glance."
        ),
        examples=["Log demonstrates specific, task-matched detail including unit "
                  "counts, defect identification, and a timestamped completion "
                  "note, with photographic evidence further supporting the claim."],
    )

    model_config = {
        "json_schema_extra": {
            "example": {
                "score":      82,
                "is_flagged": False,
                "rationale":  (
                    "Log demonstrates specific, task-matched detail including unit "
                    "counts, defect identification, and a timestamped completion "
                    "note, with photographic evidence further supporting the claim."
                ),
            }
        }
    }


class DailyBriefingResponse(BaseModel):
    """
    Structures the JSON payload returned to the frontend after the AI has
    synthesised a manager briefing from all logs submitted during the
    current shift day.

    The frontend renders this single field inside the briefing panel on the
    manager dashboard, replacing the loading skeleton once the stream resolves.
    """

    briefing: str = Field(
        ...,
        title="Manager Shift Briefing",
        description=(
            "A single synthesised paragraph (maximum 4 sentences) generated "
            "by the AI Operations Director persona. Covers overall production "
            "performance, notable wins, flagged anomalies, and a recommended "
            "action for the incoming shift manager."
        ),
        examples=[(
            "Today's shift achieved strong overall compliance, with 11 of 14 "
            "submitted logs scoring above 75 and demonstrating task-specific "
            "detail across Lines 2, 3, and 5. Line 3's kraft box inspection "
            "and Line 5's adhesive calibration were standout submissions, both "
            "backed by photographic evidence. However, two logs on Line 1 were "
            "flagged for generic language and implausible submission velocity, "
            "warranting direct follow-up with the workers involved before the "
            "next shift begins."
        )],
    )

    model_config = {
        "json_schema_extra": {
            "example": {
                "briefing": (
                    "Today's shift achieved strong overall compliance, with 11 of 14 "
                    "submitted logs scoring above 75 and demonstrating task-specific "
                    "detail across Lines 2, 3, and 5. Line 3's kraft box inspection "
                    "and Line 5's adhesive calibration were standout submissions, both "
                    "backed by photographic evidence. However, two logs on Line 1 were "
                    "flagged for generic language and implausible submission velocity, "
                    "warranting direct follow-up with the workers involved before the "
                    "next shift begins."
                )
            }
        }
    }