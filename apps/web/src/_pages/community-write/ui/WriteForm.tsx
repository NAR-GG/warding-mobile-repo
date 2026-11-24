'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

import { embedProviderOf } from 'warding-api';
import { ConfirmDialog, DetailHeader } from 'warding-ui';

import { goBack } from '@/shared/bridge';
import {
  DRAFT_MAX_AGE_DAYS,
  clearDraft,
  loadDraft,
  resizeImage,
  saveDraft,
  uploadToCloudinary,
  useDismissKeyboard,
} from '@/shared/lib';

import {
  embedBlock,
  ensureTextEdges,
  hasContent,
  imageBlock,
  imageUrlsOf,
  insertMedia,
  isPollValid,
  linkBlock,
  newPollDraft,
  textBlock,
  toBodyJson,
  toNewPoll,
  type EditorBlock,
  type PollDraft,
} from '../lib/blocks';
import { RULES_FULL, RULES_SUMMARY } from '../lib/rules';
import { Sheet } from '@/shared/ui';
import { createPostAction, fetchLinkPreviewAction, signUploadAction, updatePostAction } from '../api/actions';
import { BlockEditor } from './BlockEditor';
import { LeaveDialog } from './LeaveDialog';
import { LinkDialog } from './LinkDialog';
import { PollComposer, PollIcon } from './PollComposer';

/** 한 글에 붙일 수 있는 사진 수. Dart 와 같은 상한이다. */
/** 네이티브 `PostWriteViewModel.maxPhotos` 와 같다. */
const MAX_PHOTOS = 5;

/** 자동 저장 간격. 타이핑마다 쓰면 localStorage 가 과하게 돈다. */
const AUTOSAVE_MS = 2000;

/**
 * 글쓰기 — 제목 + 블록 본문(텍스트·사진).
 *
 * **사진은 고르는 즉시 올린다**(선업로드). 사용자가 글을 쓰는 동안 업로드가
 * 끝나서 등록은 `createPost` 한 번으로 끝난다 — Flutter 가 쓰는 패턴이다.
 * 대신 글을 안 쓰고 나가면 Cloudinary 에 고아 파일이 남는데, 앱도 이미 같은
 * 비용을 감수하고 있다.
 *
 * **업로드가 끝난 뒤에 블록으로 들어간다.** 올리는 중인 사진을 블록에 미리
 * 넣으면 그 상태가 드래프트에 섞이고, 복원했을 때 이어갈 수 없는 항목이
 * 된다. 진행 중인 것은 따로 줄에 보여 준다.
 *
 * **링크·투표도 Dart 와 같다.** 링크는 유튜브·치지직·SOOP·X 면 임베드 블록,
 * 아니면 서버 link-preview 를 붙인 카드(실패해도 맨 링크 카드)로 끼운다.
 * 투표는 글당 1개이고 질문 + 선택지 2~4개가 차야 등록이 열린다.
 */
/** 수정할 글(Dart `PostWriteScreen.edit`). 있으면 수정 모드다. */
export type WriteEdit = {
  id: number;
  boardTeamId: number | null;
  title: string;
  body: string;
  bodyFormat: string;
  /** 기존 첨부 사진 URL(PLAIN 글에서 이미지 블록으로 옮긴다). */
  images: string[];
};

/** 수정할 글 → 편집 블록(Dart `_initFromEdit`). PLAIN 은 본문 전체가 텍스트 블록 하나다. */
function blocksFromEdit(edit: WriteEdit): EditorBlock[] {
  if (edit.bodyFormat !== 'BLOCKS') {
    return ensureTextEdges([textBlock(edit.body), ...edit.images.map(imageBlock)]);
  }
  return parseDraftBody(edit.body);
}

export function WriteForm({ edit }: { edit?: WriteEdit } = {}) {
  const t = useTranslations('communityWrite');
  // 빈 곳 탭·스크롤로 키보드를 내린다(네이티브와 같은 동작).
  useDismissKeyboard();

  const [title, setTitle] = useState(edit?.title ?? '');
  const [blocks, setBlocks] = useState<EditorBlock[]>(() => (edit ? blocksFromEdit(edit) : [textBlock()]));
  const [pendingCount, setPendingCount] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);
  /** 투표 작성 블록. null 이면 투표 없는 글이다(글당 1개). */
  const [poll, setPoll] = useState<PollDraft | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  /** 이 기기에 저장된 임시저장 수 — 웹은 한 칸이라 0 또는 1 이다. */
  const [draftCount, setDraftCount] = useState(0);
  const [loadConfirmOpen, setLoadConfirmOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  /** 마지막으로 저장한(또는 처음 연) 본문 스냅샷 — 이것과 다르면 나갈 때 묻는다(Dart `_savedSnapshot`). */
  const savedSnap = useRef<string | null>(null);

  /** 커서가 있는 텍스트 블록과 그 안의 위치 — 사진을 여기에 끼운다. */
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const cursor = useRef(0);
  /** 삽입 직후 포커스를 옮길 블록. */
  const [focusAfterInsert, setFocusAfterInsert] = useState<string | null>(null);

  const fileInput = useRef<HTMLInputElement>(null);

  const snapshot = () => JSON.stringify(draftOf(title, blocks, poll));
  if (savedSnap.current === null) savedSnap.current = snapshot();

  // 임시저장 복원은 첫 렌더 뒤 한 번만. localStorage 는 서버에 없다.
  useEffect(() => {
    // 수정 모드는 임시저장과 무관하다(남의 임시글로 덮지 않는다).
    if (edit) return;
    const draft = loadDraft();
    if (draft === null) return;

    setDraftCount(1);
    applyDraft(draft);
    setRestored(true);
  }, []);

  /** 저장된 드래프트를 에디터에 채운다. 본문이 깨졌으면 빈 본문으로 연다 —
   *  복원 실패로 글쓰기 자체를 막지 않는다. */
  function applyDraft(draft: NonNullable<ReturnType<typeof loadDraft>>) {
    const restoredBlocks = parseDraftBody(draft.body);
    const restoredPoll = parsePollDraft(draft.poll);
    setTitle(draft.title);
    setBlocks(restoredBlocks);
    setPoll(restoredPoll);
    // 방금 불러온 것은 저장본과 같다 — 그대로 나갈 때 묻지 않는다.
    savedSnap.current = JSON.stringify(draftOf(draft.title, restoredBlocks, restoredPoll));
  }

  // 자동 저장. 본문은 블록 JSON 으로, 이미지는 이미 URL 이다.
  useEffect(() => {
    if (edit) return;
    if (title === '' && !hasContent(blocks) && poll === null) return;

    const timer = setTimeout(() => {
      saveDraft(draftOf(title, blocks, poll));
      savedSnap.current = JSON.stringify(draftOf(title, blocks, poll));
      setDraftCount(1);
    }, AUTOSAVE_MS);

    return () => clearTimeout(timer);
  }, [title, blocks, poll]);

  async function onPick(files: FileList | null) {
    if (files === null || files.length === 0) return;

    const room = MAX_PHOTOS - imageUrlsOf(blocks).length - pendingCount;
    if (room <= 0) {
      setNotice(t('photoLimit', { max: MAX_PHOTOS }));
      return;
    }

    const picked = Array.from(files).slice(0, room);
    setNotice(null);
    setPendingCount((n) => n + picked.length);

    for (const file of picked) {
      void upload(file);
    }
  }

  async function upload(file: File) {
    try {
      const resized = await resizeImage(file);

      const sig = await signUploadAction();
      if (sig.kind !== 'ok') {
        setNotice(
          sig.kind === 'unauthorized'
            ? t('loginRequired')
            : t('photoUploadFailed'),
        );
        setFailedCount((n) => n + 1);
        return;
      }

      const url = await uploadToCloudinary(sig.value, resized.blob);

      // 끝난 것만 블록에 넣는다. 커서 위치는 이 시점 기준이다.
      setBlocks((prev) => {
        const r = insertMedia(prev, [imageBlock(url)], focusedId, cursor.current);
        setFocusAfterInsert(r.focusId);
        return r.blocks;
      });
    } catch {
      // 리사이즈·업로드 어느 쪽이 터져도 그 장만 실패로 둔다.
      setFailedCount((n) => n + 1);
      setNotice(t('photoUploadFailed'));
    } finally {
      setPendingCount((n) => Math.max(0, n - 1));
    }
  }

  /**
   * 뒤로가기 — 쓰던 내용이 있고 마지막 저장과 다르면 먼저 묻는다(Dart `_handleBackPressed`).
   * 비었거나 저장본과 같으면 바로 나간다.
   */
  function onBack() {
    const empty = title.trim() === '' && !hasContent(blocks) && poll === null;
    if (empty || snapshot() === savedSnap.current) {
      goBack();
      return;
    }
    setLeaveOpen(true);
  }

  /** 임시저장 수동 실행. 자동 저장이 2초 뒤라 "지금 저장" 이 필요하다. */
  function onSaveDraft() {
    if (title.trim() === '' && !hasContent(blocks) && poll === null) return;
    saveDraft(draftOf(title, blocks, poll));
    savedSnap.current = snapshot();
    setDraftCount(1);
    setNotice(t('draftSaved'));
  }

  /** "저장N" — 저장된 임시글을 불러온다. 쓰던 내용이 있으면 먼저 묻는다(Dart 와 같다). */
  function onOpenDraft() {
    if (title.trim() !== '' || hasContent(blocks) || poll !== null) {
      setLoadConfirmOpen(true);
      return;
    }
    loadSavedDraft();
  }

  function loadSavedDraft() {
    setLoadConfirmOpen(false);
    const draft = loadDraft();
    if (draft === null) {
      setDraftCount(0);
      return;
    }
    applyDraft(draft);
    setRestored(true);
  }

  /** 링크 추가 — http/https 만 받는다. 임베드 제공자면 임베드, 아니면 OG 카드. */
  async function onLinkConfirm(raw: string) {
    setLinkOpen(false);
    if (raw === '') return;

    let valid = false;
    try {
      const u = new URL(raw);
      valid = u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
      valid = false;
    }
    if (!valid) {
      setNotice(t('linkInvalid'));
      return;
    }
    setNotice(null);

    const provider = embedProviderOf(raw);
    const media =
      provider !== null
        ? embedBlock(provider, raw)
        : // 프리뷰가 실패해도 맨 링크 카드로 들어간다.
          linkBlock(raw, await fetchLinkPreviewAction(raw));

    setBlocks((prev) => {
      const r = insertMedia(prev, [media], focusedId, cursor.current);
      setFocusAfterInsert(r.focusId);
      return r.blocks;
    });
  }

  /** 투표는 글당 1개 — 다시 누르면 접는다(Dart `_togglePoll`). */
  function onTogglePoll() {
    setPoll((p) => (p === null ? newPollDraft() : null));
  }

  const ready =
    title.trim() !== '' &&
    (hasContent(blocks) || poll !== null) &&
    isPollValid(poll) &&
    pendingCount === 0 &&
    !submitting;

  async function onSubmit() {
    if (!ready) return;

    // 실패한 사진이 있으면 멈춘다 — 사진이 빠진 채 글만 올라가는 것보다
    // 낫다는 Dart 의 판단과 같다.
    if (failedCount > 0) {
      setNotice(t('photoPending'));
      return;
    }

    setSubmitting(true);
    setNotice(null);

    // 수정이면 같은 본문·이미지를 PUT 으로 보낸다(이미지는 전체 교체 — Dart `updatePost`).
    const r = edit
      ? await updatePostAction(edit.id, {
          boardTeamId: edit.boardTeamId,
          title,
          body: toBodyJson(blocks),
          bodyFormat: 'BLOCKS',
          imageUrls: imageUrlsOf(blocks),
        })
      : await createPostAction({
          title,
          body: toBodyJson(blocks),
          bodyFormat: 'BLOCKS',
          imageUrls: imageUrlsOf(blocks),
          poll: poll === null ? null : toNewPoll(poll),
        });

    setSubmitting(false);

    if (r.kind === 'unauthorized') {
      setNotice(t('loginRequired'));
      return;
    }
    if (r.kind === 'failed') {
      setNotice(t('submitFailed'));
      return;
    }

    if (!edit) {
      clearDraft();
      setDraftCount(0);
    }
    // 등록이 끝나면 네이티브가 목록으로 되돌린다. 웹 히스토리를 쓰면
    // 네이티브 스택과 어긋난다.
    goBack();
  }

  const photoCount = imageUrlsOf(blocks).length;

  return (
    <div className="write">
      {/* 헤더는 상세·공지와 같은 공용 컴포넌트를 쓴다 — 글쓰기만 다른
          모양이면 화면을 오갈 때 어긋난다. 제목·버튼 구성은 Dart 와 같다
          (가운데 "전체 게시판", 우측에 임시·등록). */}
      <DetailHeader
        title={t('headerTitle')}
        onBack={onBack}
        trailing={
          <>
            {edit ? null : (
              <button type="button" className="write__header-btn" onClick={onSaveDraft}>
                {t('draft')}
              </button>
            )}
            {!edit && draftCount > 0 ? (
              <button type="button" className="write__header-btn" onClick={onOpenDraft}>
                {t('draftCount', { count: draftCount })}
              </button>
            ) : null}
            <button
              type="button"
              className="write__header-btn write__header-btn--submit"
              onClick={onSubmit}
              disabled={!ready}
            >
              {submitting ? t('submitting') : t('submit')}
            </button>
          </>
        }
      />

      {restored ? (
        <p className="write__restored">{t('draftRestored')}</p>
      ) : null}

      <input
        className="write__title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={t('titlePlaceholder')}
        maxLength={100}
      />

      <BlockEditor
        blocks={blocks}
        onChange={setBlocks}
        onFocusBlock={setFocusedId}
        onCursor={(p) => {
          cursor.current = p;
        }}
        focusId={focusAfterInsert}
        // 내용이 하나라도 생기면 안내를 걷는다(Dart 와 같다).
        showHint={!hasContent(blocks) && poll === null}
      />

      {poll === null ? null : (
        <PollComposer poll={poll} onChange={setPoll} onClose={onTogglePoll} />
      )}

      {pendingCount > 0 ? (
        <p className="write__uploading">{t('photoUploading', { count: pendingCount })}</p>
      ) : null}

      {/* 이용규칙 안내는 빈 화면에서만 — 쓰기 시작하면 걷는다(네이티브와 같다). */}
      {!hasContent(blocks) && poll === null ? <WriteRules /> : null}

      <div className="write__tools">
        <button
          type="button"
          className={photoCount > 0 ? 'write__tool write__tool--on' : 'write__tool'}
          disabled={photoCount + pendingCount >= MAX_PHOTOS}
          onClick={() => fileInput.current?.click()}
        >
          <span className="write__tool-icon" aria-hidden />
          {photoCount === 0 ? t('attachPhoto') : t('photoCountShort', { count: photoCount, max: MAX_PHOTOS })}
        </button>

        <button type="button" className="write__tool" onClick={() => setLinkOpen(true)}>
          <svg className="write__tool-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {t('addLink')}
        </button>

        {/* 투표는 새 글에만 — 수정 모드에서는 Dart 도 도구를 숨긴다. */}
        {edit ? null : (
          <button
            type="button"
            className={poll !== null ? 'write__tool write__tool--on' : 'write__tool'}
            onClick={onTogglePoll}
          >
            <PollIcon className="write__tool-svg" />
            {t('pollLabel')}
          </button>
        )}

        {/* `accept` 에 HEIC 을 넣지 않는다 — iOS 가 자동으로 JPEG 로 바꿔
            넘겨 준다. 넣으면 되레 원본 HEIC 이 와서 디코딩에 걸린다. */}
        <input
          ref={fileInput}
          className="write__file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(e) => {
            void onPick(e.target.files);
            // 같은 파일을 다시 고를 수 있게 비운다.
            e.target.value = '';
          }}
        />
      </div>

      {notice === null ? null : <p className="write__notice">{notice}</p>}

      <LinkDialog
        open={linkOpen}
        onCancel={() => setLinkOpen(false)}
        onConfirm={(url) => void onLinkConfirm(url)}
      />

      <LeaveDialog
        open={leaveOpen}
        title={t('leaveTitle')}
        message={t('leaveMessage')}
        cancelLabel={t('cancel')}
        discardLabel={t('leaveDiscard')}
        saveLabel={t('leaveSave')}
        canSave={!edit}
        onCancel={() => setLeaveOpen(false)}
        onDiscard={() => {
          setLeaveOpen(false);
          goBack();
        }}
        onSave={() => {
          saveDraft(draftOf(title, blocks, poll));
          setLeaveOpen(false);
          goBack();
        }}
      />

      <ConfirmDialog
        open={loadConfirmOpen}
        title={t('draftLoadTitle')}
        message={t('draftLoadMessage')}
        cancelLabel={t('cancel')}
        confirmLabel={t('draftLoadConfirm')}
        onCancel={() => setLoadConfirmOpen(false)}
        onConfirm={loadSavedDraft}
      />

      {/* 임시저장 보존 기간(브라우저가 7일간 방문 없는 사이트의 저장 데이터를 지운다)은 네이티브
          화면에 없는 문구라 보이지 않게 두고, 스크린리더에만 읽힌다. */}
      <p className="write__draft-note">{t('draftKeep', { days: DRAFT_MAX_AGE_DAYS })}</p>
    </div>
  );
}

/** 이용규칙 요약 + 전체 보기 시트 — 네이티브 `PostWriteRules`. */
function WriteRules() {
  const t = useTranslations('communityWrite');
  const [open, setOpen] = useState(false);

  return (
    <div className="write-rules">
      <button type="button" className="write-rules__all" onClick={() => setOpen(true)}>
        {t('rulesSeeAll')}
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <p className="write-rules__summary">{RULES_SUMMARY}</p>

      <Sheet open={open} onClose={() => setOpen(false)} label={t('rulesSeeAll')}>
        <div className="write-rules__full">
          {RULES_FULL.split('\n').map((line, i) =>
            line.startsWith('## ') ? (
              <h3 key={i} className="write-rules__heading">
                {line.slice(3)}
              </h3>
            ) : line.trim() === '' ? null : (
              <p key={i} className="write-rules__line">
                {line}
              </p>
            ),
          )}
        </div>
      </Sheet>
    </div>
  );
}

/** 저장할 드래프트 한 건. 투표는 shared 가 몰라도 되게 JSON 문자열로 싣는다. */
function draftOf(title: string, blocks: EditorBlock[], poll: PollDraft | null) {
  return {
    title,
    body: toBodyJson(blocks),
    imageUrls: imageUrlsOf(blocks),
    ...(poll === null ? {} : { poll: JSON.stringify(poll) }),
  };
}

/** 드래프트의 투표(JSON 문자열) → 편집 투표. 없거나 깨졌으면 null. */
function parsePollDraft(raw: string | undefined): PollDraft | null {
  if (raw === undefined) return null;
  try {
    const p: unknown = JSON.parse(raw);
    if (typeof p !== 'object' || p === null) return null;
    const o = p as Partial<PollDraft>;

    const options = Array.isArray(o.options)
      ? o.options.filter((x): x is string => typeof x === 'string')
      : [];
    // `onTogglePoll` 이 항상 지키는 최소 2칸 불변식을 여기서도 맞춘다(Dart 와 같다).
    while (options.length < 2) options.push('');

    return {
      question: typeof o.question === 'string' ? o.question : '',
      options: options.slice(0, 4),
      allowMultiple: o.allowMultiple === true,
      alwaysShowResults: o.alwaysShowResults === true,
    };
  } catch {
    return null;
  }
}

/** 드래프트 본문(블록 JSON) → 편집 블록. 깨졌으면 빈 본문으로 연다. */
function parseDraftBody(body: string): EditorBlock[] {
  try {
    const parsed: unknown = JSON.parse(body);
    if (!Array.isArray(parsed)) return [textBlock()];

    const blocks = parsed.flatMap((raw): EditorBlock[] => {
      if (typeof raw !== 'object' || raw === null) return [];
      const b = raw as {
        type?: unknown;
        text?: unknown;
        style?: unknown;
        url?: unknown;
        title?: unknown;
        description?: unknown;
        imageUrl?: unknown;
        siteName?: unknown;
        provider?: unknown;
      };
      const optStr = (v: unknown) => (typeof v === 'string' ? v : null);

      if (b.type === 'image' && typeof b.url === 'string') return [imageBlock(b.url)];
      if (b.type === 'link' && typeof b.url === 'string') {
        return [
          linkBlock(b.url, {
            title: optStr(b.title),
            description: optStr(b.description),
            imageUrl: optStr(b.imageUrl),
            siteName: optStr(b.siteName),
          }),
        ];
      }
      if (b.type === 'embed' && typeof b.url === 'string' && typeof b.provider === 'string') {
        return [embedBlock(b.provider, b.url)];
      }
      if (b.type === 'text' && typeof b.text === 'string') {
        return [textBlock(b.text, b.style === 'heading')];
      }
      return [];
    });

    // 저장된 JSON 에는 빈 텍스트 블록이 빠져 있다(`toBodyJson` 이 걷어낸다).
    // 그대로 열면 이미지가 첫 블록일 수 있으므로 불변식을 다시 맞춘다.
    return blocks.length === 0 ? [textBlock()] : ensureTextEdges(blocks);
  } catch {
    return [textBlock()];
  }
}
