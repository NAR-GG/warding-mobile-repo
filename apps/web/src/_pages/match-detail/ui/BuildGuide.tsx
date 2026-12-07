'use client';

import type { PointerEvent } from 'react';
import { createPortal } from 'react-dom';

/**
 * 룬·아이템 탭 시 뜨는 가이드(이름+설명) 카드 — 네이티브 `match_detail_build_guide.dart`.
 *
 * 카드는 탭한 칸 바로 아래(4)에 붙고, 배경 전체를 덮는 투명 배리어를 같이 깔아 바깥을
 * 건드리면 닫힌다. 스크롤을 따라가도록 문서 좌표로 둔다(Dart 의 CompositedTransformFollower).
 * 열기는 터치다운이다 — 스와이프 가능한 영역 안이라 탭업을 기다리면 한 박자 늦는다.
 */
export type Guide = { name: string; description: string; top: number; left: number; right: number; alignRight: boolean };

/** 카드 최대 폭(시안 166). 화면 밖 판정에도 쓴다. */
const MAX_WIDTH = 166;

/**
 * 설명이 없으면 null(열지 않는다). [flip] 이면 카드를 오른쪽 끝에 맞춰 왼쪽으로 펼쳐도
 * 되는 칸이다 — 아이템은 카드(최대 166)를 아이콘 왼쪽 끝에서 펼쳤을 때 화면을 넘으면
 * 뒤집는다(퀘스트·장신구 칸). 룬은 항상 오른쪽으로 펼친다.
 */
export function openGuide(e: PointerEvent<HTMLElement>, name: string, description: string | null, flip: boolean): Guide | null {
  if (!description) return null;
  const rect = e.currentTarget.getBoundingClientRect();
  const width = document.documentElement.clientWidth;
  const scale = Math.min(Math.max(width, 320), 430) / 375;
  const alignRight = flip && rect.left + MAX_WIDTH * scale > width;
  return {
    name,
    description,
    top: rect.bottom + window.scrollY,
    left: rect.left + window.scrollX,
    right: width - rect.right,
    alignRight,
  };
}

export function GuideLayer({ guide, onClose }: { guide: Guide | null; onClose: () => void }) {
  if (guide === null || typeof document === 'undefined') return null;
  const pos = guide.alignRight ? { right: guide.right } : { left: guide.left };
  return createPortal(
    <>
      <div className="mdb-guide__barrier" onPointerDown={onClose} />
      <div className="mdb-guide" style={{ top: guide.top, ...pos }}>
        <p className="mdb-guide__name">{guide.name}</p>
        <p className="mdb-guide__desc">{guide.description}</p>
      </div>
    </>,
    document.body,
  );
}
