'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';

import { FadeImg } from 'warding-ui';

import { SUPPORT_API_URL, SUPPORT_FORM_URL } from '../config/options';
import { dateLimits, formatDateKo } from '../lib/date';
import {
  SupportError,
  createSupportApi,
  type PlayerOption,
  type Reply,
  type SubscribedPlayer,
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
  | { kind: 'mine'; players: (PlayerOption & { imageUrl: string | null })[] }
  | { kind: 'pick'; flow: Flow; players: PlayerOption[] }
  // 계정(서버)이 둘 이상일 때만 묻는다. 게임 기록에는 계정이 아니라 서버만 있어서 서버로 가른다.
  | { kind: 'account'; player: PlayerOption; platforms: string[] }
  | { kind: 'date'; player: PlayerOption; platform: string | null }
  | { kind: 'riot'; player: PlayerOption }
  | { kind: 'question' }
  // 서버를 부르는 중. 단계 하나로 두어 "진행 중이면서 다른 단계" 같은 조합이 생기지 않게 한다.
  | { kind: 'working'; label: string }
  // 호출이 실패한 그 단계를 다시 시도한다(처음부터 다시 하지 않는다).
  | { kind: 'retry'; retry: () => void }
  | { kind: 'done' };

const MENU: { label: string; solo?: true; start: () => { step: Step; text: string; form?: boolean } }[] = [
  {
    label: '솔랭 알림이 안와요',
    solo: true,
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

const WELCOME: Bubble = {
  id: 0,
  from: 'bot',
  text: '처음에 어떤 걸 문의하시겠어요? 문의 내용은 운영팀이 함께 확인해요. 로그인하셨다면 닉네임, 회원 번호, 이메일도 함께 전달돼요.',
};

const isRateLimited = (error: unknown) => error instanceof SupportError && error.code === 'rate_limited';

// 실패 유형마다 다음 행동이 다르다 — 요청이 많을 때는 기다렸다 다시, 서비스를 못 쓸 때는 양식으로 안내한다.
function errorText(error: unknown) {
  return isRateLimited(error)
    ? '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.'
    : '지금은 자동 안내를 사용할 수 없어요. 다시 시도하거나, 아래 양식으로 남겨 주시면 확인해 드릴게요.';
}

export function SupportChat({ account, subscribed }: { account: SupportAccount | null; subscribed: SubscribedPlayer[] }) {
  const [bubbles, setBubbles] = useState<Bubble[]>([WELCOME]);
  const [step, setStep] = useState<Step>({ kind: 'menu' });
  const [input, setInput] = useState('');
  const [dateValue, setDateValue] = useState('');
  const nextId = useRef(1);
  const session = useRef(newSession());
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [bubbles, step]);

  const say = (from: Bubble['from'], text: string, form = false) => {
    void api.relay(session.current, from, text, account);
    setBubbles((list) => [...list, { id: nextId.current++, from, text, form }]);
  };

  const sayReply = (reply: Reply) =>
    reply.messages.forEach((text, index) => say('bot', text, reply.escalate && index === reply.messages.length - 1));

  // `label` 은 지금 실제로 하는 일이다 — "로딩 중" 하나가 아니라 무엇을 기다리는지 알려 준다.
  // task 는 성공하면 다음 단계를 직접 정한다. 실패하면 이 호출만 다시 할 수 있게 `retry` 단계로 간다.
  const run = async (label: string, task: () => Promise<void>) => {
    setStep({ kind: 'working', label });
    try {
      await task();
    } catch (error) {
      say('bot', errorText(error), !isRateLimited(error));
      setStep({ kind: 'retry', retry: () => void run(label, task) });
    }
  };

  const reset = () => {
    session.current = newSession();
    setBubbles([{ ...WELCOME, id: nextId.current++ }]);
    setStep({ kind: 'menu' });
    setInput('');
  };

  const startMine = () => {
    void run('구독한 선수의 계정을 불러오고 있어요…', async () => {
      const result = await api.playersByIds(subscribed.map((player) => player.id));
      const byId = new Map(result.players.map((player) => [player.id, player]));
      const players = subscribed.flatMap((player) => {
        const found = byId.get(player.id);
        return found ? [{ ...found, imageUrl: player.imageUrl }] : [];
      });
      if (players.length === 0) {
        say('bot', '어떤 선수의 솔랭 알림이 안 오나요? 선수 이름을 입력해 주세요.');
        setStep({ kind: 'name', flow: 'solo' });
        return;
      }
      say('bot', '구독 중인 선수에서 솔랭 알림이 오지 않은 선수와 계정을 골라 주세요.');
      setStep({ kind: 'mine', players });
    });
  };

  const pickMine = (player: PlayerOption, account: PlayerOption['accounts'][number] | null) => {
    say('user', account ? `${player.name} · ${account.riotId}` : `${player.name} · 계정은 잘 모르겠어요`);
    askDate(player, account?.platform ?? null);
  };

  const typeOtherPlayer = () => {
    say('user', '다른 선수 직접 입력');
    say('bot', '어떤 선수의 솔랭 알림이 안 오나요? 선수 이름을 입력해 주세요.');
    setStep({ kind: 'name', flow: 'solo' });
  };

  const choose = (item: (typeof MENU)[number]) => {
    if (item.solo && subscribed.length > 0) {
      say('user', item.label);
      startMine();
      return;
    }
    const started = item.start();
    say('user', item.label);
    say('bot', started.text, started.form);
    setStep(started.step);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = input.trim();
    if (text === '') return;
    setInput('');
    say('user', text);
    if (step.kind === 'name') {
      const { flow } = step;
      void run('선수를 찾고 있어요…', async () => {
        const result = await api.searchPlayers(text);
        if (result.players.length === 0) {
          sayReply(result);
          setStep({ kind: 'name', flow });
          return;
        }
        say('bot', '어느 선수인가요?');
        setStep({ kind: 'pick', flow, players: result.players });
      });
    } else if (step.kind === 'riot') {
      const { player } = step;
      void run('계정이 등록돼 있는지 확인하고 있어요…', async () => {
        sayReply(await api.checkAccount(player.id, text));
        setStep({ kind: 'done' });
      });
    } else if (step.kind === 'question') {
      void run('이미 있는 기능인지 찾고 있어요…', async () => {
        sayReply(await api.ask(text));
        setStep({ kind: 'done' });
      });
    }
  };

  const pick = (player: PlayerOption, flow: Flow) => {
    say('user', player.name);
    if (flow === 'solo') {
      const platforms = [...new Set(player.accounts.filter((account) => account.enabled).map((account) => account.platform))];
      if (platforms.length > 1) {
        say('bot', '어느 계정으로 한 솔랭인가요?');
        setStep({ kind: 'account', player, platforms });
      } else {
        askDate(player, platforms[0] ?? null);
      }
    } else {
      say('bot', player.summary);
      say('bot', '추가할 계정을 이름#태그 형식으로 입력해 주세요. (예: Hide on bush#KR1)');
      setStep({ kind: 'riot', player });
    }
  };

  const askDate = (player: PlayerOption, platform: string | null) => {
    say('bot', '알림이 오지 않은 솔랭을 한 날짜를 알려 주세요. 아래 날짜 칸을 누르면 달력이 열려요. 날짜를 고른 뒤 "확인"을 눌러 주세요.');
    setDateValue('');
    setStep({ kind: 'date', player, platform });
  };

  const chooseAccount = (player: PlayerOption, platform: string | null) => {
    say('user', platform ? `${platform} 서버 계정` : '잘 모르겠어요');
    askDate(player, platform);
  };

  const submitDate = (event: FormEvent, player: PlayerOption, platform: string | null) => {
    event.preventDefault();
    if (dateValue === '') return;
    const date = dateValue;
    say('user', formatDateKo(date));
    void run('솔랭 알림 기록을 확인하고 있어요…', async () => {
      sayReply(await api.diagnose(player.id, date, platform));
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
        {step.kind === 'working' ? <li className="support-bot__bubble support-bot__bubble--bot support-bot__typing">{step.label}</li> : null}
      </ul>

      <div className="support-bot__actions">
        {step.kind === 'menu'
          ? MENU.map((item) => (
              <button key={item.label} type="button" className="support-bot__choice" onClick={() => choose(item)}>
                {item.label}
              </button>
            ))
          : null}
        {step.kind === 'mine' ? (
          <>
            {step.players.map((player) => (
              <section key={player.id} className="support-bot__player" aria-label={player.name}>
                <div className="support-bot__who">
                  <FadeImg src={player.imageUrl ?? '/images/person.png'} className="support-bot__avatar" fallbackSrc="/images/person.png" />
                  <strong>{player.name}</strong>
                </div>
                {player.accounts
                  .filter((item) => item.enabled)
                  .map((item) => (
                    <button key={item.riotId} type="button" className="support-bot__choice" onClick={() => pickMine(player, item)}>
                      {item.riotId}
                      <span> · {item.platform}</span>
                    </button>
                  ))}
                <button type="button" className="support-bot__choice" onClick={() => pickMine(player, null)}>
                  계정은 잘 모르겠어요
                </button>
              </section>
            ))}
            <button type="button" className="support-bot__choice" onClick={typeOtherPlayer}>
              다른 선수 직접 입력
            </button>
          </>
        ) : null}
        {step.kind === 'pick'
          ? step.players.map((player) => (
              <button key={player.id} type="button" className="support-bot__choice" onClick={() => pick(player, step.flow)}>
                {player.name}
                <span>{player.accounts.length > 0 ? ` · 계정 ${player.accounts.length}개` : ' · 계정 없음'}</span>
              </button>
            ))
          : null}
        {step.kind === 'account'
          ? [...step.platforms.map((platform) => ({ platform, label: `${platform} 서버 계정` })), { platform: null, label: '잘 모르겠어요' }].map((item) => (
              <button key={item.label} type="button" className="support-bot__choice" onClick={() => chooseAccount(step.player, item.platform)}>
                {item.label}
              </button>
            ))
          : null}
        {step.kind === 'retry' ? (
          <button type="button" className="support-bot__choice" onClick={step.retry}>
            다시 시도
          </button>
        ) : null}
        {step.kind === 'done' || step.kind === 'retry' ? (
          <button type="button" className="support-bot__choice" onClick={reset}>
            처음으로
          </button>
        ) : null}
      </div>

      {step.kind === 'date' ? (
        <form className="support-bot__input" onSubmit={(event) => submitDate(event, step.player, step.platform)}>
          <input
            type="date"
            value={dateValue}
            {...dateLimits()}
            onChange={(event) => setDateValue(event.target.value)}
            aria-label="솔랭을 한 날짜"
          />
          <button type="submit" disabled={dateValue === ''}>
            확인
          </button>
        </form>
      ) : null}

      {typing ? (
        <form className="support-bot__input" onSubmit={submit}>
          <input
            value={input}
            maxLength={maxLength}
            onChange={(event) => setInput(event.target.value)}
            placeholder={step.kind === 'question' ? '원하는 기능을 적어 주세요' : step.kind === 'riot' ? '이름#태그' : '선수 이름'}
            aria-label="입력"
          />
          <button type="submit" disabled={input.trim() === ''}>
            보내기
          </button>
        </form>
      ) : null}
      <div ref={endRef} />
    </div>
  );
}
