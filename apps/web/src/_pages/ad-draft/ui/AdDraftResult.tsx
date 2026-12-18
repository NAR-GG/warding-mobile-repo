'use client';

import { useEffect, useRef, useState } from 'react';

import {
  adDraftReviseDonePayload,
  adDraftRevisePayload,
  adDraftSavePayload,
} from '@/shared/analytics';
import { track } from '@/shared/bridge';

import { PRODUCT_OPTIONS, type Product } from '../config/options';
import { DraftError, reviseDraft, type DraftErrorCode } from '../lib/api';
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

export function AdDraftResult({ initial, product, style, onRestart }: Props) {
  const size = PRODUCT_OPTIONS.find((option) => option.value === product) ?? PRODUCT_OPTIONS[0];
  const [result, setResult] = useState(initial);
  const [final, setFinal] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [typing, setTyping] = useState(false);
  const scrollTimer = useRef<number | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [shareFile, setShareFile] = useState<File | null>(null);
  const [shareChecked, setShareChecked] = useState(false);
  const controller = useRef<AbortController | null>(null);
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
      () => current && setError('이미지를 불러오지 못했어요.'),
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

  async function revise() {
    const instruction = input.trim();
    if (!instruction || busy || left <= 0) return;
    if (FORBIDDEN.test(instruction)) {
      setError('따옴표와 < > \\ 문자는 쓸 수 없어요.');
      return;
    }
    setError(null);
    setBusy(true);
    const revisionNo = result.revisions + 1;
    const sent = adDraftRevisePayload(style, product, revisionNo, instruction);
    track(sent.event, sent.props);
    const current = new AbortController();
    controller.current?.abort();
    controller.current = current;
    try {
      const next = await reviseDraft(result.id, instruction, current.signal);
      setResult(next);
      const done = adDraftReviseDonePayload(style, product, revisionNo, 'success');
      track(done.event, done.props);
      setMessages((before) => [...before, { from: 'user', text: instruction }, { from: 'ai', text: '수정했어요.' }]);
      setInput('');
    } catch (caught) {
      const aborted = caught instanceof DOMException && caught.name === 'AbortError';
      const done = adDraftReviseDonePayload(style, product, revisionNo, aborted ? 'cancel' : 'fail');
      track(done.event, done.props);
      if (aborted) return;
      setError(ERROR_MESSAGE[caught instanceof DraftError ? caught.code : 'failed']);
    } finally {
      if (controller.current === current) setBusy(false);
    }
  }

  function cancel() {
    controller.current?.abort();
    setBusy(false);
  }

  function share() {
    if (!shareFile) {
      setError('이 화면에서는 공유를 지원하지 않아요. 이미지를 길게 눌러 저장해 주세요.');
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
        setError(`공유하지 못했어요(${name}). 이미지를 길게 눌러 저장해 주세요.`);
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
            <p>AI가 수정하는 중이에요</p>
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
        {busy ? <li className="ad-draft__bubble ad-draft__bubble--ai">수정하는 중이에요…</li> : null}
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

      <div className="bottom-action" style={typing ? { display: 'none' } : undefined}>
        <div className="ad-draft__actions">
          <button type="button" className="wd-cbtn wd-cbtn--light bottom-action__button" onClick={onRestart}>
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
