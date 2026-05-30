"""
WorkFlow API - Tasks Route
Provides active shift tasks for workers to select and evaluate.
"""

from fastapi import APIRouter

router = APIRouter()

# Realistic shift tasks for Plato's eco-friendly manufacturing lines
TASKS_MOCK_DATA = [
    {
        "id": "t1",
        "title": "Line 3 Eco-Kraft Boxes",
        "description": "Inspect and seal 200 units of eco-kraft boxes on Line 3, ensuring no tears or misaligned flaps before palletising.",
        "status": "In Progress"
    },
    {
        "id": "t2",
        "title": "Line 1 Burger Boxes",
        "description": "Run 5,000 biodegradable PLA-coated burger boxes on Line 1, verifying temperature seal at 165C.",
        "status": "In Progress"
    },
    {
        "id": "t3",
        "title": "Line 5 Adhesive Calibration",
        "description": "Calibrate adhesive spray nozzles for plant-based wax coating on Line 5, checking flow rates match 25ml/min.",
        "status": "In Progress"
    },
    {
        "id": "t4",
        "title": "Line 2 PLA Lids",
        "description": "Extrude 10,000 PLA compostable drink lids on Line 2, checking for clarity and rim consistency.",
        "status": "In Progress"
    }
]

@router.get("/tasks")
async def get_tasks() -> list[dict]:
    """
    Returns the list of active tasks for worker assignments.
    """
    return TASKS_MOCK_DATA
