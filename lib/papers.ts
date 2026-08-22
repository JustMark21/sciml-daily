import { fetchArxivFeed, ArxivPaper } from './arxiv';
import { fetchCitationCounts } from './semanticScholar';

export interface Paper extends ArxivPaper {
  citationCount: number;
}

/**
 * Pulls the raw arXiv feed, enriches each entry with a Semantic Scholar
 * citation count, and sorts descending by citation count. This is the single
 * source of truth for "the feed" — both the /api/feed route and any server
 * component call into this.
 */
export async function getRankedFeed(): Promise<Paper[]> {
  const arxivPapers = await fetchArxivFeed();
  const ids = arxivPapers.map((p) => p.arxivId);
  const citations = await fetchCitationCounts(ids);

  const merged: Paper[] = arxivPapers.map((p) => ({
    ...p,
    citationCount: citations[p.arxivId] ?? 0,
  }));

  merged.sort((a, b) => b.citationCount - a.citationCount);
  return merged;
}
