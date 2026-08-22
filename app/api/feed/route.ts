import { NextResponse } from 'next/server';
import { getRankedFeed } from '@/lib/papers';

// Revalidate at most every 3 hours — arXiv daily digest + Semantic Scholar
// citation counts don't change fast enough to justify hitting either API
// on every page load.
export const revalidate = 60 * 60 * 3;

export async function GET() {
  try {
    const papers = await getRankedFeed();
    return NextResponse.json({ papers, fetchedAt: new Date().toISOString() });
  } catch (err) {
    console.error('Failed to build feed', err);
    return NextResponse.json(
      { error: 'Failed to fetch feed' },
      { status: 502 }
    );
  }
}
