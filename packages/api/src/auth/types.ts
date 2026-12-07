/**
 * 로그인 회원의 기본 정보.
 *
 * Flutter `features/auth/domain/user_profile.dart` 의 널 판단을 복제한다.
 * 계정 설정(닉네임·이메일)과 프로필 수정(이름·태그·응원팀·사진)이 함께 쓴다.
 */
export type UserProfile = {
  id: number;
  /** 표시용 합쳐진 닉네임. 예: '짱아깨비#KR2'. 없으면 빈 문자열. */
  nickname: string;
  /** 닉네임의 이름 부분. 응답에 없으면 nickname 에서 분리한다. */
  name: string;
  /** 닉네임의 태그 부분(영숫자 2~5자). 응답에 없으면 nickname 에서 분리한다. */
  tag: string;
  /** 소셜 계정에서 받지 못했으면 null. */
  email: string | null;
  favoriteTeamId: number | null;
  profileImageUrl: string | null;
  /**
   * 응원팀을 **다시 바꿀 수 있는 시각**. null 이면 지금 바꿀 수 있다.
   * 30일에 한 번만 바꿀 수 있다(Dart 주석과 같다).
   */
  favoriteTeamChangeAvailableFrom: Date | null;
};

/** 응원팀 선택지(온보딩 팀 목록). */
export type Team = {
  id: number;
  name: string;
  code: string;
  imageUrl: string;
};

/** `PUT /api/auth/me` 본문. */
export type ProfileUpdate = {
  name: string;
  tag: string;
  favoriteTeamId: number;
  /** 안 바꾸면 기존 URL 을 그대로 다시 보낸다(Dart 와 같다). */
  profileImageUrl: string | null;
};
