 
import Review from './Review';
import { useState } from 'react';
import RecordingSession, { type ReviewData } from './RecordingSession';
import Consultation from './Consultation';
type Screen = 'consent' | 'consultation' | 'recording' | 'review' | 'export';
 
function App() {
  // State to track the current screen (consent or consultation) 
  const [currentScreen, setCurrentScreen] = useState<Screen>('consent');
 
  const [reviewData, setReviewData] = useState<ReviewData>({
  facts: [],
  transcript: [],
});
 
  const isConsentActive =
    currentScreen === 'consent' ||
    currentScreen === 'consultation';
 
  const isSessionActive =
    currentScreen === 'recording';
 
  const isReviewActive = currentScreen === 'review';
  const isExportActive = currentScreen === 'export';
 
 
 
  return (
    <div className="flex h-screen overflow-hidden bg-[#10151d] text-slate-100 font-sans">
 
      {/* Sidebar */}
      <aside className="w-[250px] shrink-0 bg-[#171e29] border-r border-slate-700/50 p-6 flex flex-col">
 
        <h2 className="text-xl font-bold tracking-tight">
          ClinicScribe
        </h2>
 
 
        <p className="text-[10px] tracking-[2px] text-slate-500 mt-1 mb-4">
          LOCAL CLINICAL SCRIBE
        </p>
 
        <label className="text-xs text-slate-400 mb-2">
          Interface language
        </label>
 
        {/* TODO: Implement language selection completely */}
        <select
          className="w-32 bg-[#202a38] border border-slate-700 rounded-md px-2 py-1.5 text-xs text-slate-200 outline-none focus:border-blue-500 mb-8"
          defaultValue="en"
        >
          <option value="en">English</option>
          <option value="de">Deutsch</option>
        </select>
 
        <nav className="flex flex-col gap-2">
 
          <div
            className={`px-4 py-3 rounded-lg border ${isConsentActive
              ? 'bg-blue-500/15 border-blue-400/20 text-blue-300'
              : 'border-transparent text-slate-400'
              }`}
          >
            Consent
          </div>
 
          <div
            className={`px-4 py-3 rounded-lg border ${isSessionActive
              ? 'bg-blue-500/15 border-blue-400/20 text-blue-300'
              : 'border-transparent text-slate-400'
              }`}
          >
            Session
          </div>
 
          <button
            onClick={() => setCurrentScreen('review')}
            className={`w-full text-left px-4 py-3 rounded-lg border ${isReviewActive
              ? 'bg-blue-500/15 border-blue-400/20 text-blue-300'
              : 'border-transparent text-slate-400 hover:text-white'
              }`}
          >
            Review
          </button>
 
          <div
            className={`px-4 py-3 rounded-lg border ${isExportActive
              ? 'bg-blue-500/15 border-blue-400/20 text-blue-300'
              : 'border-transparent text-slate-500'
              }`}
          >
            Export
          </div>
 
        </nav>
 
        <div className="mt-auto text-xs text-slate-500 space-y-3">
          <p>● Local only</p>
          <p>Engine: Not connected</p>
        </div>
 
      </aside>
 
      {/* Main workspace */}
      <main className="flex-1 flex flex-col h-screen overflow-y-auto overflow-x-hidden">
 
        {currentScreen === 'consent' ? (
          <section className="max-w-4xl w-full mx-auto px-8 py-16">
            <h1 className="text-3xl font-semibold mb-1">
              Consent
            </h1>
 
            <p className="text-slate-400 leading-7 max-w-2xl mb-8">
              Everyone in the room agrees before anything is recorded.
            </p>
 
            <div className="max-w-2xl border border-slate-700/70 bg-[#171e29] rounded-xl p-6">
              <h2 className="text-lg font-semibold text-slate-100 mb-2">
                Start a consultation
              </h2>
 
              <p className="text-sm text-slate-400 leading-6 mb-5">
                Add everyone in the room, read them the statement below,
                and record each person's answer. Recording stays locked
                until everyone has agreed.
              </p>
 
              <button
                onClick={() => setCurrentScreen('consultation')}
                className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors text-white text-sm font-medium"
              >
                Start a consultation
              </button>
            </div>
          </section>
        ) : currentScreen === 'consultation' ? (
          <Consultation
            onBack={() => setCurrentScreen('consent')}
            onContinue={() => setCurrentScreen('recording')}
          />
      ) : currentScreen === 'recording' ? (
  <RecordingSession
    onReviewData={(data) => {
 
    setReviewData(data);
    setCurrentScreen('review');
    }}
  />) : currentScreen === 'review' ? (
  <Review
      facts={reviewData.facts}
      transcript={reviewData.transcript}
      onApprove={() => setCurrentScreen('export')}
    />
) : currentScreen === 'export' ? (
  <section className="max-w-3xl w-full mx-auto px-8 py-16">
    <h1 className="text-3xl font-semibold mb-2">
      Export
    </h1>
 
    <p className="text-slate-400 leading-7 mb-8">
      The record has been approved. FHIR and PDF/A export are not built yet.
    </p>
 
    <button
      onClick={() => {
        // Drop the approved record from memory before starting over.
        setReviewData({ facts: [], transcript: [] });
        setCurrentScreen('consent');
      }}
      className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors text-white text-sm font-medium"
    >
      Start a new consultation
    </button>
  </section>
) : null}
 
      </main>
 
    </div>
  );
}
 
export default App;
 