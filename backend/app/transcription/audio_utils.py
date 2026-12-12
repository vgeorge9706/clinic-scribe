
import subprocess
import tempfile
from pathlib import Path


def convert_to_wav(audio_data: bytes) -> Path:
    """
    Convert uploaded audio bytes into a temporary WAV file.
    Sortformer can then process the WAV file.
    """

    with tempfile.NamedTemporaryFile(
        suffix=".input",
        delete=False
    ) as input_file:
        input_file.write(audio_data)
        input_path = Path(input_file.name)

    output_path = input_path.with_suffix(".wav")

    try:
        subprocess.run(
            [
                r"C:\ffmpeg\bin\ffmpeg.exe",
                "-y",
                "-i", str(input_path),
                "-ac", "1",
                "-ar", "16000",
                "-c:a", "pcm_s16le",
                str(output_path),
            ],
            check=True,
            capture_output=True,
            text=True,
        )

        return output_path

    except Exception:
        output_path.unlink(missing_ok=True)
        raise

    finally:
        input_path.unlink(missing_ok=True)
