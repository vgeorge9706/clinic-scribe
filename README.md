# ClinicScribe
 
A **local-first clinical scribe** for doctor–patient consultations. It records the conversation, turns it into a speaker-labelled transcript, uses a local AI model to pull out medical-history facts (each with a supporting quote), and lets the doctor check every fact against what was actually said before anything is approved.

**Privacy by design:** audio, transcripts and AI processing all stay on your computer. No cloud service is used.
 
---
 
## Table of contents
 
1. [What it does](#what-it-does)
2. [Architecture](#architecture)
4. [What you need to install](#what-you-need-to-install)
5. [Installation](#installation)
6. [Running the app](#running-the-app)
7. [Using the app](#using-the-app)
8. [Configuration](#configuration)

 
---
 
## What it does
 
1. **Consent first.** Everyone in the room (doctor, patient, relatives, nurse) must agree before recording is unlocked. A bilingual (German / English) statement is shown to read aloud.
2. **Record** the consultation in the app (start, pause, resume, end) and listen back before anything is processed.
3. **Transcribe locally** with Whisper, and detect **who spoke when** with Sortformer speaker diarization.
4. **Assign roles** to each detected voice (Doctor, Patient, Daughter, Nurse...).
5. **Extract medical facts** (symptoms, history, medication, allergies, social history) with a local LLM. Every fact comes with a verbatim quote from the transcript.
6. **Doctor review:** facts are shown next to the transcript, with the matching line number. Facts whose quote cannot be located are clearly marked.
7. **Approve** the record. (Standard exports are planned, see the [Roadmap](#roadmap).)
 
---

 
## Architecture
 
 
### Where it is going (target architecture)
 
Every step is designed to be **checkable**: AI steps are paired with plain-code checks, and a human makes the final decision.
 
```
 Consent   →  Live pass  →  Speech to  →  Agents (LangGraph, qwen3:8b via Ollama)  →  Doctor   →  Standard
 gate         (20 s         text           ┌─ Extract (LLM): facts + quote + line      review      exports
 (rules)      windows,      (Whisper       ├─ Evidence check (code): quote on line?    (edit,      (FHIR R4,
              8-topic       large-v3 +     ├─ Contradictions (code): flag, never       remove,     PDF/A-2b)
              checklist)    Sortformer)    │   resolve                                 restore,
                                           └─ Verifier (LLM): claim vs cited lines     approve)
                                              rejected facts go back to Extract once,
                                              with the reason
```
 
### Tech stack
 
| Layer | Technology |
|---|---|
| Desktop shell | Electron |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS |
| Backend | Python, FastAPI, Uvicorn |
| Speech to text | faster-whisper (Whisper) |
| Speaker diarization | NVIDIA Sortformer through the `nemo-speech` command-line tool |
| Audio conversion | FFmpeg |
| Fact extraction | Ollama (local LLM, currently `llama3.1:8b`) |
 
### Project structure
 
```
clinic-scribe/
├── electron/
│   ├── main.cjs                  # Electron window (loads the Vite dev server)
│   └── preload.cjs
├── src/                          # React frontend
│   ├── App.tsx                   # Screen switching + sidebar
│   ├── Consultation.tsx          # Consent screen
│   ├── RecordingSession.tsx      # Recording, transcription, roles, fact extraction
│   ├── Review.tsx                # Doctor review screen
│   └── quoteMatch.ts             # Finds which transcript line a quote came from
├── backend/
│   ├── requirements.txt
│   └── app/
│       ├── main.py               # FastAPI routes
│       ├── llm.py                # Ollama fact extraction
│       └── transcription/
│           ├── pipeline.py       # Combines transcript + speakers
│           ├── whisper.py        # faster-whisper provider
│           ├── diarization.py    # Sortformer through nemo-speech
│           ├── audio_utils.py    # FFmpeg conversion to WAV
│           └── base.py           # Provider interface
└── package.json
```
 
---
 
## What you need to install
 
These instructions are for **Windows** (the setup this project was built on).
 
| Software | Why it is needed | Where to get it |
|---|---|---|
| **Git** | Download the code | git-scm.com |
| **Node.js** (current LTS) | Runs the frontend and Electron | nodejs.org |
| **Python 3.13** (3.10+ should work) | Runs the backend | python.org |
| **FFmpeg** | Converts recordings to WAV | ffmpeg.org (a Windows build) |
| **Ollama** | Runs the AI model locally | ollama.com |
| **`nemo-speech`** (NeMo-Speech.cpp) | Sortformer speaker diarization | *Add the download link you used here* |
 
Python packages (installed in the steps below): `fastapi`, `uvicorn[standard]`, `python-multipart`, `faster-whisper`, `requests`.
 
AI models (downloaded for you): Whisper `small` (on first backend start) and `llama3.1:8b` (with `ollama pull`).
 
**Hardware:** the current setup runs on the CPU, so a modern multi-core processor and 16 GB RAM are recommended. Long consultations take a while to process.
 
---
 
## Installation
 
Open **PowerShell**.
 
### 1. Get the code
 
```powershell
git clone https://github.com/YOUR-NAME/clinic-scribe.git
cd clinic-scribe
```
 
### 2. Install the frontend
 
```powershell
npm install
```
 
### 3. Install the backend
 
```powershell
cd backend
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd ..
```
 
If PowerShell refuses to run the activation script, run this once and try again:
 
```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```
 
### 4. Install FFmpeg
 
Download a Windows build, unzip it, and place it so this file exists:
 
```
C:\ffmpeg\bin\ffmpeg.exe
```
 
Check it works: `C:\ffmpeg\bin\ffmpeg.exe -version`
 
### 5. Install `nemo-speech` (Sortformer)
 
Install the tool and note where `nemo-speech.exe` ends up. You will point the backend at it in step 7.
 
### 6. Install Ollama and download the model
 
Install Ollama, then:
 
```powershell
ollama pull llama3.1:8b
ollama list
```
 
`llama3.1:8b` should appear in the list. Ollama runs in the background and listens on `127.0.0.1:11434`.
 
### 7. Set your file paths
 
Two paths in the code are currently **hardcoded** to the original developer's machine. Edit them to match yours:
 
| File | What to change | Default in the code |
|---|---|---|
| `backend/app/transcription/audio_utils.py` | Path to FFmpeg | `C:\ffmpeg\bin\ffmpeg.exe` |
| `backend/app/transcription/diarization.py` | Path to `nemo-speech.exe` | `C:\Users\<original-user>\AppData\Local\Programs\NeMoSpeech\bin\nemo-speech.exe` |
 
---
 
## Running the app
 
You need **two terminals**, both opened in the project folder. Make sure Ollama is running (it normally starts with Windows).
 
**Terminal 1: backend**
 
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 127.0.0.1 --port 8000
```
 
On the **first start**, the Whisper model is downloaded (several hundred MB), so this needs internet once and takes a few minutes. Wait until you see `Application startup complete`.
 
Check the backend: open <http://127.0.0.1:8000/health>. You should see `{"status":"ok", ...}`. Interactive API docs are at <http://127.0.0.1:8000/docs>.
 
**Terminal 2: frontend + desktop window**
 
```powershell
npm run app
```
 
This starts Vite on port 5173 and opens the Electron window once it is ready.
 
Other useful commands:
 
| Command | What it does |
|---|---|
| `npm run dev` | Frontend only, in a normal browser at <http://localhost:5173> |
| `npm run build` | Type-checks and builds the frontend |
| `npm run lint` | Runs ESLint |
 
---
 
## Using the app
 
1. **Consent:** click *Start a consultation*. Read the statement aloud. Click **Agree** for the doctor, the patient and anyone added with *Add another person*. *Continue* unlocks only when everyone has agreed.
2. **Record:** press *Start Recording*. You can pause and resume. Press *End Recording* when finished.
3. **Check the audio:** play it back. Tick the approval box, then press *Approve & Transcribe*. Processing runs locally and may take a while.
4. **Assign voices:** for each detected voice, choose who it is (Doctor, Patient...). The transcript updates with those roles.
5. **Generate:** press *Generate Medical History & Review*. The local LLM extracts the facts.
6. **Review:** check each fact against its quote and transcript line.
   - `Line 4` means the quote was found on that line.
   - `Line 4 (approximate match, please check)` means the quote was changed slightly or appears more than once. Verify it yourself.
   - `Source line not matched` means no trustworthy match was found.
   - Facts with an unexpected category are listed under **Other**, so nothing is hidden.
7. **Approve record:** opens the Export screen. *Start a new consultation* clears the data from memory.
 
---
 
## Configuration
 
| Setting | File | Default |
|---|---|---|
| Whisper model size, device, language | `backend/app/transcription/whisper.py` | `small`, `cpu`, `int8`, language `en` |
| Ollama model and URL | `backend/app/llm.py` (`OLLAMA_MODEL`, `OLLAMA_URL`) | `llama3.1:8b`, `http://127.0.0.1:11434` |
| Diarization timeout | `backend/app/transcription/diarization.py` | 600 seconds |
| Allowed audio formats | `backend/app/main.py` | wav, mp3, m4a, webm, ogg, flac |
| Backend address used by the frontend | `src/RecordingSession.tsx` | `http://127.0.0.1:8000` |
| Allowed frontend origins (CORS) | `backend/app/main.py` | `localhost:5173`, `127.0.0.1:5173` |
 
---
 
 
## Privacy and safety notes
 
- Recordings and transcripts must **never** be committed to Git. The `.gitignore` excludes audio files.
- Temporary audio files created during processing are deleted afterwards.
- This is a documentation aid, not a diagnostic tool. A clinician must review and approve every record.
 
## License
 
Not yet chosen. Add one before making the repository public.
 
