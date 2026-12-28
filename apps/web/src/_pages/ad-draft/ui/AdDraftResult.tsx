'use client';

import { useEffect, useReducer, useRef, useState } from 'react';

import {
  adDraftReviseDonePayload,
  adDraftRevisePayload,
  adDraftSavePayload,
} from '@/shared/analytics';
import { track } from '@/shared/bridge';

import { PRODUCT_OPTIONS, type Product } from '../config/options';
import { DraftError, reviseDraft, waitForDraft, type DraftErrorCode, type DraftPhase } from '../lib/api';
import { initialRevisionState, isRevising, revisionReducer, type RevisingStatus } from '../lib/revisionMachine';
import { cropToJpeg } from '../lib/crop';
import type { DraftResult } from '../lib/types';

const ERROR_MESSAGE: Record<DraftErrorCode, string> = {
  rate_limited: '요청이 많아요. 잠시 후 다시 시도해 주세요.',
  failed: '수정하지 못했어요. 수정 횟수는 쓰이지 않았어요. 다시 시도해 주세요.',
  timeout: '시간이 오래 걸리고 있어요. 수정 횟수는 쓰이지 않았어요.',
  network: '연결이 불안정해요. 수정 횟수는 쓰이지 않았어요.',
  revision_limit: '수정은 3번까지 할 수 있어요.',
  busy: '이전 수정이 아직 처리 중이에요. 잠시 후 다시 시도해 주세요.',
  daily_limit: '요청이 많아요. 잠시 후 다시 시도해 주세요.',
};

const FORBIDDEN = /["“”<>\\]/;

type Props = {
  initial: DraftResult;
  product: Product;
  style: string;
  onRestart: () => void;
};

type Message = { from: 'user' | 'ai'; text: string };

/** 진행 중인 단계마다 사용자에게 줄 설명이 다르다(`Loading` 하나로 뭉치지 않는다). */
const STATUS_TEXT: Record<RevisingStatus, string> = {
  sending: '수정 요청을 보내는 중이에요',
  generating: 'AI가 이미지를 고치는 중이에요',
  reconnecting: '연결이 불안정해요. 결과를 다시 확인하는 중이에요',
};

export function AdDraftResult({ initial, product, style, onRestart }: Props) {
  const size = PRODUCT_OPTIONS.find((option) => option.value === product) ?? PRODUCT_OPTIONS[0];
  const [result, setResult] = useState(initial);
  const [final, setFinal] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [revision, dispatch] = useReducer(revisionReducer, initialRevisionState);
  const [typing, setTyping] = useState(false);
  const scrollTimer = useRef<number | undefined>(undefined);
  // 수정 요청과 무관한 안내(이미지 불러오기·공유 실패, 입력 검증). 수정 요청의 실패는 `revision.error` 가 맡는다.
  const [notice, setNotice] = useState<string | null>(null);
  const [shareFile, setShareFile] = useState<File | null>(null);
  const [shareChecked, setShareChecked] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const progress = isRevising(revision.status) ? STATUS_TEXT[revision.status] : null;
  const busy = progress !== null;
  const error = revision.error ? ERROR_MESSAGE[revision.error] : notice;
  const left = result.maxRevisions - result.revisions;
  const fileName = `warding-ad-${product}.jpg`;

  useEffect(() => {
    return () => controller.current?.abort();
  }, []);

  useEffect(() => {
    let current = true;
    setFinal(null);
    cropToJpeg(result.image, size.width, size.height).then(
      (url) => current && setFinal(url),
      () => current && setNotice('이미지를 불러오지 못했어요.'),
    );
    return () => {
      current = false;
    };
  }, [result.image, size.width, size.height]);

  useEffect(() => {
    setShareFile(null);
    setShareChecked(false);
    if (!final) return;
    if (typeof navigator.canShare !== 'function' || typeof navigator.share !== 'function') {
      setShareChecked(true);
      return;
    }
    let current = true;
    fetch(final)
      .then((response) => response.blob())
      .then((blob) => {
        const file = new File([blob], fileName, { type: 'image/jpeg' });
        if (current && navigator.canShare({ files: [file] })) setShareFile(file);
      })
      .catch(() => undefined)
      .finally(() => {
        if (current) setShareChecked(true);
      });
    return () => {
      current = false;
    };
  }, [final, fileName]);

  function applyResult(next: DraftResult, instruction: string) {
    setResult(next);
    setMessages((before) => [...before, { from: 'user', text: instruction }, { from: 'ai', text: '수정했어요.' }]);
    setInput('');
  }

  const onPhase = (phase: DraftPhase) => dispatch({ type: phase === 'reconnecting' ? 'SERVER_FLAKY' : 'SERVER_OK' });

  function fail(caught: unknown, instruction: string, revisionNo: number) {
    const code = caught instanceof DraftError ? caught.code : 'failed';
    // 작업 번호가 있으면 서버는 요청을 받은 것이다 — 요청을 다시 보내지 않고(수정 횟수를 또 쓰지 않고) 결과 확인만 이어 간다.
    const jobId = caught instanceof DraftError ? caught.jobId : undefined;
    dispatch({ type: 'FAILED', code, resume: jobId ? { jobId, instruction, revisionNo } : undefined });
  }

  async function revise() {
    const instruction = input.trim();
    if (!instruction || busy || left <= 0) return;
    if (FORBIDDEN.test(instruction)) {
      setNotice('따옴표와 < > \\ 문자는 쓸 수 없어요.');
      return;
    }
    setNotice(null);
    dispatch({ type: 'SUBMIT' });
    const revisionNo = result.revisions + 1;
    const sent = adDraftRevisePayload(style, product, revisionNo, instruction);
    track(sent.event, sent.props);
    const current = new AbortController();
    controller.current?.abort();
    controller.current = current;
    try {
      // 수정 요청(POST)은 멱등하지 않아 자동으로 다시 보내지 않는다. 결과 조회(GET)만 일시 오류를 견딘다.
      const next = await reviseDraft(result.id, instruction, current.signal, onPhase);
      applyResult(next, instruction);
      dispatch({ type: 'SUCCEEDED' });
      const done = adDraftReviseDonePayload(style, product, revisionNo, 'success');
      track(done.event, done.props);
    } catch (caught) {
      const aborted = caught instanceof DOMException && caught.name === 'AbortError';
      const done = adDraftReviseDonePayload(style, product, revisionNo, aborted ? 'cancel' : 'fail');
      track(done.event, done.props);
      if (aborted) return;
      fail(caught, instruction, revisionNo);
    }
  }

  /** 새 요청 없이 같은 작업의 결과만 다시 확인한다(수정 횟수를 쓰지 않는다). */
  async function resume() {
    const target = revision.resume;
    if (!target || revision.status !== 'failed') return;
    const { jobId, instruction, revisionNo } = target;
    dispatch({ type: 'RESUME' });
    const current = new AbortController();
    controller.current?.abort();
    controller.current = current;
    try {
      const next = await waitForDraft(jobId, current.signal, onPhase);
      applyResult(next, instruction);
      dispatch({ type: 'SUCCEEDED' });
      const done = adDraftReviseDonePayload(style, product, revisionNo, 'success');
      track(done.event, done.props);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === 'AbortError') return;
      fail(caught, instruction, revisionNo);
    }
  }

  function cancel() {
    controller.current?.abort();
    dispatch({ type: 'CANCEL' });
  }

  function share() {
    if (!shareFile) {
      setNotice('이 화면에서는 공유를 지원하지 않아요. 이미지를 길게 눌러 저장해 주세요.');
      return;
    }
    navigator.share({ files: [shareFile] }).then(
      () => {
        const saved = adDraftSavePayload(style, product, result.revisions);
        track(saved.event, saved.props);
      },
      (caught: unknown) => {
        const name = caught instanceof DOMException ? caught.name : 'unknown';
        if (name === 'AbortError') return;
        setNotice(`공유하지 못했어요(${name}). 이미지를 길게 눌러 저장해 주세요.`);
      },
    );
  }

  return (
    <div className="ad-draft__result-view">
      <h1 className="ad-draft__title">광고 이미지가 완성됐어요</h1>
      <button type="button" className="ad-draft__ghost ad-draft__share" onClick={share} disabled={!final || !shareChecked}>
        공유하기
      </button>

      <div className="ad-draft__poster" style={{ aspectRatio: `${size.width} / ${size.height}` }}>
        <img src={final ?? result.image} alt="완성된 광고 이미지" />
        {busy ? (
          <div className="ad-draft__poster-busy" role="status">
            <div className="ad-draft__spinner" aria-hidden="true" />
            <p>{progress}</p>
            <button type="button" className="ad-draft__ghost" onClick={cancel}>
              취소
            </button>
          </div>
        ) : null}
      </div>
      <p className="ad-draft__hint">저장이 안 되면 이미지를 길게 눌러 저장해 주세요. 저장한 이미지를 광고 신청서에 올리면 돼요.</p>

      <ul className="ad-draft__chat" aria-live="polite">
        <li className="ad-draft__bubble ad-draft__bubble--ai">고치고 싶은 부분을 채팅으로 알려 주세요. 수정은 {result.maxRevisions}번까지 할 수 있어요.</li>
        {messages.map((message, index) => (
          <li key={index} className={`ad-draft__bubble ad-draft__bubble--${message.from}`}>
            {message.text}
          </li>
        ))}
        {busy ? <li className="ad-draft__bubble ad-draft__bubble--ai">{progress}…</li> : null}
      </ul>

      <form
        className="ad-draft__composer"
        onSubmit={(event) => {
          event.preventDefault();
          void revise();
        }}
      >
        <input
          className="ad-draft__composer-input"
          value={input}
          maxLength={100}
          disabled={busy || left <= 0}
          placeholder={left > 0 ? '예: 제목을 더 크게 해 주세요' : '수정 횟수를 모두 썼어요'}
          aria-label="수정 요청"
          enterKeyHint="send"
          onChange={(event) => setInput(event.target.value)}
          onFocus={(event) => {
            setTyping(true);
            const field = event.currentTarget;
            window.clearTimeout(scrollTimer.current);
            scrollTimer.current = window.setTimeout(
              () => field.scrollIntoView({ block: 'center', behavior: 'smooth' }),
              300,
            );
          }}
          onBlur={() => {
            window.clearTimeout(scrollTimer.current);
            setTyping(false);
          }}
        />
        <button type="submit" className="ad-draft__send" aria-label="보내기" disabled={busy || left <= 0 || !input.trim()}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 19V5M5 12l7-7 7 7" />
          </svg>
        </button>
      </form>
      <p className="ad-draft__remain">남은 수정 {left}회 / 총 {result.maxRevisions}회</p>
      {error ? (
        <p className="ad-draft__error" role="alert">
          {error}
        </p>
      ) : null}
      {revision.status === 'failed' && revision.resume ? (
        <button type="button" className="ad-draft__ghost" onClick={() => void resume()}>
          결과 다시 확인하기
        </button>
      ) : null}

      <div className="bottom-action" style={typing ? { display: 'none' } : undefined}>
        <div className="ad-draft__actions">
          <button type="button" className="wd-cbtn wd-cbtn--dark bottom-action__button" onClick={onRestart}>
            처음부터 다시
          </button>
          {final ? (
            <a
              className="wd-cbtn wd-cbtn--primary bottom-action__button"
              href={final}
              download={fileName}
              onClick={(event) => {
                if (shareFile) {
                  event.preventDefault();
                  share();
                  return;
                }
                const saved = adDraftSavePayload(style, product, result.revisions);
                track(saved.event, saved.props);
              }}
            >
              이미지 저장
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
