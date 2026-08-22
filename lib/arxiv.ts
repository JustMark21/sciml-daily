import { XMLParser } from 'fast-xml-parser';

export interface ArxivPaper {
  arxivId: string; // e.g. "2408.01234"
  title: string;
  authors: string[];
  abstract: string;
  published: string; // ISO date
  updated: string;
  primaryCategory: string;
  pdfUrl: string;
  absUrl: string;
}

const ARXIV_QUERY =
  'search_query=all:%22physics-informed%22+OR+all:%22neural+ODE%22+OR+all:%22differentiable+programming%22+OR+all:%22distributed+training%22+OR+cat:cs.DC+OR+cat:math.NA' +
  '&sortBy=submittedDate&sortOrder=descending&start=0&max_results=50';

const ARXIV_ENDPOINT = `https://export.arxiv.org/api/query?${ARXIV_QUERY}`;

/** Strips the version suffix ("v1", "v2", ...) from an arXiv id. */
function normalizeArxivId(rawId: string): string {
  // rawId looks like "http://arxiv.org/abs/2408.01234v2"
  const match = rawId.match(/abs\/(.+?)(v\d+)?$/);
  return match ? match[1] : rawId;
}

function toArray<T>(value: T | T[] | undefined): T[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

export async function fetchArxivFeed(): Promise<ArxivPaper[]> {
  const res = await fetch(ARXIV_ENDPOINT, {
    // arXiv's API is a plain GET; cache at the edge/browser for a few hours.
    next: { revalidate: 60 * 60 * 3 },
  });

  if (!res.ok) {
    throw new Error(`arXiv API request failed: ${res.status} ${res.statusText}`);
  }

  const xml = await res.text();
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
  });
  const parsed = parser.parse(xml);

  const entries = toArray(parsed?.feed?.entry);

  return entries.map((entry: any): ArxivPaper => {
    const rawId: string = entry.id;
    const arxivId = normalizeArxivId(rawId);

    const authors = toArray(entry.author).map((a: any) =>
      typeof a === 'string' ? a : a?.name ?? 'Unknown'
    );

    const links = toArray(entry.link);
    const pdfLink = links.find((l: any) => l['@_title'] === 'pdf');

    const primaryCategory =
      entry['arxiv:primary_category']?.['@_term'] ??
      toArray(entry.category)[0]?.['@_term'] ??
      'unknown';

    return {
      arxivId,
      title: String(entry.title ?? '').replace(/\s+/g, ' ').trim(),
      authors,
      abstract: String(entry.summary ?? '').replace(/\s+/g, ' ').trim(),
      published: entry.published,
      updated: entry.updated,
      primaryCategory,
      // Explicit ".pdf" suffix (rather than the extension-less arXiv abs-style
      // URL) matters here: it's what lets the browser infer a filename/mime
      // type for the "Download PDF" action and the <a download> fallback.
      pdfUrl: pdfLink?.['@_href'] ?? `https://arxiv.org/pdf/${arxivId}.pdf`,
      absUrl: `https://arxiv.org/abs/${arxivId}`,
    };
  });
}
