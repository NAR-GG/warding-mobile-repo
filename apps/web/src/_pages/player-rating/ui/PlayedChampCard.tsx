import { useTranslations } from 'next-intl';
import type { RatingPlayerDetail } from 'warding-api';
import { FadeImg } from 'warding-ui';

import {
  championLoadingUrl,
  cloudinaryScaled,
  laneIconPath,
  positionLabel,
} from '@/shared/lib';

/**
 * '플레이한 챔프' 카드 — Flutter `features/player_rating/presentation/
 * widgets/played_champ_card.dart` 의 웹 구현.
 *
 * 수치는 Dart 와 맞춘다 — 카드 높이 101 · radius 10 · 좌우 여백 10,
 * 선수 사진 62 · radius 8, 이름 18/w600, 포지션 16/w600 + 라인 아이콘 14,
 * KDA 라벨/값, 콘텐츠는 **하단 정렬**(패딩 좌 8 · 우 7 · 아래 10).
 *
 * **배경은 챔피언 세로 로딩 아트다**(`championLoadingUrl`, 308×560, 챔피언 단독).
 * 예전에는 가로 스플래시를 잘라 썼는데, 자야·라칸 기본 스플래시가 같은 그림이라
 * 자야 카드에 라칸이 보였다. 그 위에 어두운 세로 그라데이션을 덧대 글자가 읽히게
 * 한다(`narPlayedChampOverlay`, stops 0/0.45/1).
 *
 * 이미지를 카드보다 6px 씩 크게 그린다(overscan). 서브픽셀 반올림으로 가장자리에
 * 카드 배경이 얇은 선으로 비치는 것을 막는다 — Dart 주석 그대로다.
 */
export function PlayedChampCard({ player }: { player: RatingPlayerDetail }) {
  const t = useTranslations('playerRating');
  const splash = championLoadingUrl(player.championName);
  const position = positionLabel(player.role, t);
  const lane = laneIconPath(player.role);

  return (
    <section className="champ-card">
      {splash !== null ? (
        // eslint-disable-next-line @next/next/no-img-element
        <FadeImg className="champ-card__splash" src={splash} alt="" aria-hidden="true" />
      ) : null}
      <span className="champ-card__overlay" aria-hidden="true" />

      <div className="champ-card__content">
        <div className="champ-card__left">
          {player.playerImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <FadeImg
              className="champ-card__photo"
              src={cloudinaryScaled(player.playerImageUrl, 124)}
              alt=""
              aria-hidden="true"
            />
          ) : (
            // 사진이 없어도 자리를 비운다 — Dart 도 빈 SizedBox 를 둔다
            // (레이아웃이 흔들리지 않게).
            <span className="champ-card__photo champ-card__photo--empty" />
          )}

          <div className="champ-card__text">
            <strong className="champ-card__name">{player.playerName}</strong>
            <span className="champ-card__pos">
              {lane !== null ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="champ-card__lane" src={lane} alt="" aria-hidden="true" />
              ) : (
                <span className="champ-card__lane champ-card__lane--empty" />
              )}
              {position}
            </span>
          </div>
        </div>

        <div className="champ-card__kda">
          <span className="champ-card__kda-label">{t('kda')}</span>
          <strong className="champ-card__kda-value">
            {player.kills}/{player.deaths}/{player.assists}
          </strong>
        </div>
      </div>
    </section>
  );
}
