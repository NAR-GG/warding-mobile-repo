import { getTranslations } from 'next-intl/server';
import { fetchPostDetail } from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';

import { WriteForm } from './WriteForm';

/**
 * 글쓰기 화면.
 *
 * **새 글은 SSR 로 그릴 것이 없다** — 빈 폼이고 임시저장은 브라우저 저장소에 있다.
 * 서버 컴포넌트는 껍데기만 두고 본문은 클라이언트가 맡는다.
 *
 * **`?edit=<글 id>` 면 수정 모드다**(Dart `PostWriteScreen(edit: post)`). 기존 글을 서버가
 * 받아 폼에 채운다 — 내 글이 아니면 서버가 수정을 거절하므로 화면은 그대로 둔다.
 */
export async function CommunityWritePage({
  searchParams,
}: {
  searchParams?: Promise<{ edit?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const editId = Number(sp.edit);

  if (sp.edit === undefined || !Number.isInteger(editId) || editId <= 0) {
    return (
      <main>
        <WriteForm />
      </main>
    );
  }

  const token = await readAuthToken();
  const result = await fetchPostDetail(
    editId,
    token === null ? { cache: 'no-store' } : { token, cache: 'no-store' },
  );

  if (!result.ok) {
    const t = await getTranslations('community');
    return <main className="post-error">{t('post.loadFailed')}</main>;
  }

  const post = result.value;
  return (
    <main>
      <WriteForm
        edit={{
          id: post.id,
          boardTeamId: post.boardTeamId,
          title: post.title,
          body: post.body,
          bodyFormat: post.bodyFormat,
          images: post.images.map((i) => i.url),
        }}
      />
    </main>
  );
}
