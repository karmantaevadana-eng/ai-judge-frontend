import type { Citation, LegalArea, LegalChunk } from "../types";
import { CORPUS } from "../data/corpus";

/**
 * Client-side simulation of the backend hybrid retrieval used in demo mode.
 * The real system runs BM25 (lexical) and pgvector cosine similarity
 * (semantic) on the server and fuses both rankings with Reciprocal Rank
 * Fusion (RRF). Here the "semantic" ranker is approximated by matching
 * plain-language concepts (in EN / RU / KK) to legal keywords.
 */

const RRF_K = 60;
export const ABSTAIN_THRESHOLD = 0.4;

const STOP = new Set(
  (
    "the and for are but not you your was were they them their this that with without from have has had any can could " +
    "would should will what when where which who how about after before into than then there here also only such other " +
    "week weeks last still does did says said under law laws " +
    "что как это для его она они мне меня уже был была было при или так тоже если когда чтобы " +
    "және бұл мен сен бар жоқ үшін деп"
  ).split(" "),
);

const tokenize = (s: string): string[] =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOP.has(t));

/** crude multilingual stemming: compare word prefixes so "зарплату" matches "зарплата" */
const stem = (w: string) => (w.length > 5 ? w.slice(0, Math.max(4, w.length - 2)) : w);

function lexicalScore(query: string[], chunk: LegalChunk): number {
  const doc = tokenize(`${chunk.heading} ${chunk.text}`);
  const tf = new Map<string, number>();
  doc.forEach((t) => tf.set(t, (tf.get(t) ?? 0) + 1));
  const k1 = 1.2;
  const b = 0.75;
  const avgLen = 60;
  let score = 0;
  for (const q of new Set(query)) {
    const f = tf.get(q) ?? 0;
    if (!f) continue;
    const df = CORPUS.filter((c) => tokenize(`${c.heading} ${c.text}`).includes(q)).length;
    const idf = Math.log(1 + (CORPUS.length - df + 0.5) / (df + 0.5));
    score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * doc.length) / avgLen)));
  }
  return score;
}

function semanticScore(rawQuery: string, chunk: LegalChunk): number {
  const q = rawQuery.toLowerCase();
  const qStems = tokenize(rawQuery).map(stem);
  let hits = 0;
  for (const raw of chunk.keywords) {
    const kw = raw.toLowerCase();
    if (kw.includes(" ")) {
      if (q.includes(kw)) hits += 1;
    } else if (qStems.some((s) => s === stem(kw) || (s.length >= 4 && stem(kw).startsWith(s)))) hits += 1;
  }
  return Math.min(1, hits / 2.5);
}

function rank(scores: number[]): number[] {
  const order = scores
    .map((s, i) => ({ s, i }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.i);
  const r = new Array<number>(scores.length);
  order.forEach((idx, pos) => (r[idx] = scores[idx] > 0 ? pos + 1 : Number.POSITIVE_INFINITY));
  return r;
}

export interface RetrievalOutcome {
  citations: Citation[];
  area: LegalArea | "unknown";
  insufficient: boolean;
  topScore: number;
}

export function hybridSearch(query: string, topK = 4, areaFilter?: LegalArea): RetrievalOutcome {
  const pool = areaFilter ? CORPUS.filter((c) => c.area === areaFilter) : CORPUS;
  const qTokens = tokenize(query);
  const lex = pool.map((c) => lexicalScore(qTokens, c));
  const sem = pool.map((c) => semanticScore(query, c));
  const lexRank = rank(lex);
  const semRank = rank(sem);

  const fused = pool.map((chunk, i) => {
    const rrf =
      (Number.isFinite(lexRank[i]) ? 1 / (RRF_K + lexRank[i]) : 0) +
      (Number.isFinite(semRank[i]) ? 1 / (RRF_K + semRank[i]) : 0);
    // normalised relevance: combine fused rank with absolute evidence strength
    const evidence = Math.min(1, sem[i] * 0.85 + Math.min(lex[i], 6) / 15);
    return {
      chunk,
      rrf,
      score: Math.round(evidence * 100) / 100,
      lexicalRank: Number.isFinite(lexRank[i]) ? lexRank[i] : 0,
      semanticRank: Number.isFinite(semRank[i]) ? semRank[i] : 0,
    };
  });

  const top = fused
    .filter((f) => f.rrf > 0)
    // RRF orders candidates; evidence strength breaks ties and demotes
    // passages that matched only on incidental common words.
    .sort((a, b) => b.score + b.rrf * 10 - (a.score + a.rrf * 10))
    .slice(0, topK);

  const topScore = top[0]?.score ?? 0;
  const citations: Citation[] = top
    .filter((t) => t.score >= ABSTAIN_THRESHOLD / 2)
    .map(({ chunk, score, lexicalRank, semanticRank }) => ({ chunk, score, lexicalRank, semanticRank }));

  return {
    citations,
    area: topScore >= ABSTAIN_THRESHOLD && top[0] ? top[0].chunk.area : "unknown",
    insufficient: topScore < ABSTAIN_THRESHOLD || citations.length === 0,
    topScore,
  };
}
