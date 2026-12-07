'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState, useTransition } from 'react';
import type { Team, UserProfile } from 'warding-api';
import { CommonButton, ConfirmDialog } from 'warding-ui';

import { goBack, requestNavigate } from '@/shared/bridge';
import { formatDate, resizeImage, uploadToCloudinary, useUtcOffset } from '@/shared/lib';
import { FadeImg } from '@/shared/ui';

import { saveProfileAction, signProfileImageAction } from '../api/actions';
import { selectTeam as pickTeam } from '../lib/teamSelect';

/** 태그 규칙 — 영문/숫자 2~5자. Dart `ProfileEditViewModel._tagPattern` 과 같다. */
const TAG_PATTERN = /^[A-Za-z0-9]{2,5}$/;

/** 프로필 사진은 512px 로 줄인다(Dart `maxWidth: 512`). */
const AVATAR_MAX_EDGE = 512;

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
  const t = useTranslations('profileEdit');
  const utcOffset = useUtcOffset();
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
    setNameError(v.trim() === '' ? t('required') : null);
  }

  function onTag(v: string) {
    setTag(v);
    const trimmed = v.trim();
    setTagError(
      trimmed === '' ? t('required') : TAG_PATTERN.test(trimmed) ? null : t('tagFormat'),
    );
  }

  function selectTeam(id: number) {
    // 쿨다운 중에는 원래 팀 말고는 못 고른다 — 고르게 두고 저장에서 막으면
    // 사용자는 이미 바뀐 줄 안다.
    const r = pickTeam({ id, currentId: teamId, originalId: profile.favoriteTeamId, locked });
    if (r.kind === 'same') return;
    if (r.kind === 'locked') {
      setLockedHint(true);
      return;
    }
    setLockedHint(false);
    setTeamId(r.teamId);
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
          setFormError(t('saveFailed'));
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
        setTagError(t('duplicate'));
      } else if (r.kind === 'unauthorized') {
        // 만료됐다. 로그인으로 보낸다(돌아오면 웹이 다시 로드된다).
        requestNavigate('login');
      } else {
        setFormError(t('saveFailed'));
      }
    });
  }

  const team = teams.find((x) => x.id === teamId);
  const avatar = preview ?? profile.profileImageUrl;

  return (
    <>
      <div className="pe-avatar">
        {avatar ? (
          // 원격 URL 은 150ms 페이드, 직접 고른 로컬 파일(blob)은 페이드 없음(네이티브 `Image.file`).
          <FadeImg src={avatar} className="pe-avatar__img" fallbackSrc="/images/person.png" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/images/person.png" alt="" className="pe-avatar__img" />
        )}
        <label className="pe-avatar__edit" aria-label={t('editPhoto')}>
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
          {/* photo-edit.svg — 네이티브와 같은 아이콘(20, #5C5F66) */}
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path
              d="M12.4997 6.66634H12.508M9.16634 16.6663H5.83301C5.16997 16.6663 4.53408 16.4029 4.06524 15.9341C3.5964 15.4653 3.33301 14.8294 3.33301 14.1663V5.83301C3.33301 5.16997 3.5964 4.53408 4.06524 4.06524C4.53408 3.5964 5.16997 3.33301 5.83301 3.33301H14.1663C14.8294 3.33301 15.4653 3.5964 15.9341 4.06524C16.4029 4.53408 16.6663 5.16997 16.6663 5.83301V9.16634M3.33301 12.4997L6.66634 9.16635C7.43967 8.42218 8.39301 8.42218 9.16634 9.16635L11.6663 11.6664L12.4997 10.833C12.758 10.5847 13.0363 10.4188 13.3222 10.3363M15.3497 13.008C15.5122 12.8455 15.7051 12.7166 15.9174 12.6286C16.1298 12.5407 16.3573 12.4954 16.5872 12.4954C16.817 12.4954 17.0446 12.5407 17.2569 12.6286C17.4692 12.7166 17.6622 12.8455 17.8247 13.008C17.9872 13.1705 18.1161 13.3634 18.204 13.5758C18.292 13.7881 18.3373 14.0157 18.3373 14.2455C18.3373 14.4753 18.292 14.7029 18.204 14.9152C18.1161 15.1276 17.9872 15.3205 17.8247 15.483L14.9997 18.333H12.4997V15.833L15.3497 13.008Z"
              stroke="#5C5F66"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </label>
      </div>

      <div className="pe-fields">
        <label className="pe-field">
          <span className="pe-field__label">{t('nameLabel')}</span>
          <input
            className={`pe-field__input${nameError ? ' pe-field__input--error' : ''}`}
            value={name}
            placeholder={t('namePlaceholder')}
            onChange={(e) => onName(e.target.value)}
          />
          {nameError ? <span className="pe-field__error">{nameError}</span> : null}
        </label>
        <label className="pe-field pe-field--tag">
          <span className="pe-field__label">{t('tagLabel')}</span>
          <input
            className={`pe-field__input${tagError ? ' pe-field__input--error' : ''}`}
            value={tag}
            placeholder={t('tagPlaceholder')}
            onChange={(e) => onTag(e.target.value)}
          />
          {tagError ? <span className="pe-field__error">{tagError}</span> : null}
        </label>
      </div>

      <div className="pe-cheer">
        <div className="pe-cheer__text">
          <p className="pe-cheer__title">{t('cheerSetting')}</p>
          <p className="pe-cheer__desc">{t('cheerDesc1')}</p>
          <p className="pe-cheer__desc">{t('cheerDesc2')}</p>
        </div>
        <div className="pe-cheer__logo">
          {team?.imageUrl ? (
            <FadeImg src={team.imageUrl} />
          ) : (
            <span />
          )}
        </div>
      </div>

      <ul className="pe-teams">
        {teams.map((tm) => (
          <li key={tm.id}>
            <button
              type="button"
              className={`pe-team${tm.id === teamId ? ' pe-team--on' : ''}`}
              aria-pressed={tm.id === teamId}
              onClick={() => selectTeam(tm.id)}
            >
              <span className="pe-team__who">
                {tm.imageUrl ? (
                  <FadeImg src={tm.imageUrl} className="pe-team__logo" />
                ) : (
                  <span className="pe-team__logo" />
                )}
                <span className="pe-team__name">{tm.name}</span>
              </span>
              <span className="pe-team__heart">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tm.id === teamId ? '/icons/heart.svg' : '/icons/heart-empty.svg'}
                  alt=""
                />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {/* 쿨다운 중 다른 팀을 누르면 네이티브처럼 확인 한 개짜리 팝업으로 알린다. */}
      <ConfirmDialog
        open={lockedHint && profile.favoriteTeamChangeAvailableFrom !== null}
        hideCancel
        title={t('lockedTitle')}
        message={
          profile.favoriteTeamChangeAvailableFrom
            ? t('lockedBody', { date: formatDate(profile.favoriteTeamChangeAvailableFrom, utcOffset) })
            : ''
        }
        onCancel={() => setLockedHint(false)}
        onConfirm={() => setLockedHint(false)}
      />

      {formError ? (
        <p className="account-error" role="alert">
          {formError}
        </p>
      ) : null}
      <div className="pe-bottom">
        <CommonButton variant="light" disabled={!canSubmit} onClick={submit}>
          {t('done')}
        </CommonButton>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={t('confirmTitle')}
        message={t('confirmMessage', { team: team?.name ?? '' })}
        confirmLabel={t('confirmButton')}
        pending={saving}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={save}
      />
    </>
  );
}
