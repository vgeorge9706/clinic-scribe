
import asyncio
import io
from typing import Any

from faster_whisper import WhisperModel

from .base import TranscriptionProvider


class WhisperProvider(TranscriptionProvider):

    def __init__(self):
        self.model = WhisperModel(
            "small",
            device="cpu",
            compute_type="int8",
        )

    async def transcribe(self, audio_data: bytes) -> dict[str, Any]:
        return await asyncio.to_thread(
            self._transcribe_sync,
            audio_data,
        )

    def _transcribe_sync(self, audio_data: bytes) -> dict[str, Any]:
        audio_file = io.BytesIO(audio_data)

        segments, info = self.model.transcribe(
            audio_file,
            language="en",
            beam_size=5,
            vad_filter=True,
            word_timestamps=True,
        )

        transcript_segments = []

        for segment in segments:
            words = []

            if segment.words:
                for word in segment.words:
                    words.append({
                        "word": word.word,
                        "start": word.start,
                        "end": word.end,
                    })

            transcript_segments.append({
                "text": segment.text.strip(),
                "start": segment.start,
                "end": segment.end,
                "speaker_id": None,
                "words": words,
            })

        return {
            "provider": "whisper",
            "language": info.language,
            "language_probability": info.language_probability,
            "transcript": " ".join(
                segment["text"] for segment in transcript_segments
            ),
            "segments": transcript_segments,
        }
