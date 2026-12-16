
from typing import TypedDict


class MedicalHistoryState(TypedDict):
    # Original transcript from the consultation
    transcript: str

    # Facts returned by the extraction model
    facts: list[dict]

    # Facts whose supporting quotations were found
    verified_facts: list[dict]

    # Facts that need additional review
    flagged_facts: list[dict]

    # Reasons why facts were flagged
    verification_errors: list[str]

    # Facts involved in potential contradictions
    contradictions: list[dict]

    # Whether contradiction checking has completed
    contradiction_check_completed: bool

    classified_facts: list[dict]

    # Results of the medical-history completeness check
    completeness_checks: list[dict]

    # Final technical quality-control findings
    quality_issues: list[dict]

    # Doctor review is always required
    requires_doctor_review: bool


    # Original diarized transcript segments
    transcript_segments: list[dict]

    # Evidence information linked to extracted medical facts
    evidence_links: list[dict]