
from app.transcription.audio_utils import convert_to_wav
from app.transcription.diarization import diarize_audio
from app.transcription.whisper import WhisperProvider


whisper_provider = WhisperProvider()


def find_speaker(start: float, end: float, diarization_segments: list):
    """
    Find the speaker with the greatest time overlap
    with a transcription segment.
    """

    best_speaker = None
    best_overlap = 0.0

    for item in diarization_segments:
        overlap_start = max(start, item["start"])
        overlap_end = min(end, item["end"])
        overlap = max(0.0, overlap_end - overlap_start)

        if overlap > best_overlap:
            best_overlap = overlap
            best_speaker = item["speaker"]

    return best_speaker


async def process_audio(audio_data: bytes) -> dict:
    """
    Convert audio, transcribe with Whisper,
    diarize with Sortformer, and combine the results.
    """

    wav_path = convert_to_wav(audio_data)

    try:
        transcription = await whisper_provider.transcribe(audio_data)

        diarization = diarize_audio(wav_path)

        diarization_segments = diarization["segments"]

        # Attach a speaker ID to every transcription segment.
        combined_segments = []

        for segment in transcription["segments"]:
            speaker_id = find_speaker(
                segment["start"],
                segment["end"],
                diarization_segments,
            )

            combined_segments.append({
                "start": segment["start"],
                "end": segment["end"],
                "text": segment["text"],
                "speaker_id": speaker_id,
                "words": segment.get("words", []),
            })

        # Build a summary for each detected speaker.
        speakers = []

        speaker_ids = sorted({
            item["speaker"]
            for item in diarization_segments
        })

        for speaker_id in speaker_ids:
            speaker_segments = [
                item for item in diarization_segments
                if item["speaker"] == speaker_id
            ]

            speaking_time = sum(
                item["end"] - item["start"]
                for item in speaker_segments
            )

            first_segment = next(
                (
                    item for item in combined_segments
                    if item["speaker_id"] == speaker_id
                ),
                None,
            )

            speakers.append({
                "speaker_id": speaker_id,
                "label": f"Voice {speaker_id}",
                "speaking_seconds": round(speaking_time, 1),
                "first_said": (
                    first_segment["text"]
                    if first_segment
                    else ""
                ),
            })

        return {
            "provider": "local-whisper-sortformer",
            "language": transcription["language"],
            "transcript": " ".join(
                item["text"] for item in combined_segments
            ),
            "speakers": speakers,
            "segments": combined_segments,
        }

    finally:
        wav_path.unlink(missing_ok=True)
