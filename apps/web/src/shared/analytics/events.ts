import {
  ANALYTICS_EVENT as E,
  ANALYTICS_PAGE as P,
  ANALYTICS_PROP as K,
  type AnalyticsEventName,
  type TrackProps,
} from '@/shared/bridge';

export const AnalyticsSection = {
  allList: 'all_list',
} as const;

export const AnalyticsValue = {
  player: 'player',
  team: 'team',
} as const;

export type TrackPayload = { event: AnalyticsEventName; props: TrackProps };

export function postCardClickPayload(postId: number, position: number): TrackPayload {
  return {
    event: E.postCardClick,
    props: {
      [K.locationPage]: P.community,
      [K.postId]: postId,
      [K.position]: position,
    },
  };
}

export function playerSubscribePayload(
  playerId: number,
  isOn: boolean,
  alarmStart: boolean,
  alarmEnd: boolean,
): TrackPayload {
  return {
    event: E.subscribeButtonClick,
    props: {
      [K.locationPage]: P.playerDetail,
      [K.targetType]: AnalyticsValue.player,
      [K.playerId]: playerId,
      [K.isOn]: isOn,
      ...(isOn ? { [K.alarmStart]: alarmStart, [K.alarmEnd]: alarmEnd } : {}),
    },
  };
}

export function settingsSubscribePayload(
  target: { type: 'player'; playerId: number } | { type: 'team'; teamId: number },
  isOn: boolean,
): TrackPayload {
  return {
    event: E.subscribeButtonClick,
    props: {
      [K.locationPage]: P.subscriptionSettings,
      [K.locationSection]: AnalyticsSection.allList,
      [K.targetType]: target.type === 'player' ? AnalyticsValue.player : AnalyticsValue.team,
      ...(target.type === 'player'
        ? { [K.playerId]: target.playerId }
        : { [K.teamId]: target.teamId }),
      [K.isOn]: isOn,
    },
  };
}

export function reviewSubmitPayload(
  playerId: number,
  ratingScore: number,
  setNo: number | null,
  comment: string,
): TrackPayload {
  return {
    event: E.reviewSubmitButtonClick,
    props: {
      [K.locationPage]: P.playerRating,
      [K.playerId]: playerId,
      [K.ratingScore]: Math.round(ratingScore),
      ...(setNo === null ? {} : { [K.setNo]: setNo }),
      ...(comment.length > 0 ? { [K.commentLength]: comment.length } : {}),
    },
  };
}
