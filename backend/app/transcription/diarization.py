
import json
import subprocess
from pathlib import Path


def diarize_audio(audio_path: Path) -> dict:
    """
    Run local Sortformer diarization through NeMo-Speech.cpp.
    Returns speaker segments with timestamps.


    What this module does
1. Receives the WAV file created by FFmpeg.
2. Runs Sortformer locally using your CPU.
3. Requests JSON output.
4. Reads the speaker segments into Python.
5. Deletes the temporary JSON file.
    """

    output_path = audio_path.with_name(
        f"{audio_path.stem}_diarization.json"
    )

    try:
        subprocess.run(
            [
               r"C:\Users\elsag\AppData\Local\Programs\NeMoSpeech\bin\nemo-speech.exe",
                "diarize",
                str(audio_path),
                "--model", "sortformer",
                "--device", "cpu",
                "--preset", "streaming",
                "--format", "json",
                "-o", str(output_path),
            ],
            check=True,
            capture_output=True,
            text=True,
            timeout=600,
        )

        with output_path.open("r", encoding="utf-8") as file:
            return json.load(file)

    except subprocess.TimeoutExpired:
        raise RuntimeError("Speaker diarization timed out.")

    except subprocess.CalledProcessError as error:
        raise RuntimeError(
            f"Sortformer failed: {error.stderr}"
        )

    except json.JSONDecodeError:
        raise RuntimeError("Sortformer returned invalid JSON.")

    finally:
        output_path.unlink(missing_ok=True)
