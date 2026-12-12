import { useState } from 'react';


type Person = {
    id: number;
    name: string;
    role: string;
    consent: 'pending' | 'agreed' | 'declined';
    consentTime?: string;
    required: boolean;
};

type ConsultationProps = {
    onBack: () => void;
    onContinue: () => void;
};



function Consultation({ onBack, onContinue }: ConsultationProps) {

    const [people, setPeople] = useState<Person[]>([
        { id: 1, name: 'Doctor', role: 'Doctor', consent: 'pending', required: true, },
        { id: 2, name: 'Patient', role: 'Patient', consent: 'pending', required: true, },
    ]);

    const [newPerson, setNewPerson] = useState({
        name: '',
        role: ''
    });

    const everyoneAgreed =
        people.some(person => person.role === 'Doctor' && person.required) &&
        people.some(person => person.role === 'Patient' && person.required) &&
        people.every(person => person.consent === 'agreed');


    return (

        <div className="min-h-screen bg-[#10151d] text-slate-100 p-10">
            <button
                onClick={onBack}
                className="text-sm text-slate-400 hover:text-white mb-6"
            >
                ← Back to Consent
            </button>

            <h1 className="text-3xl font-semibold mb-2">
                Consent
            </h1>

            <p className="text-slate-400 mb-8">
                Everyone in the room agrees before anything is recorded.
            </p>

            <div className="max-w-3xl border border-slate-700/70 bg-[#171e29] rounded-xl p-6">

                <h2 className="text-lg font-semibold mb-4">
                    Read this to everyone present
                </h2>

                <p className="text-sm leading-6 text-slate-300">
                    Dieses Gespräch wird mit Ihrer Zustimmung aufgezeichnet
                    und nur auf diesem Computer in Text umgewandelt.
                    Die Ärztin oder der Arzt prüft den daraus erstellten Bericht.
                    Sie können ablehnen oder die Aufnahme jederzeit stoppen.
                    Ihre Behandlung hängt nicht davon ab.
                </p>

                <p className="text-sm leading-6 text-slate-400 mt-4">
                    This conversation is recorded with your agreement and
                    turned into text on this computer only. The doctor checks
                    the record made from it. You can say no, or ask to stop
                    at any time. Your treatment does not depend on it.
                </p>

            </div>

            <br />

            <div className="max-w-3xl border border-slate-700/70 bg-[#171e29] rounded-xl p-6 mt-6">

                <h2 className="text-lg font-semibold mb-2">
                    Who's in the room?
                </h2>

                <p className="text-sm text-slate-400 mb-6">
                    Everyone whose voice could be recorded needs to answer,
                    the doctor included.
                </p>

                <div className="space-y-3">

                    {people.map((person) => (
                        <div
                            key={person.id}
                            className="flex items-center justify-between gap-4 border border-slate-700/60 rounded-lg p-4"
                        >
                            <div>
                                <p className="text-sm font-medium">{person.name}</p>
                                <p className="text-xs text-slate-500">{person.role}</p>
                                <p className="text-xs text-slate-400 mt-1">
                                    Consent: {person.consent === 'pending'
                                        ? 'Pending'
                                        : person.consent === 'agreed'
                                            ? 'Agreed'
                                            : 'Declined'}
                                    {person.consentTime && ` at ${person.consentTime}`}
                                </p>


                            </div>

                            <div className="flex items-center gap-2">

                                <button
                                    onClick={() =>
                                        setPeople(prev => prev.map(p =>
                                            p.id === person.id ? {
                                                ...p, consent: 'agreed',
                                                consentTime: new Date().toLocaleTimeString([], {
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                }),
                                            } : p
                                        ))
                                    }
                                    className="px-3 py-2 rounded-md bg-green-600/20 text-green-400 text-xs"
                                >
                                    Agree
                                </button>

                                <button
                                    onClick={() =>
                                        setPeople(prev => prev.map(p =>
                                            p.id === person.id ? {
                                                ...p, consent: 'declined',
                                                consentTime: new Date().toLocaleTimeString([], {
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                }),
                                            } : p
                                        ))
                                    }
                                    className="px-3 py-2 rounded-md bg-red-600/20 text-red-400 text-xs"
                                >
                                    Decline
                                </button>

                                {!person.required && (
                                    <button
                                        onClick={() => {
                                            setPeople(prev =>
                                                prev.filter(p => p.id !== person.id)
                                            );
                                        }}
                                        className="text-red-400 hover:text-red-300 text-sm"
                                    >
                                        Delete
                                    </button>
                                )}
                            </div>


                        </div>
                    ))}

                </div>


                <div className="border border-slate-700/60 rounded-lg p-4 mt-5">
                    <h3 className="text-sm font-semibold mb-3">
                        Add another person
                    </h3>

                    <div className="grid grid-cols-2 gap-3">
                        <input
                            value={newPerson.name}
                            onChange={e =>
                                setNewPerson({ ...newPerson, name: e.target.value })
                            }
                            placeholder="Name (optional)"
                            className="bg-[#202a38] border border-slate-700 rounded-md px-3 py-2 text-sm outline-none focus:border-blue-500"
                        />

                        <input
                            value={newPerson.role}
                            onChange={e =>
                                setNewPerson({ ...newPerson, role: e.target.value })
                            }
                            placeholder="Role (e.g. Nurse)"
                            className="bg-[#202a38] border border-slate-700 rounded-md px-3 py-2 text-sm outline-none focus:border-blue-500"
                        />

                    </div>

                    <button
                        onClick={() => {
                            if (!newPerson.role.trim()) return;

                            setPeople(prev => [
                                ...prev,
                                {
                                    id: Date.now(),
                                    name: newPerson.name.trim(),
                                    role: newPerson.role.trim(),
                                    consent: 'pending',
                                    required: false,
                                },
                            ]);

                            setNewPerson({ name: '', role: '' });
                        }}
                        className="mt-4 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm"
                    >
                        + Add person
                    </button>
                </div>
                <div className="max-w-3xl mt-6">
                    <button
                        disabled={!everyoneAgreed}
                        onClick={onContinue}
                        className={`w-full py-3 rounded-lg font-semibold transition ${everyoneAgreed
                            ? 'bg-blue-600 hover:bg-blue-500 text-white'
                            : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                            }`}
                    >
                        Continue to Recording Session
                    </button>

                    {!everyoneAgreed && (
                        <p className="text-sm text-amber-400 mt-3">
                            All participants must agree before you can continue.
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Consultation;