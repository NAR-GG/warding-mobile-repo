'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';

import { SUPPORT_API_URL, SUPPORT_FORM_URL } from '../config/options';
import {
  SupportError,
  createSupportApi,
  type PlayedWithin,
  type PlayerOption,
  type Reply,
  type SupportAccount,
} from '../lib/api';

const api = createSupportApi(SUPPORT_API_URL);

function newSession() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

type Bubble = { id: number; from: 'bot' | 'user'; text: string; form?: boolean };

type Flow = 'solo' | 'account';

type Step =
  | { kind: 'menu' }
  | { kind: 'name'; flow: Flow }
  | { kind: 'pick'; flow: Flow; players: PlayerOption[] }
  | { kind: 'when'; player: PlayerOption }
  | { kind: 'riot'; player: PlayerOption }
  | { kind: 'question' }
  | { kind: 'done' };

const MENU: { label: string; start: () => { step: Step; text: string; form?: boolean } }[] = [
  {
    label: '솔랭 알림이 안와요',
    start: () => ({ step: { kind: 'name', flow: 'solo' }, text: '어떤 선수의 솔랭 알림이 안 오나요? 선수 이름을 입력해 주세요.' }),
  },
  {
    label: '선수 계정을 추가하고 싶어요',
    start: () => ({ step: { kind: 'name', flow: 'account' }, text: '계정을 추가할 선수 이름을 입력해 주세요.' }),
  },
  {
    label: '기능을 추가하고 싶어요',
    start: () => ({ step: { kind: 'question' }, text: '원하시는 기능을 적어 주세요. 이미 있는 기능인지 먼저 찾아 드릴게요.' }),
  },
  {
    label: '앱 내 버그가 있어요',
    start: () => ({ step: { kind: 'done' }, text: '불편을 드려 죄송해요. 아래 양식에 어떤 화면에서 어떤 일이 있었는지 남겨 주세요.', form: true }),
  },
];

const WHEN: { value: PlayedWithin; label: string }[] = [
  { value: '1h', label: '1시간 이내' },
  { value: 'today', label: '오늘' },
  { value: '3d', label: '최근 3일' },
];

const WELCOME: Bubble = {
  id: 0,
  from: 'bot',
  text: '처음에 어떤 걸 문의하시겠어요? 문의 내용은 운영팀이 함께 확인해요. 로그인하셨다면 닉네임, 회원 번호, 이메일도 함께 전달돼요.',
};

function errorText(error: unknown) {
  return error instanceof SupportError && error.code === 'rate_limited'
    ? '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.'
    : '지금은 자동 안내를 사용할 수 없어요. 아래 양식으로 남겨 주시면 확인해 드릴게요.';
}

export function SupportChat({ account }: { account: SupportAccount | null }) {
  const [bubbles, setBubbles] = useState<Bubble[]>([WELCOME]);
  const [step, setStep] = useState<Step>({ kind: 'menu' });
  const [pending, setPending] = useState(false);
  const [input, setInput] = useState('');
  const nextId = useRef(1);
  const session = useRef(newSession());
  const accountSent = useRef(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [bubbles, step]);

  const say = (from: Bubble['from'], text: string, form = false) => {
    void api.relay(session.current, from, text, accountSent.current ? null : account);
    accountSent.current = true;
    setBubbles((list) => [...list, { id: nextId.current++, from, text, form }]);
  };

  const sayReply = (reply: Reply) =>
    reply.messages.forEach((text, index) => say('bot', text, reply.escalate && index === reply.messages.length - 1));

  const run = async (task: () => Promise<void>) => {
    setPending(true);
    try {
      await task();
    } catch (error) {
      say('bot', errorText(error), true);
      setStep({ kind: 'done' });
    } finally {
      setPending(false);
    }
  };

  const reset = () => {
    session.current = newSession();
    accountSent.current = false;
    setBubbles([{ ...WELCOME, id: nextId.current++ }]);
    setStep({ kind: 'menu' });
    setInput('');
  };

  const choose = (item: (typeof MENU)[number]) => {
    const started = item.start();
    say('user', item.label);
    say('bot', started.text, started.form);
    setStep(started.step);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = input.trim();
    if (text === '' || pending) return;
    setInput('');
    say('user', text);
    if (step.kind === 'name') {
      const { flow } = step;
      void run(async () => {
        const result = await api.searchPlayers(text);
        if (result.players.length === 0) {
          sayReply(result);
          return;
        }
        say('bot', '어느 선수인가요?');
        setStep({ kind: 'pick', flow, players: result.players });
      });
    } else if (step.kind === 'riot') {
      const { player } = step;
      void run(async () => {
        sayReply(await api.checkAccount(player.id, text));
        setStep({ kind: 'done' });
      });
    } else if (step.kind === 'question') {
      void run(async () => {
        sayReply(await api.ask(text));
        setStep({ kind: 'done' });
      });
    }
  };

  const pick = (player: PlayerOption, flow: Flow) => {
    say('user', player.name);
    if (flow === 'solo') {
      say('bot', '마지막으로 솔랭을 한 시간이 언제쯤이에요?');
      setStep({ kind: 'when', player });
    } else {
      say('bot', player.summary);
      say('bot', '추가할 계정을 이름#태그 형식으로 입력해 주세요. (예: Hide on bush#KR1)');
      setStep({ kind: 'riot', player });
    }
  };

  const when = (player: PlayerOption, option: (typeof WHEN)[number]) => {
    say('user', option.label);
    void run(async () => {
      sayReply(await api.diagnose(player.id, option.value));
      setStep({ kind: 'done' });
    });
  };

  const typing = step.kind === 'name' || step.kind === 'riot' || step.kind === 'question';
  const maxLength = step.kind === 'question' ? 300 : step.kind === 'riot' ? 40 : 30;

  return (
    <div className="support-bot__chat">
      <ul className="support-bot__list" role="log" aria-label="문의 대화">
        {bubbles.map((bubble) => (
          <li key={bubble.id} className={`support-bot__bubble support-bot__bubble--${bubble.from}`}>
            <p>{bubble.text}</p>
            {bubble.form ? (
              <a className="support-bot__form" href={SUPPORT_FORM_URL} target="_blank" rel="noopener noreferrer">
                문의 양식 열기
              </a>
            ) : null}
          </li>
        ))}
        {pending ? <li className="support-bot__bubble support-bot__bubble--bot support-bot__typing">확인하고 있어요…</li> : null}
      </ul>

      <div className="support-bot__actions">
        {step.kind === 'menu'
          ? MENU.map((item) => (
              <button key={item.label} type="button" className="support-bot__choice" onClick={() => choose(item)}>
                {item.label}
              </button>
            ))
          : null}
        {step.kind === 'pick'
          ? step.players.map((player) => (
              <button key={player.id} type="button" className="support-bot__choice" onClick={() => pick(player, step.flow)}>
                {player.name}
                <span>{player.accounts.length > 0 ? ` · 계정 ${player.accounts.length}개` : ' · 계정 없음'}</span>
              </button>
            ))
          : null}
        {step.kind === 'when'
          ? WHEN.map((option) => (
              <button key={option.value} type="button" className="support-bot__choice" disabled={pending} onClick={() => when(step.player, option)}>
                {option.label}
              </button>
            ))
          : null}
        {step.kind === 'done' ? (
          <button type="button" className="support-bot__choice" onClick={reset}>
            처음으로
          </button>
        ) : null}
      </div>

      {typing ? (
        <form className="support-bot__input" onSubmit={submit}>
          <input
            value={input}
            maxLength={maxLength}
            onChange={(event) => setInput(event.target.value)}
            placeholder={step.kind === 'question' ? '원하는 기능을 적어 주세요' : step.kind === 'riot' ? '이름#태그' : '선수 이름'}
            aria-label="입력"
            disabled={pending}
          />
          <button type="submit" disabled={pending || input.trim() === ''}>
            보내기
          </button>
        </form>
      ) : null}
      <div ref={endRef} />
    </div>
  );
}
