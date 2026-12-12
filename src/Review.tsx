
type ReviewFact = {
    id: string;
    category: string;
    medical_fact: string;
    supporting_quote: string;
    transcript_line: number;
    line_match?: 'exact' | 'approximate' | 'none';
    status: 'yes' | 'no' | 'previously' | 'uncertain';
    duration?: string;
};

type ReviewTranscriptLine = {
    line: number;
    speaker: string;
    text: string;
};

type ReviewProps = {
    facts?: ReviewFact[];
    transcript?: ReviewTranscriptLine[];
    onApprove?: () => void;
};

const OTHER = 'Other';

const categoryMap: Record<string, string[]> = {
    'Complaint and symptoms': ['symptom', 'symptoms'],
    'Medical history': ['medical_history'],
    'Medication': ['medication', 'medications'],
    'Allergies': ['allergy', 'allergies'],
    'Social history': ['social_history'],
};

// The model's category is free text and may be missing or not a string.
function normalizeCategory(value: unknown): string {
    if (typeof value !== 'string') return '';
    return value.toLowerCase().trim().replace(/[\s-]+/g, '_');
}

// Every fact lands in exactly one section; unknown categories go to "Other".
function displayCategory(fact: ReviewFact): string {
    const key = normalizeCategory(fact.category);

    for (const [label, aliases] of Object.entries(categoryMap)) {
        if (aliases.includes(key)) return label;
    }

    return OTHER;
}

function Review({
    facts = [],
    transcript = [],
    onApprove = () => { },
}: ReviewProps) {
    const categories = [...Object.keys(categoryMap), OTHER];

    return (
        <div className="min-h-full p-8 text-slate-100 pb-28">
            <div className="max-w-6xl mx-auto">

                {/* Page heading */}
                <div className="mb-6">
                    <h1 className="text-2xl font-semibold mb-2">
                        Review
                    </h1>

                    <p className="text-sm text-slate-400">
                        Check every fact against what was actually said.
                        Nothing leaves this machine until you approve.
                    </p>
                </div>

                {/* Main review columns */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

                    {/* Left: Medical facts */}
                    <div className="space-y-4">

                        {categories.map((category) => {
                            const categoryFacts = facts.filter(
                                fact => displayCategory(fact) === category
                            );

                            // "Other" only appears when something landed in it.
                            if (category === OTHER && categoryFacts.length === 0) {
                                return null;
                            }

                            return (
                                <section
                                    key={category}
                                    className="bg-[#171717] border border-slate-800 rounded-xl p-4"
                                >
                                    <h2 className="text-sm font-medium mb-4">
                                        {category}
                                    </h2>

                                    {categoryFacts.length === 0 ? (
                                        <p className="text-xs text-slate-500">
                                            No facts extracted for this category.
                                        </p>
                                    ) : (
                                        <div className="space-y-4">
                                            {categoryFacts.map((fact) => (
                                                <div
                                                    key={fact.id}
                                                    className="border-b border-slate-800 pb-3 last:border-0"
                                                >
                                                    <div className="flex items-center justify-between gap-3">
                                                        <span className="text-sm font-semibold text-white">
                                                            {fact.medical_fact}
                                                        </span>

                                                        <span className="text-xs text-slate-400">
                                                            {fact.status}
                                                        </span>
                                                    </div>

                                                    {category === OTHER && (
                                                        <p className="text-xs text-slate-500 mt-1">
                                                            Category: {fact.category || 'not given'}
                                                        </p>
                                                    )}

                                                    {fact.duration && (
                                                        <p className="text-xs text-slate-400 mt-1">
                                                            Duration: {fact.duration}
                                                        </p>
                                                    )}

                                                    <p className="text-xs text-slate-300 mt-2">
                                                        {fact.supporting_quote
                                                            ? `"${fact.supporting_quote}"`
                                                            : 'No supporting quote given.'}
                                                    </p>

                                                    <span className="inline-block text-xs text-slate-500 mt-2">
                                                        {fact.transcript_line > 0
                                                            ? `Line ${fact.transcript_line}${fact.line_match === 'approximate' ? ' (approximate match, please check)' : ''}`
                                                            : 'Source line not matched'}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </section>
                            );
                        })}

                    </div>

                    {/* Right: Transcript */}
                    <section className="bg-[#171717] border border-slate-800 rounded-xl p-4">
                        <h2 className="text-sm font-medium mb-1">
                            Transcript
                        </h2>

                        <p className="text-xs text-slate-400 mb-5">
                            Check the original words behind each medical fact.
                        </p>

                        <div className="space-y-4">
                            {transcript.map((line) => (
                                <div
                                    key={line.line}
                                    className="grid grid-cols-[28px_90px_minmax(0,1fr)] gap-3 text-sm"
                                >
                                    <span className="text-slate-500">
                                        {line.line}
                                    </span>

                                    <span className="font-medium">
                                        {line.speaker}
                                    </span>

                                    <span className="leading-6">
                                        {line.text}
                                    </span>
                                </div>
                            ))}

                            {transcript.length === 0 && (
                                <p className="text-sm text-slate-500">
                                    No transcript available yet.
                                </p>
                            )}
                        </div>
                    </section>

                </div>
            </div>

            {/* Approval footer */}
            <div className="fixed bottom-0 right-0 left-[250px] bg-[#10151d] border-t border-slate-800 px-8 py-4">
                <div className="max-w-6xl mx-auto flex items-center justify-between">
                    <p className="text-xs text-slate-400">
                        {facts.length} facts to review
                    </p>

                    <button
                        onClick={onApprove}
                        disabled={facts.length === 0}
                        className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-400 text-sm font-medium"
                    >
                        Approve record
                    </button>
                </div>
            </div>

        </div>
    );
}

export default Review;
 