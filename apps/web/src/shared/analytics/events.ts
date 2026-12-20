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

export type AdDraftOutcome = 'success' | 'fail' | 'cancel';

/** 'AI 광고 만들기' 버튼. 광고 안내(`/ad-guide`)와 응원 광고(`/cheer-ad`) 두 곳에 있다. */
export function adMakeClickPayload(from: typeof P.adGuide | typeof P.cheerAd): TrackPayload {
  return { event: E.adMakeClick, props: { [K.locationPage]: from } };
}

export function adDraftGeneratePayload(
  style: string,
  product: string,
  hasDate: boolean,
  hasNote: boolean,
): TrackPayload {
  return {
    event: E.adDraftGenerate,
    props: {
      [K.locationPage]: P.adDraft,
      [K.adStyle]: style,
      [K.adProduct]: product,
      [K.hasDate]: hasDate,
      [K.hasNote]: hasNote,
    },
  };
}

export function adDraftGenerateDonePayload(style: string, product: string, result: AdDraftOutcome): TrackPayload {
  return {
    event: E.adDraftGenerateDone,
    props: { [K.locationPage]: P.adDraft, [K.adStyle]: style, [K.adProduct]: product, [K.result]: result },
  };
}

export function adDraftRevisePayload(
  style: string,
  product: string,
  revisionNo: number,
  instruction: string,
): TrackPayload {
  return {
    event: E.adDraftRevise,
    props: {
      [K.locationPage]: P.adDraft,
      [K.adStyle]: style,
      [K.adProduct]: product,
      [K.revisionNo]: revisionNo,
      [K.instruction]: instruction,
    },
  };
}

export function adDraftReviseDonePayload(
  style: string,
  product: string,
  revisionNo: number,
  result: AdDraftOutcome,
): TrackPayload {
  return {
    event: E.adDraftReviseDone,
    props: {
      [K.locationPage]: P.adDraft,
      [K.adStyle]: style,
      [K.adProduct]: product,
      [K.revisionNo]: revisionNo,
      [K.result]: result,
    },
  };
}

export function adDraftSavePayload(style: string, product: string, revisionCount: number): TrackPayload {
  return {
    event: E.adDraftSave,
    props: { [K.locationPage]: P.adDraft, [K.adStyle]: style, [K.adProduct]: product, [K.revisionCount]: revisionCount },
  };
}
