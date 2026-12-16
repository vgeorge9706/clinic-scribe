
def quality_control(state: dict) -> dict:
    """
    Perform final technical quality checks on extracted
    medical facts.

    This function never approves facts automatically.
    """

    facts = state.get("classified_facts", [])
    flagged_facts = state.get("flagged_facts", [])
    contradictions = state.get("contradictions", [])

    quality_issues = []

    for fact in facts:

        medical_fact = fact.get("medical_fact", "Unknown fact")
        quote = fact.get("supporting_quote", "")
        category = fact.get("category", "")

        if not quote or not quote.strip():
            quality_issues.append({
                "medical_fact": medical_fact,
                "issue": "missing_supporting_quote"
            })

        if not category:
            quality_issues.append({
                "medical_fact": medical_fact,
                "issue": "missing_category"
            })

    for fact in flagged_facts:
        quality_issues.append({
            "medical_fact": fact.get("medical_fact", "Unknown fact"),
            "issue": "evidence_requires_review"
        })

    for contradiction in contradictions:
        quality_issues.append({
            "medical_fact": contradiction.get("topic", "Unknown topic"),
            "issue": "potential_contradiction"
        })

    return {
        "quality_issues": quality_issues,
        "requires_doctor_review": True
    }
