
import json
import requests


OLLAMA_URL = "http://127.0.0.1:11434/api/generate"
OLLAMA_MODEL = "llama3.1:8b"


def extract_medical_facts(transcript: str) -> list:
    """
    Extract medical facts from a transcript using local Ollama.
    Each fact must have supporting words from the transcript.
    """

    prompt = f"""
You are a medical history extraction assistant.

Extract only medical facts explicitly stated in the transcript.

Rules:
1. Do not invent or assume medical information.
2. Extract one fact at a time.
3. Preserve the patient's original meaning.
4. Every fact must have an exact supporting quotation.
5. If no medical facts are present, return an empty list.
6. Do not provide diagnoses or treatment recommendations.

Return valid JSON using this structure:

{{
    "facts": [
        {{
            "medical_fact": "headache",
            "category": "symptom",
            "duration": "three days",
            "supporting_quote": "I have had a headache for three days."
        }}
    ]
}}

TRANSCRIPT:
{transcript}
"""

    try:
        response = requests.post(
            OLLAMA_URL,
            json={
                "model": OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False,
                "format": "json",
                "options": {
                    "temperature": 0
                }
            },
            timeout=180
        )

        response.raise_for_status()

        result = response.json()
        extracted_data = json.loads(result["response"])

        if not isinstance(extracted_data, dict):
            raise RuntimeError("Ollama returned JSON that is not an object.")

        facts = extracted_data.get("facts", [])

        if not isinstance(facts, list):
            raise RuntimeError("Ollama returned 'facts' that is not a list.")

        return [fact for fact in facts if isinstance(fact, dict)]

    except requests.RequestException as error:
        raise RuntimeError(
            f"Could not connect to local Ollama: {error}"
        )

    except (json.JSONDecodeError, KeyError) as error:
        raise RuntimeError(
            f"Ollama returned an invalid response: {error}"
        )
 