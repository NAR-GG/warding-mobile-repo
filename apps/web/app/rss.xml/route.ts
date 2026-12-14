import { fetchNotices, fetchPosts } from 'warding-api/server';

const ORIGIN = 'https://warding.kr';

type Item = { title: string; path: string; description: string; date: Date | null };

const escapeXml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

const renderItem = ({ title, path, description, date }: Item) =>
  `<item><title>${escapeXml(title)}</title><link>${ORIGIN}${path}</link><guid>${ORIGIN}${path}</guid>` +
  `<description>${escapeXml(description)}</description>${date ? `<pubDate>${date.toUTCString()}</pubDate>` : ''}</item>`;

export async function GET() {
  const [posts, notices] = await Promise.all([
    fetchPosts({ size: 30 }, { revalidate: 300 }),
    fetchNotices({ size: 20 }, { revalidate: 300 }),
  ]);
  const items: Item[] = [
    ...(posts.ok
      ? posts.value.posts.map((p) => ({
          title: p.title,
          path: `/community/post/${p.id}`,
          description: p.bodyPreview || p.title,
          date: p.createdAt,
        }))
      : []),
    ...(notices.ok
      ? notices.value.notices.map((n) => ({
          title: n.title,
          path: `/notice/${n.id}`,
          description: `${n.title} - 와딩 공지사항`,
          date: n.publishedAt,
        }))
      : []),
  ].sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>와딩</title><link>${ORIGIN}/</link>` +
    `<description>와딩 커뮤니티 새 글과 공지사항</description><language>ko-KR</language>${items.map(renderItem).join('')}</channel></rss>`;
  return new Response(xml, { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } });
}
