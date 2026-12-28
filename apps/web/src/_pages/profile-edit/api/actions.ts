'use server';

import { revalidatePath } from 'next/cache';

import type { UploadSignature } from 'warding-api';
import { fetchProfileImageSignature, updateMyProfile } from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';

export type EditResult<T> =
  | { kind: 'ok'; value: T }
  | { kind: 'unauthorized' }
  /** 닉네임 중복(`PUT /auth/me` 409). Dart `NicknameConflictException`. */
  | { kind: 'conflict' }
  | { kind: 'failed' };

/**
 * 프로필 사진 Cloudinary 서명. 파일은 이 서버를 거치지 않고 브라우저가
 * 직접 올린다(커뮤니티 글쓰기와 같은 구조).
 */
export async function signProfileImageAction(): Promise<EditResult<UploadSignature>> {
  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };

  const r = await fetchProfileImageSignature({ token });
  if (!r.ok) {
    return r.failure.kind === 'unauthorized' ? { kind: 'unauthorized' } : { kind: 'failed' };
  }
  return { kind: 'ok', value: r.value };
}

/**
 * 프로필 저장. 이름·태그·응원팀·사진 URL 을 한 번에 PUT 한다.
 *
 * 서버도 검증하지만 왕복을 아끼려고 형식이 틀린 입력은 바로 돌려보낸다 —
 * 정상 경로(버튼 활성 조건)로는 오지 않는다.
 */
export async function saveProfileAction(input: {
  name: string;
  tag: string;
  favoriteTeamId: number;
  profileImageUrl: string | null;
}): Promise<EditResult<null>> {
  const name = input.name.trim();
  const tag = input.tag.trim();
  if (name === '' || !/^[A-Za-z0-9]{2,5}$/.test(tag)) return { kind: 'failed' };

  const token = await readAuthToken();
  if (token === null) return { kind: 'unauthorized' };

  const r = await updateMyProfile(
    { name, tag, favoriteTeamId: input.favoriteTeamId, profileImageUrl: input.profileImageUrl },
    { token },
  );
  if (r.ok) {
    revalidatePath('/mypage');
    return { kind: 'ok', value: null };
  }
  if (r.failure.kind === 'unauthorized') return { kind: 'unauthorized' };
  if (r.failure.kind === 'server' && r.failure.statusCode === 409) return { kind: 'conflict' };
  return { kind: 'failed' };
}
