import {
  API_BASE_URL,
  getJson,
  postJson,
  putJson,
  type RequestOptions,
  type Result,
} from '../client';
import { toUploadSignature } from '../community/index.server';
import type { UploadSignature } from '../community/types';
import { isObject } from '../json';
import { toTeams, toUserProfile } from './mappers';
import type { ProfileUpdate, Team, UserProfile } from './types';

/**
 * 내 프로필.
 *
 * `GET /api/auth/me` — Flutter `ApiConfig.meUrl` 과 같다. **로그인 필수다.**
 * 사용자마다 다른 응답이라 호출부가 `cache: 'no-store'` 를 준다.
 */
export function fetchMyProfile(
  options: RequestOptions = {},
): Promise<Result<UserProfile>> {
  return getJson(
    `${API_BASE_URL}/auth/me`,
    (json) => {
      if (!isObject(json)) throw new TypeError('auth/me: 객체가 아니다');
      return toUserProfile(json);
    },
    options,
  );
}

/**
 * 응원팀 선택지.
 *
 * `GET /api/auth/onboarding/teams` — Flutter `ApiConfig.onboardingTeamsUrl` 과
 * 같다. 인증이 필요 없고 자주 안 바뀌어 호출부가 `revalidate` 를 줘도 된다.
 */
export function fetchOnboardingTeams(
  options: RequestOptions = {},
): Promise<Result<Team[]>> {
  return getJson(`${API_BASE_URL}/auth/onboarding/teams`, toTeams, options);
}

/**
 * 프로필 저장.
 *
 * `PUT /api/auth/me` — 응답이 갱신된 프로필이다. **409 는 닉네임 중복이다**
 * (Dart `NicknameConflictException`) — 실패 분류에서 `statusCode === 409` 로
 * 가른다.
 */
export function updateMyProfile(
  body: ProfileUpdate,
  options: RequestOptions = {},
): Promise<Result<UserProfile>> {
  return putJson(
    `${API_BASE_URL}/auth/me`,
    (json) => {
      if (!isObject(json)) throw new TypeError('auth/me PUT: 객체가 아니다');
      return toUserProfile(json);
    },
    { ...options, body },
  );
}

/**
 * 프로필 사진 Cloudinary 업로드 서명.
 *
 * `POST /api/auth/me/profile-image/signature` — 커뮤니티 사진과 달리 **회원별로
 * `publicId` 가 고정이고 덮어쓴다**(`overwrite: true`). 올린 뒤 받은 `secure_url`
 * 을 [updateMyProfile] 의 `profileImageUrl` 로 보낸다.
 */
export function fetchProfileImageSignature(
  options: RequestOptions = {},
): Promise<Result<UploadSignature>> {
  return postJson(
    `${API_BASE_URL}/auth/me/profile-image/signature`,
    toUploadSignature,
    options,
  );
}
