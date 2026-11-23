'use client';

import { useTranslations } from 'next-intl';
import { DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';

/**
 * 글 상세 헤더.
 *
 * 클라이언트 경계가 여기인 이유: `onBack` 핸들러를 만드는 쪽이 클라이언트여야
 * 한다. 서버 컴포넌트에서 함수를 넘기면 런타임에 터진다.
 */
export function PostHeader({
  boardTeamId,
  boardTeamCode,
}: {
  boardTeamId: number | null;
  boardTeamCode: string | null;
}) {
  const t = useTranslations('community.post');
  // 네이티브는 게시판 이름을 제목으로 쓴다 — 팀 게시판은 팀 **코드**(이름은 길어서 잘린다).
  const title =
    boardTeamId === null
      ? t('boardAll')
      : boardTeamCode
        ? t('boardTeam', { team: boardTeamCode })
        : t('headerTitle');
  return (
    <DetailHeader
      title={title}
      onBack={goBack}
    />
  );
}
