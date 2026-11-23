'use client';

import { useEffect, useState, useTransition } from 'react';
import type { Team, UserProfile } from 'warding-api';
import { CommonButton, ConfirmDialog } from 'warding-ui';

import { goBack, requestNavigate } from '@/shared/bridge';
import { resizeImage, uploadToCloudinary } from '@/shared/lib';

import { saveProfileAction, signProfileImageAction } from '../api/actions';

/** 태그 규칙 — 영문/숫자 2~5자. Dart `ProfileEditViewModel._tagPattern` 과 같다. */
const TAG_PATTERN = /^[A-Za-z0-9]{2,5}$/;

/** 프로필 사진은 512px 로 줄인다(Dart `maxWidth: 512`). */
const AVATAR_MAX_EDGE = 512;

const dateLabel = (d: Date) =>
  `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;

/**
 * 프로필 수정 폼.
 *
 * Dart `ProfileEditViewModel` 의 규칙을 그대로 옮겼다 — 저장 활성 조건,
 * 응원팀 30일 잠금, 팀을 바꿀 때만 확인, 닉네임 중복(409) 은 태그 옆 오류.
 * **다른 점:** 잠금 안내가 팝업이 아니라 목록 아래 문구다(웹 알럿이 확인 버튼
 * 하나짜리를 못 한다).
 */
export function ProfileEditForm({
  profile,
  teams,
}: {
  profile: UserProfile;
  teams: Team[];
}) {
  const [name, setName] = useState(profile.name);
  const [tag, setTag] = useState(profile.tag);
  const [teamId, setTeamId] = useState<number | null>(profile.favoriteTeamId);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [tagError, setTagError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [lockedHint, setLockedHint] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, startSaving] = useTransition();

  // 미리보기 URL 은 직접 해제한다 — 안 하면 사진을 바꿀 때마다 메모리에 남는다.
  useEffect(() => {
    if (file === null) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const locked = profile.favoriteTeamChangeAvailableFrom !== null;
  const teamChanged = teamId !== profile.favoriteTeamId;
  const dirty =
    name.trim() !== profile.name ||
    tag.trim() !== profile.tag ||
    teamChanged ||
    file !== null;
  const canSubmit =
    !saving &&
    dirty &&
    name.trim() !== '' &&
    TAG_PATTERN.test(tag.trim()) &&
    nameError === null &&
    tagError === null &&
    teamId !== null;

  function onName(v: string) {
    setName(v);
    setNameError(v.trim() === '' ? '필수 입력 항목입니다.' : null);
  }

  function onTag(v: string) {
    setTag(v);
    const t = v.trim();
    setTagError(
      t === '' ? '필수 입력 항목입니다.' : TAG_PATTERN.test(t) ? null : '영문/숫자 2~5자로 입력하세요.',
    );
  }

  function selectTeam(id: number) {
    if (id === teamId) return;
    // 쿨다운 중에는 원래 팀 말고는 못 고른다 — 고르게 두고 저장에서 막으면
    // 사용자는 이미 바뀐 줄 안다.
    if (locked && id !== profile.favoriteTeamId) {
      setLockedHint(true);
      return;
    }
    setLockedHint(false);
    setTeamId(id);
  }

  function submit() {
    // 응원팀은 30일에 한 번만 바꾼다. 되돌릴 수 없어 저장 직전에 한 번 더 묻는다.
    if (teamChanged) setConfirmOpen(true);
    else void save();
  }

  function save() {
    setConfirmOpen(false);
    setFormError(null);
    startSaving(async () => {
      let imageUrl = profile.profileImageUrl;
      if (file !== null) {
        try {
          const sig = await signProfileImageAction();
          if (sig.kind !== 'ok') throw new Error(sig.kind);
          const resized = await resizeImage(file, AVATAR_MAX_EDGE);
          imageUrl = await uploadToCloudinary(sig.value, resized.blob);
        } catch {
          // 사진을 못 올린 채 프로필만 저장하면 고른 사진이 조용히 사라진다.
          setFormError('저장에 실패했어요. 잠시 후 다시 시도해 주세요.');
          return;
        }
      }

      const r = await saveProfileAction({
        name,
        tag,
        favoriteTeamId: teamId as number,
        profileImageUrl: imageUrl,
      });
      if (r.kind === 'ok') {
        // 네이티브가 돌아온 뒤 회원 정보와 홈 위젯을 새로고침한다.
        goBack();
      } else if (r.kind === 'conflict') {
        setTagError('이미 사용 중인 닉네임입니다.');
      } else if (r.kind === 'unauthorized') {
        // 만료됐다. 로그인으로 보낸다(돌아오면 웹이 다시 로드된다).
        requestNavigate('login');
      } else {
        setFormError('저장에 실패했어요. 잠시 후 다시 시도해 주세요.');
      }
    });
  }

  const team = teams.find((t) => t.id === teamId);
  const avatar = preview ?? profile.profileImageUrl;

  return (
    <>
      <div className="pe-avatar">
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatar} alt="" className="pe-avatar__img" />
        ) : (
          <div className="pe-avatar__img pe-avatar__img--empty" />
        )}
        <label className="pe-avatar__edit" aria-label="사진 수정">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) setFile(f);
              e.target.value = '';
            }}
          />
          ✎
        </label>
      </div>

      <div className="pe-fields">
        <label className="pe-field">
          <span className="pe-field__label">이름</span>
          <input
            className="pe-field__input"
            value={name}
            placeholder="이름을 입력하세요"
            onChange={(e) => onName(e.target.value)}
          />
          {nameError ? <span className="pe-field__error">{nameError}</span> : null}
        </label>
        <label className="pe-field pe-field--tag">
          <span className="pe-field__label">태그</span>
          <input
            className="pe-field__input"
            value={tag}
            placeholder="#태그"
            onChange={(e) => onTag(e.target.value)}
          />
          {tagError ? <span className="pe-field__error">{tagError}</span> : null}
        </label>
      </div>

      <p className="pe-team-current">응원팀 · {team?.name ?? '선택 안 함'}</p>
      <ul className="pe-teams">
        {teams.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              className={`pe-team${t.id === teamId ? ' pe-team--on' : ''}`}
              aria-pressed={t.id === teamId}
              onClick={() => selectTeam(t.id)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.imageUrl} alt="" className="pe-team__logo" />
              <span>{t.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {lockedHint && profile.favoriteTeamChangeAvailableFrom ? (
        <p className="pe-hint" role="status">
          응원팀은 30일에 한 번만 바꿀 수 있어요.{' '}
          {dateLabel(profile.favoriteTeamChangeAvailableFrom)}부터 다시 바꿀 수 있어요.
        </p>
      ) : null}

      {formError ? (
        <p className="account-error" role="alert">
          {formError}
        </p>
      ) : null}
      <div className="withdraw-submit">
        <CommonButton variant="light" disabled={!canSubmit} onClick={submit}>
          완료
        </CommonButton>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="응원팀을 바꿀까요?"
        message={`${team?.name ?? ''}(으)로 바꾸면 30일 동안 다시 바꿀 수 없어요.`}
        confirmLabel="바꾸기"
        pending={saving}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={save}
      />
    </>
  );
}
