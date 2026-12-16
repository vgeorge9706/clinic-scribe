
def classify_medical_facts(state: dict) -> dict:
    """
    Organise extracted medical facts into medical-history
    categories without changing their original meaning.
    """

    allowed_categories = {
        "presenting_complaint",
        "symptom",
        "past_medical_history",
        "surgical_history",
        "medication",
        "allergy",
        "family_history",
        "social_history",
        "other"
    }

    classified_facts = []

    for fact in state.get("facts", []):

        classified_fact = fact.copy()

        category = classified_fact.get("category", "other")

        if category not in allowed_categories:
            classified_fact["category"] = "other"

        classified_facts.append(classified_fact)

    return {
        "classified_facts": classified_facts
    }

