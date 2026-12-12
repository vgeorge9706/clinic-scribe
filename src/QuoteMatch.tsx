export type LineMatch = 'exact' | 'approximate' | 'none';
 
type Line = { line: number; text: string };
 
// Lowercase, drop punctuation, collapse whitespace. Works for German umlauts too.
export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
 
const MAX_WINDOW = 3;
const MIN_FUZZY_WORDS = 4;
const MIN_FUZZY_COVERAGE = 0.8;
 
/**
 * Find the transcript line a quote came from.
 *
 * exact       - the quote is in exactly one place: a single line, or a run of
 *               up to 3 lines, ignoring case and punctuation.
 * approximate - either the quote appears in several places (the first is
 *               returned) or at least 80% of its words appear in one line and
 *               no other line fits equally well. Show it to the doctor as
 *               approximate.
 * none        - nothing reliable found. Never guess.
 */
export function locateQuote(
  quote: string,
  lines: Line[]
): { line: number; match: LineMatch } {
  const target = normalizeText(quote);
 
  // An empty quote is contained in every string, so it must not match anything.
  if (!target) {
    return { line: 0, match: 'none' };
  }
 
  const normalized = lines.map(item => normalizeText(item.text));
 
  // Several hits mean we cannot be sure which one the model meant.
  const fromHits = (hits: number[]) => ({
    line: lines[hits[0]].line,
    match: (hits.length === 1 ? 'exact' : 'approximate') as LineMatch,
  });
 
  // 1. The quote sits inside a single line.
  const single = normalized
    .map((text, index) => (text.includes(target) ? index : -1))
    .filter(index => index >= 0);
 
  if (single.length > 0) {
    return fromHits(single);
  }
 
  // 2. The quote runs across consecutive lines (a speaker pause splits segments).
  for (let size = 2; size <= MAX_WINDOW; size++) {
    const windows: number[] = [];
 
    for (let i = 0; i + size <= lines.length; i++) {
      if (normalized.slice(i, i + size).join(' ').includes(target)) {
        windows.push(i);
      }
    }
 
    if (windows.length > 0) {
      return fromHits(windows);
    }
  }
 
  // 3. Fuzzy: the model changed or dropped a word or two.
  const quoteWords = target.split(' ');
 
  if (quoteWords.length < MIN_FUZZY_WORDS) {
    return { line: 0, match: 'none' };
  }
 
  const scores = normalized.map(text => {
    const words = new Set(text.split(' '));
    const hits = quoteWords.filter(word => words.has(word)).length;
    return hits / quoteWords.length;
  });
 
  const best = Math.max(...scores, 0);
 
  if (best < MIN_FUZZY_COVERAGE) {
    return { line: 0, match: 'none' };
  }
 
  const bestIndexes = scores
    .map((score, index) => (score === best ? index : -1))
    .filter(index => index >= 0);
 
  // Two lines fit equally well: refuse to pick one.
  if (bestIndexes.length !== 1) {
    return { line: 0, match: 'none' };
  }
 
  return { line: lines[bestIndexes[0]].line, match: 'approximate' };
}
 