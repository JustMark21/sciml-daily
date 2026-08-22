const BATCH_ENDPOINT = 'https://api.semanticscholar.org/graph/v1/paper/batch';
const FIELDS = 'citationCount';
const BATCH_SIZE = 100; // Semantic Scholar's batch endpoint hard limit

export interface CitationInfo {
  citationCount: number;
}

/**
 * Looks up citation counts for a list of arXiv ids in as few requests as
 * possible. Semantic Scholar accepts arXiv ids prefixed with "ARXIV:".
 * Failures degrade gracefully to citationCount: 0 rather than failing the
 * whole feed — citation data is an enrichment, not a hard dependency.
 */
export async function fetchCitationCounts(
  arxivIds: string[]
): Promise<Record<string, number>> {
  const result: Record<string, number> = {};
  if (arxivIds.length === 0) return result;

  const chunks: string[][] = [];
  for (let i = 0; i < arxivIds.length; i += BATCH_SIZE) {
    chunks.push(arxivIds.slice(i, i + BATCH_SIZE));
  }

  for (const chunk of chunks) {
    try {
      const res = await fetch(`${BATCH_ENDPOINT}?fields=${FIELDS}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: chunk.map((id) => `ARXIV:${id}`) }),
        next: { revalidate: 60 * 60 * 3 },
      });

      if (!res.ok) {
        // Rate-limited or bad request: leave this chunk's papers at 0 citations.
        console.warn(`Semantic Scholar batch failed: ${res.status}`);
        continue;
      }

      const data: Array<{ paperId?: string; citationCount?: number } | null> =
        await res.json();

      data.forEach((entry, idx) => {
        const arxivId = chunk[idx];
        result[arxivId] = entry?.citationCount ?? 0;
      });
    } catch (err) {
      console.warn('Semantic Scholar batch request threw', err);
    }
  }

  return result;
}
