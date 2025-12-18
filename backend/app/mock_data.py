import random
from datetime import datetime, timedelta


def generate_mock_student_status():
    """
    Returns a simple mock payload representing a student's engagement and risk.
    Frontend can use this immediately without any DB.
    """
    interactions = random.randint(0, 30)
    last_score = random.randint(0, 100)
    days_overdue = random.choice([0, 0, 1, 2, 3])  # skewed towards 0

    return {
        "student_id": "demo-student-123",
        "interactions": interactions,
        "last_score": last_score,
        "days_overdue": days_overdue,
        "last_active": (datetime.utcnow() - timedelta(days=days_overdue)).isoformat() + "Z",
    }


