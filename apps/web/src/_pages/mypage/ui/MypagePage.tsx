import type { ReactNode } from 'react';
import {
  API_HOST,
  fetchMyProfile,
  fetchMyRatings,
  fetchOnboardingTeams,
  fetchQuietHours,
} from 'warding-api/server';

import { readAuthToken } from '@/shared/auth/index.server';
import { resolveImageUrl } from '@/shared/lib';
import { WebLink } from '@/shared/ui';

import { AppInfo } from './AppInfo';
import { GuestLock } from './GuestLock';
import { NativeRow } from './NativeRow';
import { QuietHoursSection } from './QuietHoursSection';
import { TeamBanner } from './TeamBanner';

const SERVICE_FORM =
  'https://docs.google.com/forms/d/e/1FAIpQLSf66NkvON3YrFR0n_CSbnzyjXlEEfO8eiIc9W_2TBYulvihMA/viewform';
const WEB = 'https://nar.kr';

/**
 * 마이페이지 — 스물세 번째 웹뷰 전환 화면. 하단 네비 '마이페이지' 탭의 본문이다.
 *
 * 프로필·응원팀·리뷰 건수를 **서버에서 한 번에** 받아 SSR 로 그린다(네이티브는
 * 순차 로딩이라 닉네임이 먼저 뜬다). 사용자마다 달라 캐시하지 않는다.
 * 비회원은 본문을 흐리게 가리고 로그인 버튼을 얹는다(Dart `GuestLockOverlay`).
 *
 * **새 브리지 메시지가 없다.** 하위 화면은 같은 웹의 `WebLink`, 사용 가이드·로그인만
 * 기존 `navigate` 로 네이티브를 연다. 하단 네비는 이 화면이 그리지 않는다 — 탭
 * 셸이 네이티브에서 얹는다(`WebViewTabScreen`).
 */
export async function MypagePage() {
  const token = await readAuthToken();
  const guest = token === null;
  const opts = { token: token ?? undefined, cache: 'no-store' as const };

  const [profile, teams, ratings, quiet] = guest
    ? [null, null, null, null]
    : await Promise.all([
        fetchMyProfile(opts),
        fetchOnboardingTeams({ revalidate: 3600 }),
        fetchMyRatings({ page: 0, size: 1 }, opts),
        fetchQuietHours(opts),
      ]);

  const me = profile?.ok ? profile.value : null;
  const team =
    me?.favoriteTeamId != null && teams?.ok
      ? (teams.value.find((t) => t.id === me.favoriteTeamId) ?? null)
      : null;
  const reviewCount = ratings?.ok ? ratings.value.totalElements : null;
  const avatar = resolveImageUrl(me?.profileImageUrl ?? null, API_HOST);
  const teamLogo = team === null ? null : resolveImageUrl(team.imageUrl, API_HOST);

  return (
    <div className="mpg-root">
      <header className="mpg-header">
        <h1>마이 페이지</h1>
      </header>

      <div className={guest ? 'mpg-body mpg-body--guest' : 'mpg-body'} aria-hidden={guest || undefined}>
        <section className="mpg-profile">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="mpg-avatar" src={avatar} alt="" width={59} height={59} />
          ) : (
            <span className="mpg-avatar mpg-avatar--empty" aria-hidden="true" />
          )}
          <div className="mpg-profile__text">
            <div className="mpg-profile__name">
              <span className="mpg-profile__nick">
                {me === null || me.nickname === '' ? '닉네임' : me.nickname}
              </span>
              {teamLogo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="mpg-team" src={teamLogo} alt="" width={23} height={23} />
              ) : (
                <span className="mpg-team mpg-team--empty" aria-hidden="true" />
              )}
            </div>
            <span className="mpg-profile__email">{me?.email ?? ''}</span>
          </div>
          <WebLink href="/profile-edit" className="mpg-profile__edit">
            프로필 수정
          </WebLink>
        </section>

        {guest ? null : <TeamBanner />}

        <Section label="내 활동">
          <LinkRow href="/my-review" title="내 리뷰/평점" count={reviewCount} />
          <LinkRow href="/my-activity/posts" title="내가 쓴 글" />
          <LinkRow href="/my-activity/comments" title="내가 쓴 댓글" />
          <LinkRow href="/my-activity/scraps" title="스크랩" />
        </Section>

        <Section label="화면 설정">
          <LinkRow href="/my-subscription-setting" title="마이 구독" />
          <LinkRow href="/match-list-setting" title="경기 리스트" />
          <LinkRow href="/calendar-setting" title="캘린더" />
        </Section>

        <QuietHoursSection initial={quiet?.ok ? quiet.value : null} />

        <Section label="고객 지원">
          <LinkRow href="/notice" title="공지사항" />
          <NativeRow route="guide" title="와딩 사용가이드" />
          <ExternalRow href={SERVICE_FORM} title="고객센터/문의" />
          <LinkRow href="/ad-guide" title="광고 안내" />
          <LinkRow href="/account-setting" title="계정" />
          <ExternalRow href={`${WEB}/terms`} title="이용약관" />
          <ExternalRow href={`${WEB}/privacy`} title="개인정보처리방침" />
          <ExternalRow
            href={`${WEB}/`}
            title="나르지지 웹사이트"
            description="선수 스탯부터 상세 경기 데이터까지, 한눈에 분석해 보세요"
          />
        </Section>

        <AppInfo />
      </div>

      {guest ? <GuestLock /> : null}
    </div>
  );
}

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="mpg-section">
      <h2 className="mpg-label">{label}</h2>
      <div className="mpg-card">{children}</div>
    </section>
  );
}

function RowBody({ title, count, description }: { title: string; count?: number | null; description?: string }) {
  return (
    <>
      <span className="mpg-row__main">
        <span className="mpg-row__title">{title}</span>
        {description ? <span className="mpg-row__desc">{description}</span> : null}
      </span>
      {count != null ? <span className="mpg-row__count">{count}건</span> : null}
      <span className="mpg-chevron" aria-hidden="true">
        ›
      </span>
    </>
  );
}

/** 같은 웹 안의 화면 — 웹 깊이를 기록해 뒤로가기가 웹뷰를 닫지 않게 한다. */
function LinkRow({ href, title, count }: { href: string; title: string; count?: number | null }) {
  return (
    <WebLink href={href} className="mpg-row">
      <RowBody title={title} count={count} />
    </WebLink>
  );
}

/** 바깥 주소 — 웹뷰 래퍼가 우리 호스트가 아니면 외부 브라우저로 연다. */
function ExternalRow({ href, title, description }: { href: string; title: string; description?: string }) {
  return (
    <a href={href} className="mpg-row">
      <RowBody title={title} description={description} />
    </a>
  );
}
