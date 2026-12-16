
import json
import requests


OLLAMA_URL = "http://127.0.0.1:11434/api/generate"
OLLAMA_MODEL = "llama3.1:8b"


def detect_contradictions(facts: list[dict]) -> list[dict]:
    """
    Identify potentially conflicting medical facts.

    Never resolve contradictions automatically.
    Preserve both original statements.
    """

    if len(facts) < 2:
        return []

    prompt = f"""
You are a medical documentation consistency checker.

Identify potentially contradictory statements in the
following extracted medical facts.

Rules:
1. Only report genuine potential contradictions.
2. Do not invent statements or supporting quotations.
3. Preserve both original statements.
4. Do not decide which statement is correct.
5. Similar or complementary facts are not contradictions.
6. If there are no contradictions, return an empty list.

Return valid JSON in this structure:

{{
    "contradictions": [
        {{
            "topic": "Penicillin allergy",
            "statement_1": "I am allergic to penicillin.",
            "quote_1": "I am allergic to penicillin.",
            "statement_2": "I have never had an allergy to penicillin.",
            "quote_2": "I have never had an allergy to penicillin.",
            "reason": "The statements conflict regarding penicillin allergy."
        }}
    ]
}}

FACTS:
{json.dumps(facts, ensure_ascii=False)}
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
        extracted = json.loads(result["response"])

        contradictions = extracted.get("contradictions", [])

        if not isinstance(contradictions, list):
            raise RuntimeError(
                "Invalid contradictions response."
            )

        return [
            item for item in contradictions
            if isinstance(item, dict)
        ]

    except requests.RequestException as error:
        raise RuntimeError(
            f"Could not connect to local Ollama: {error}"
        )

    except (json.JSONDecodeError, KeyError) as error:
        raise RuntimeError(
            f"Ollama returned invalid contradiction data: {error}"
        )
