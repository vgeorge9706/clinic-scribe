
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from app.medical_history.graph import run_medical_history_workflow

from app.transcription.pipeline import process_audio

app = FastAPI(
    title="ClinicScribe Backend",
    description="Local backend for clinical transcription and diarization",
    version="0.2.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class MedicalHistoryRequest(BaseModel):
    transcript: str


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "application": "ClinicScribe",
        "mode": "local",
    }


@app.post("/audio/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):

    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="No filename provided.",
        )

    allowed_formats = (
        ".wav", ".mp3", ".m4a", ".webm", ".ogg", ".flac"
    )

    if not file.filename.lower().endswith(allowed_formats):
        raise HTTPException(
            status_code=400,
            detail="Unsupported audio format.",
        )

    audio_data = await file.read()

    if not audio_data:
        raise HTTPException(
            status_code=400,
            detail="The uploaded audio file is empty.",
        )

    try:
        result = await process_audio(audio_data)
        return result

    except Exception as error:
        print(f"Audio processing error: {error}")

        raise HTTPException(
            status_code=500,
            detail="Local audio processing failed.",
        )

    finally:
        await file.close()


@app.post("/medical-history/extract")
def extract_medical_history(request: MedicalHistoryRequest):

    if not request.transcript.strip():
        raise HTTPException(
            status_code=400,
            detail="Transcript cannot be empty.",
        )

    try:
        result = run_medical_history_workflow(
            request.transcript
        )

        return {
            "status": "success",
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

    except Exception as error:
        print(f"Medical history workflow error: {error}")

        raise HTTPException(
            status_code=502,
            detail="Medical history workflow failed.",
        )