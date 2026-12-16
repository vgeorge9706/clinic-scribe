
def verify_evidence(state: dict) -> dict:
    """
    Verify that each extracted medical fact has
    a supporting quotation in the original transcript.


    If that quotation exists in the transcript, the fact goes into verified_facts.

    If Ollama invents or changes the quotation, the fact goes into flagged_facts.
    """

    transcript = state["transcript"]
    facts = state.get("facts", [])

    verified_facts = []
    flagged_facts = []
    verification_errors = []

    # Normalize whitespace for comparison.
    normalized_transcript = " ".join(transcript.split())

    for fact in facts:

        quote = fact.get("supporting_quote", "")

        if not isinstance(quote, str) or not quote.strip():
            flagged_facts.append(fact)
            verification_errors.append(
                f"Missing supporting quotation: {fact.get('medical_fact', 'Unknown fact')}"
            )
            continue

        normalized_quote = " ".join(quote.split())

        if normalized_quote in normalized_transcript:
            verified_facts.append(fact)

        else:
            flagged_fact = fact.copy()
            flagged_fact["verification_status"] = "unverified"

            flagged_facts.append(flagged_fact)

            verification_errors.append(
                f"Supporting quotation not found: {quote}"
            )

    return {
        "verified_facts": verified_facts,
        "flagged_facts": flagged_facts,
        "verification_errors": verification_errors,
    }
