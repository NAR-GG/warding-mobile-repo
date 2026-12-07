// 클라이언트·서버 공용 공개 API — 타입과 순수 함수만.
export type {
  FinishedSoloPlayer,
  LiveSoloPlayer,
  PlayerSubscription,
  SoloRankSnapshot,
} from './types';
export {
  overseasRegion,
  toPlayerSubscription,
  toPlayerSubscriptions,
  toSoloRankSnapshot,
} from './mappers';
