def predict_student_risk(interactions: int, last_score: int, days_overdue: int) -> int:
    """
    Simple rule-based fallback "model" so the frontend can work before a real ML model exists.

    Logic:
    - Low interactions + Low Score = Disengaged (High Risk)
    - High interactions + Low Score = Confused (Medium Risk)
    """
    risk_score = 0

    # Simple Heuristic Model
    if interactions < 10:
        risk_score += 40
    if last_score < 50:
        risk_score += 30
    if days_overdue > 0:
        risk_score += 20

    # Cap at 100%
    return min(risk_score, 100)


