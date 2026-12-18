'use client';

import { useEffect, useRef, useState } from 'react';

import {
  AI_API_URL,
  PRODUCT_OPTIONS,
  STYLE_OPTIONS,
  type Product,
  type Style,
} from '../config/options';
import { adDraftGenerateDonePayload, adDraftGeneratePayload } from '@/shared/analytics';
import { track } from '@/shared/bridge';

import { DraftError, generateDraft, type DraftErrorCode } from '../lib/api';
import { shrinkPhoto } from '../lib/photo';
import type { DraftResult } from '../lib/types';

import { AdDraftResult } from './AdDraftResult';

const ERROR_MESSAGE: Record<DraftErrorCode, string> = {
  rate_limited: '요청이 많아요. 잠시 후 다시 시도해 주세요.',
  failed: '시안을 만들지 못했어요. 잠시 후 다시 시도해 주세요.',
  timeout: '시간이 오래 걸리고 있어요. 잠시 후 다시 시도해 주세요.',
  network: '연결이 불안정해요. 잠시 후 다시 시도해 주세요.',
  revision_limit: '시안을 만들지 못했어요. 잠시 후 다시 시도해 주세요.',
  busy: '서버가 바빠요. 잠시 후 다시 시도해 주세요.',
  daily_limit: 'AI 광고는 하루에 한 장 만들 수 있어요. 만든 지 24시간이 지나면 다시 이용해 주세요.',
};

const DEFAULT_HEADLINE = 'HAPPY BIRTHDAY';

type ChoiceProps<T extends string> = {
  label: string;
  options: readonly { value: T; label: string; size?: string }[];
  value: T;
  onChange: (value: T) => void;
};

function Choice<T extends string>({ label, options, value, onChange }: ChoiceProps<T>) {
  return (
    <fieldset className="ad-draft__field">
      <legend>{label}</legend>
      <div className="ad-draft__choices">
        {options.map((option) => (
          <label key={option.value} className="ad-draft__choice" data-checked={option.value === value}>
            <input
              type="radio"
              name={label}
              className="ad-draft__sr"
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
            {option.size ? <small>{option.size}</small> : null}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function AdDraftFlow() {
  const [started, setStarted] = useState<{ result: DraftResult; product: Product } | null>(null);
  const [style, setStyle] = useState<Style>('y2k');
  const [product, setProduct] = useState<Product>('popup');
  const [photo, setPhoto] = useState<string | null>(null);
  const [headline, setHeadline] = useState('');
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);


  if (started) {
    return <AdDraftResult initial={started.result} product={started.product} style={style} onRestart={() => setStarted(null)} />;
  }

  async function choosePhoto(file: File) {
    setError(null);
    try {
      setPhoto(await shrinkPhoto(file));
    } catch {
      setError('사진을 불러오지 못했어요. 다른 사진으로 시도해 주세요.');
    }
  }

  async function makeWithAi() {
    if (!photo) {
      setError('선수 사진을 먼저 올려 주세요.');
      return;
    }
    setError(null);
    setLoading(true);
    const sent = adDraftGeneratePayload(style, product, date.trim() !== '', note.trim() !== '');
    track(sent.event, sent.props);
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    try {
      const result = await generateDraft(
        {
          style,
          product,
          texts: {
            headline: headline.trim() || DEFAULT_HEADLINE,
            date: date.trim() || undefined,
            note: note.trim() || undefined,
          },
          photo,
        },
        current.signal,
      );
      const done = adDraftGenerateDonePayload(style, product, 'success');
      track(done.event, done.props);
      setStarted({ result, product });
    } catch (caught) {
      const aborted = caught instanceof DOMException && caught.name === 'AbortError';
      const done = adDraftGenerateDonePayload(style, product, aborted ? 'cancel' : 'fail');
      track(done.event, done.props);
      if (aborted) return;
      setError(ERROR_MESSAGE[caught instanceof DraftError ? caught.code : 'failed']);
    } finally {
      if (controller.current === current) setLoading(false);
    }
  }

  function cancel() {
    controller.current?.abort();
    setLoading(false);
  }

  if (!AI_API_URL) {
    return <p className="ad-draft__notice">AI 광고 만들기는 아직 준비 중이에요.</p>;
  }

  if (loading) {
    return (
      <div className="ad-draft__loading" role="status">
        <div className="ad-draft__spinner" aria-hidden="true" />
        <p>AI가 광고 이미지를 만드는 중이에요</p>
        <small>보통 10~20초 걸려요</small>
        <button type="button" className="ad-draft__ghost" onClick={cancel}>
          취소
        </button>
      </div>
    );
  }

  return (
    <form
      className="ad-draft__form"
      onFocus={(event) => {
        const field = event.target;
        if (!(field instanceof HTMLInputElement) || field.type !== 'text') return;
        window.setTimeout(() => field.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300);
      }}
      onSubmit={(event) => {
        event.preventDefault();
        void makeWithAi();
      }}
    >
      <h1 className="ad-draft__title">
        기념 광고 이미지를
        <br />
        만들어 보세요
      </h1>
      <p className="ad-draft__sub">선수 사진과 문구를 넣으면 AI가 글자까지 넣은 완성본을 만들어 줘요. 고칠 곳은 채팅으로 알려 주면 돼요.</p>

      <Choice label="광고 종류" options={PRODUCT_OPTIONS} value={product} onChange={setProduct} />

      <fieldset className="ad-draft__field">
        <legend>시안 고르기</legend>
        <div className="ad-draft__cards">
          {STYLE_OPTIONS.map((option) => (
            <label key={option.value} className="ad-draft__card" data-checked={option.value === style}>
              <input
                type="radio"
                name="style"
                className="ad-draft__sr"
                checked={option.value === style}
                onChange={() => setStyle(option.value)}
              />
              <img src={`/ad-draft/samples/${option.thumb}`} alt="" width={480} height={640} />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
        <p className="ad-draft__hint">미리보기는 예시예요. 실제 결과는 올린 사진과 문구로 AI가 새로 만들어요.</p>
      </fieldset>

      <div className="ad-draft__field">
        <span className="ad-draft__label">선수 사진</span>
        <label className="ad-draft__upload">
          {photo ? '사진 바꾸기' : '선수 사진 올리기'}
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void choosePhoto(file);
              event.target.value = '';
            }}
          />
        </label>
        {photo ? <img className="ad-draft__preview" src={photo} alt="올린 선수 사진" /> : null}
        <p className="ad-draft__hint">AI 시안을 만들면 올린 사진이 AI 서버(Google Gemini)로 전송돼요. 사용 권한이 있는 사진만 올려 주세요.</p>
      </div>

      <label className="ad-draft__field">
        <span className="ad-draft__label">제목 문구</span>
        <input
          className="ad-draft__input"
          value={headline}
          maxLength={40}
          placeholder={DEFAULT_HEADLINE}
          onChange={(event) => setHeadline(event.target.value)}
        />
      </label>

      <label className="ad-draft__field">
        <span className="ad-draft__label">날짜 (선택)</span>
        <input
          className="ad-draft__input"
          value={date}
          maxLength={40}
          placeholder="예: 2026.12.18"
          onChange={(event) => setDate(event.target.value)}
        />
      </label>

      <label className="ad-draft__field">
        <span className="ad-draft__label">추가 문구 (선택)</span>
        <input
          className="ad-draft__input"
          value={note}
          maxLength={40}
          placeholder="예: The best is yet to come"
          onChange={(event) => setNote(event.target.value)}
        />
      </label>

      {error ? (
        <p className="ad-draft__error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="bottom-action">
        <button type="submit" className="wd-cbtn wd-cbtn--primary bottom-action__button">
          AI로 광고 이미지 만들기
        </button>
      </div>
    </form>
  );
}
