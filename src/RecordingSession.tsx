
import { useEffect, useRef, useState } from 'react';
import { locateQuote, type LineMatch } from './QuoteMatch';

type RecordingStatus = 'ready' | 'recording' | 'paused' | 'ended';

type Speaker = {
  speaker_id: number;
  label: string;
  speaking_seconds: number;
  first_said: string;
};

type TranscriptSegment = {
  start: number;
  end: number;
  text: string;
  speaker_id: number | null;
  words: {
    word: string;
    start: number;
    end: number;
  }[];
};

type TranscriptionResult = {
  provider: string;
  language: string;
  transcript: string;
  speakers: Speaker[];
  segments: TranscriptSegment[];
};

type MedicalFact = {
  id: string;
  medical_fact: string;
  category: string;
  duration?: string;
  supporting_quote: string;
  transcript_line: number;
  line_match: LineMatch;
  status: 'yes' | 'no' | 'previously' | 'uncertain';
};

export type ReviewData = {
  facts: MedicalFact[];
  transcript: {
    line: number;
    speaker: string;
    text: string;
  }[];
};

const API_URL = 'http://127.0.0.1:8000/audio/transcribe';

// LLM output is untrusted: anything that is not a string becomes ''.
function asText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

const participantRoles = [
  'Doctor',
  'Patient',
  'Daughter',
  'Son',
  'Nurse',
  'Relative',
  'Other',
];

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`;
}

function RecordingSession({
  onBack,
  onReviewData,
}: {
  onBack?: () => void;
  onReviewData: (data: ReviewData) => void;
}) {
  const [status, setStatus] = useState<RecordingStatus>('ready');
  const [error, setError] = useState('');
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const [approved, setApproved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [extractingFacts, setExtractingFacts] = useState(false);
  const [result, setResult] = useState<TranscriptionResult | null>(null);
  const [speakerRoles, setSpeakerRoles] = useState<Record<number, string>>({});
  const [processingSeconds, setProcessingSeconds] = useState<number | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  async function startRecording() {
    try {
      setError('');

      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Microphone access is not available.');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const audio = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });

        const url = URL.createObjectURL(audio);

        setRecordedBlob(audio);
        setAudioUrl(url);
        setStatus('ended');

        stream.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      };

      mediaRecorderRef.current = recorder;
      recorder.start();

      setStatus('recording');
    } catch (err) {
      console.error(err);
      setError(
        'Could not access the microphone. Please check microphone permissions.'
      );
    }
  }

  function pauseRecording() {
    const recorder = mediaRecorderRef.current;

    if (recorder?.state === 'recording') {
      recorder.pause();
      setStatus('paused');
    }
  }

  function resumeRecording() {
    const recorder = mediaRecorderRef.current;

    if (recorder?.state === 'paused') {
      recorder.resume();
      setStatus('recording');
    }
  }

  function endRecording() {
    const recorder = mediaRecorderRef.current;

    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
  }

  async function transcribeRecording() {
    if (!recordedBlob || !approved) {
      return;
    }

    try {
      setError('');
      setLoading(true);

      const formData = new FormData();

      const extension = recordedBlob.type.includes('mp4')
        ? 'm4a'
        : 'webm';

      const audioFile = new File(
        [recordedBlob],
        `consultation.${extension}`,
        { type: recordedBlob.type || 'audio/webm' }
      );

      formData.append('file', audioFile);

      const startTime = performance.now();

      const response = await fetch(API_URL, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(
          errorData?.detail || 'Local transcription failed.'
        );
      }

      const data: TranscriptionResult = await response.json();

      setProcessingSeconds(
        (performance.now() - startTime) / 1000
      );

      setResult(data);

      const initialRoles: Record<number, string> = {};

      data.speakers.forEach((speaker) => {
        initialRoles[speaker.speaker_id] = 'Unassigned';
      });

      setSpeakerRoles(initialRoles);
    } catch (err) {
      console.error(err);

      setError(
        err instanceof Error
          ? err.message
          : 'Could not connect to the local transcription backend.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function generateReview() {
  if (!result) return;

  setExtractingFacts(true);
  setError('');

  try {
    const response = await fetch(
      'http://127.0.0.1:8000/medical-history/extract',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          transcript: result.transcript,
        }),
      }
    );

    if (!response.ok) {
      throw new Error('Medical history extraction failed.');
    }

    const data = await response.json();

    const transcriptLines = result.segments.map((segment, index) => ({
  line: index + 1,
  speaker:
    segment.speaker_id !== null
      ? speakerRoles[segment.speaker_id] || `Voice ${segment.speaker_id}`
      : 'Unknown',
  text: segment.text,
}));

if (!Array.isArray(data.facts)) {
  throw new Error('Medical history extraction returned an unexpected response.');
}

const reviewFacts: MedicalFact[] = data.facts
  .filter(
    (fact: unknown) =>
      typeof fact === 'object' && fact !== null && !Array.isArray(fact)
  )
  .map((fact: Record<string, unknown>, index: number) => {
    const quote = asText(fact.supporting_quote);
    const duration = asText(fact.duration);

    const located = locateQuote(quote, transcriptLines);

    return {
      id: String(index + 1),
      medical_fact: asText(fact.medical_fact) || '(no description given)',
      category: asText(fact.category) || 'other',
      ...(duration ? { duration } : {}),
      supporting_quote: quote,
      transcript_line: located.line,
      line_match: located.match,
      status: 'uncertain' as const,
    };
  });

onReviewData({
  facts: reviewFacts,
  transcript: transcriptLines,
});
  } catch (err) {
    console.error(err);
    setError(
      err instanceof Error
        ? err.message
        : 'Could not extract medical history.'
    );
  } finally {
    setExtractingFacts(false);
  }
}

  function deleteRecording() {
    const confirmed = window.confirm(
      'Are you sure you want to delete this recording? This action cannot be undone.'
    );

    if (!confirmed) return;

    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }

    setAudioUrl(null);
    setRecordedBlob(null);
    setResult(null);
    setSpeakerRoles({});
    setApproved(false);
    setProcessingSeconds(null);
    chunksRef.current = [];
    mediaRecorderRef.current = null;
    setError('');
    setStatus('ready');
  }

  useEffect(() => {
    return () => {
      const recorder = mediaRecorderRef.current;

      if (recorder && recorder.state !== 'inactive') {
        recorder.stop();
      }

      streamRef.current?.getTracks().forEach(track => track.stop());

      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  const audioDuration = result?.segments.length
    ? Math.max(...result.segments.map(segment => segment.end))
    : 0;

  return (
    <div className="p-10 text-slate-100">

      <div className="max-w-5xl mx-auto">

        <div className="mb-7">

          {onBack && (
            <button
              onClick={onBack}
              className="text-sm text-slate-400 hover:text-white mb-5"
            >
              ← Back
            </button>
          )}

          <h1 className="text-2xl font-semibold mb-2">
            Session
          </h1>

          <p className="text-sm text-slate-400">
            Record the consultation locally. Audio never leaves this machine.
          </p>

        </div>

        {/* Recording controls */}

        {!result && (
          <div className="max-w-3xl bg-[#171e29] border border-slate-700/70 rounded-xl p-8 mb-6">

            <div className="text-center py-6">

              <div className="text-5xl mb-5">
                {status === 'recording' ? '🔴' : '🎙️'}
              </div>

              <h2 className="text-xl font-semibold mb-2">
                {status === 'ready' && 'Ready to record'}
                {status === 'recording' && 'Recording in progress'}
                {status === 'paused' && 'Recording paused'}
                {status === 'ended' && 'Recording ended'}
              </h2>

              <p className="text-sm text-slate-400">
                {status === 'ready' && 'Press Start when you are ready.'}
                {status === 'recording' && 'The microphone is currently active.'}
                {status === 'paused' && 'Recording is temporarily paused.'}
                {status === 'ended' && 'Review your audio before transcription.'}
              </p>

            </div>

            <div className="flex justify-center gap-3 flex-wrap">

              {status === 'ready' && (
                <button
                  onClick={startRecording}
                  className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 font-semibold"
                >
                  Start Recording
                </button>
              )}

              {status === 'recording' && (
                <>
                  <button
                    onClick={pauseRecording}
                    className="px-6 py-3 rounded-lg bg-amber-600 hover:bg-amber-500 font-semibold"
                  >
                    Pause
                  </button>

                  <button
                    onClick={endRecording}
                    className="px-6 py-3 rounded-lg bg-red-600 hover:bg-red-500 font-semibold"
                  >
                    End Recording
                  </button>
                </>
              )}

              {status === 'paused' && (
                <>
                  <button
                    onClick={resumeRecording}
                    className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 font-semibold"
                  >
                    Resume
                  </button>

                  <button
                    onClick={endRecording}
                    className="px-6 py-3 rounded-lg bg-red-600 hover:bg-red-500 font-semibold"
                  >
                    End Recording
                  </button>
                </>
              )}

            </div>

            {status === 'ended' && recordedBlob && (
              <div className="mt-7">

                <p className="text-sm text-emerald-400 mb-4 text-center">
                  Audio captured: {(recordedBlob.size / 1024).toFixed(1)} KB
                </p>

                {audioUrl && (
                  <div className="bg-[#202a38] rounded-lg p-4 mb-5">

                    <p className="text-sm font-semibold mb-3">
                      Listen to your recording
                    </p>

                    <audio
                      controls
                      src={audioUrl}
                      className="w-full"
                    />

                  </div>
                )}

                <label className="flex items-start gap-3 text-sm text-slate-300 mb-5 cursor-pointer">

                  <input
                    type="checkbox"
                    checked={approved}
                    onChange={(event) => setApproved(event.target.checked)}
                    className="mt-1 accent-blue-500"
                  />

                  <span>
                    I have reviewed this recording and approve its
                    transcription using the local ClinicScribe backend.
                  </span>

                </label>

                <button
                  onClick={transcribeRecording}
                  disabled={!approved || loading}
                  className="w-full px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-400 font-semibold"
                >
                  {loading ? 'Transcribing locally...' : 'Approve & Transcribe'}
                </button>

                <button
                  onClick={deleteRecording}
                  className="w-full mt-3 px-6 py-3 rounded-lg bg-red-700 hover:bg-red-600 font-semibold"
                >
                  Delete Recording
                </button>

              </div>
            )}

          </div>
        )}

        {/* Processing information */}

        {result && (
          <>
            <div className="text-xs text-slate-400 mb-5">
              {formatTime(audioDuration)} of audio, transcribed in{' '}
              {processingSeconds?.toFixed(1)} s with faster-whisper +
              Sortformer.
            </div>

            {/* Speaker identification */}

            <div className="bg-[#171717] border border-slate-800 rounded-xl p-4 mb-5">

              <h2 className="font-semibold mb-1">
                Who is speaking
              </h2>

              <p className="text-sm text-slate-400 mb-4">
                Every voice is matched to a person present.
              </p>

              <div className="space-y-4">

                {result.speakers.map((speaker) => (
                  <div
                    key={speaker.speaker_id}
                    className="flex items-center justify-between gap-5"
                  >

                    <div className="min-w-0">

                      <p className="text-sm font-medium">
                        {speaker.label} · {formatTime(speaker.speaking_seconds)} spoken
                      </p>

                      <p className="text-xs text-slate-400 mt-1 truncate">
                        First said: "{speaker.first_said}"
                      </p>

                    </div>

                    <select
                      value={speakerRoles[speaker.speaker_id] || 'Unassigned'}
                      onChange={(event) => {
                        setSpeakerRoles(previous => ({
                          ...previous,
                          [speaker.speaker_id]: event.target.value,
                        }));
                      }}
                      className="w-40 shrink-0 bg-[#242424] border border-slate-700 rounded-lg px-3 py-2 text-sm"
                    >

                      <option value="Unassigned">Unassigned</option>

                      {participantRoles.map(role => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}

                    </select>

                  </div>
                ))}

              </div>
            </div>

            {/* Transcript */}

            <div className="bg-[#171717] border border-slate-800 rounded-xl p-4">

              <h2 className="font-semibold mb-1">
                Transcript
              </h2>

              <p className="text-sm text-slate-400 mb-5">
                Review the recognized words and speaker assignments.
              </p>

              <div className="space-y-4">

                {result.segments.map((segment, index) => {

                  const role = segment.speaker_id !== null
                    ? speakerRoles[segment.speaker_id] || 'Unassigned'
                    : 'Unknown';

                  return (
                    <div
                      key={`${segment.start}-${index}`}
                      className="grid grid-cols-[48px_100px_minmax(0,1fr)] gap-3 text-sm items-start"
                    >

                      <span className="text-slate-400 tabular-nums">
                        {formatTime(segment.start)}
                      </span>

                      <span className="font-medium">
                        {role}
                      </span>

                      <span className="leading-6">
                        {segment.text}
                      </span>

                    </div>
                  );
                })}

              </div>

            </div>
                        <div className="mt-5 flex justify-end">
              <button
                onClick={generateReview}
                disabled={extractingFacts}
                className="px-5 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium"
              >
                {extractingFacts
                  ? 'Generating medical history...'
                  : 'Generate Medical History & Review'}
              </button>
            </div>

            <div className="mt-5 flex justify-between items-center">

              <button
                onClick={deleteRecording}
                className="px-4 py-2 rounded-lg bg-red-700 hover:bg-red-600 text-sm font-semibold"
              >
                Delete Recording
              </button>

              <span className="text-xs text-emerald-400">
                Local processing complete
              </span>

            </div>

          </>
        )}

        {error && (
          <p className="text-red-400 text-sm mt-5">
            {error}
          </p>
        )}

      </div>
    </div>
  );
}

export default RecordingSession;
 