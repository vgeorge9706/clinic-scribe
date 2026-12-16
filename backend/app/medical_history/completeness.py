
def check_completeness(state: dict) -> dict:
    """
    Check which medical-history sections contain
    extracted information and which were not discussed.

    This does not infer missing medical information.
    """

    expected_sections = [
        "presenting_complaint",
        "symptom",
        "past_medical_history",
        "surgical_history",
        "medication",
        "allergy",
        "family_history",
        "social_history",
    ]

    facts = state.get("classified_facts", [])

    completeness = []

    for section in expected_sections:

        section_facts = [
            fact for fact in facts
            if fact.get("category") == section
        ]

        completeness.append({
            "section": section,
            "status": (
                "documented"
                if section_facts
                else "no_fact_extracted"
            ),
            "fact_count": len(section_facts),
        })

    return {
      "completeness_checks": completeness
    }
