
from langgraph.graph import StateGraph, START, END
from app.medical_history.completeness import check_completeness
from app.llm import extract_medical_facts
from app.medical_history.state import MedicalHistoryState
from app.medical_history.evidence import verify_evidence
from app.medical_history.contradictions import detect_contradictions
from app.medical_history.classification import classify_medical_facts
from app.medical_history.quality_control import quality_control


# NODE 1: Extract medical facts using your existing Ollama function
def extract_facts(state: MedicalHistoryState) -> dict:

    transcript = state["transcript"]

    facts = extract_medical_facts(transcript)

    return {
        "facts": facts
    }


# NODE 2: Verify supporting quotations
def check_evidence(state: MedicalHistoryState) -> dict:

    return verify_evidence(state)



# NODE 3: Detect potentially conflicting medical facts
def check_contradictions(state: MedicalHistoryState) -> dict:

    contradictions = detect_contradictions(
        state["facts"]
    )

    return {
        "contradictions": contradictions,
        "contradiction_check_completed": True
    }
# NODE 4: Classify medical history facts
def classify_facts(state: MedicalHistoryState) -> dict:

    return classify_medical_facts(state)

def check_medical_history_completeness(
    state: MedicalHistoryState
) -> dict:
    return check_completeness(state)


def run_quality_control(state: MedicalHistoryState) -> dict:
    return quality_control(state)

# BUILD THE LANGGRAPH WORKFLOW
builder = StateGraph(MedicalHistoryState)

builder.add_node("extract_facts", extract_facts)
builder.add_node("verify_evidence", check_evidence)
builder.add_node("detect_contradictions", check_contradictions)
builder.add_node("classify_facts", classify_facts)
builder.add_node(
    "check_completeness",
    check_medical_history_completeness
)
builder.add_node("quality_control", run_quality_control)

builder.add_edge(START, "extract_facts")
builder.add_edge("extract_facts", "verify_evidence")
builder.add_edge("verify_evidence", "detect_contradictions")
builder.add_edge("detect_contradictions", "classify_facts")
builder.add_edge("classify_facts", "check_completeness")
builder.add_edge("check_completeness", "quality_control")
builder.add_edge("quality_control", END)

# Compile the graph
medical_history_graph = builder.compile()


# FUNCTION TO RUN THE WORKFLOW
def run_medical_history_workflow(transcript: str) -> dict:

    initial_state = {
        "transcript": transcript,
        "facts": [],
        "verified_facts": [],
        "flagged_facts": [],
        "verification_errors": [],
        "contradictions": [],
        "classified_facts": [],
        "contradiction_check_completed": False,
        "completeness_checks": [],
        "quality_issues": [],
        "requires_doctor_review": True,
    }

    result = medical_history_graph.invoke(initial_state)

    return {
        "facts": result["facts"],
        "verified_facts": result["verified_facts"],
        "flagged_facts": result["flagged_facts"],
        "verification_errors": result["verification_errors"],
         "contradictions": result["contradictions"],
        "contradiction_check_completed": result["contradiction_check_completed"],
        "classified_facts": result["classified_facts"],
        "completeness_checks": result["completeness_checks"],
        "quality_issues": result["quality_issues"],
        "requires_doctor_review": result["requires_doctor_review"],
    }
