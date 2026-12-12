from abc import ABC, abstractmethod
from typing import Any


class TranscriptionProvider(ABC):

    @abstractmethod
    async def transcribe(self, audio_data: bytes) -> dict[str, Any]:
        """
        Transcribe audio and return a standardized result.
        """
        pass