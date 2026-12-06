import type { MyReviewItem } from 'warding-api';

import { DEFAULT_UTC_OFFSET_MINUTES, formatDate } from '@/shared/lib';

/**
 * 작성일 기준 `YYYY.MM.DD` 로 묶는다 — Flutter
 * `my_review_ui_state.dart` 의 `groupByCreatedDate` 와 같다.
 *
 * **삽입 순서(최신 우선)를 유지한다.** JS `Map` 도 Dart `LinkedHashMap` 과
 * 같이 넣은 순서를 지키므로 정렬을 따로 하지 않는다 — 서버가 이미 최신순으로
 * 준다.
 *
 * 작성일이 없으면 `-` 로 묶는다(Dart 와 같은 키).
 */
export function groupByDate(
  items: MyReviewItem[],
  offsetMinutes: number = DEFAULT_UTC_OFFSET_MINUTES,
): Map<string, MyReviewItem[]> {
  const map = new Map<string, MyReviewItem[]>();
  for (const item of items) {
    const key = dateKey(item.createdAt, offsetMinutes);
    const bucket = map.get(key);
    if (bucket === undefined) map.set(key, [item]);
    else bucket.push(item);
  }
  return map;
}

/** `YYYY.MM.DD` — 기기 시간대(`offsetMinutes`, 기본 KST) 기준. 작성일이 없으면 `-`. */
export function dateKey(createdAt: Date | null, offsetMinutes: number = DEFAULT_UTC_OFFSET_MINUTES): string {
  if (createdAt === null) return '-';
  return formatDate(createdAt, offsetMinutes);
}
