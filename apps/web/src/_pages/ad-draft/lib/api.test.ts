import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';

import { DraftError, waitForDraft, type DraftPhase } from './api';

type Step = 'network' | number | { status: 'done' | 'pending' | 'failed' };

function stubPolls(steps: Step[]) {
  let call = 0;
  mock.method(globalThis, 'fetch', async () => {
    const step = steps[Math.min(call++, steps.length - 1)];
    if (step === 'network') throw new TypeError('network');
    if (typeof step === 'number') return new Response('{}', { status: step });
    const body =
      step.status === 'done' ? { status: 'done', image: 'data:image/jpeg;base64,AA', revisions: 1, maxRevisions: 3 } : { status: step.status };
    return new Response(JSON.stringify(body), { status: 200 });
  });
}

const signal = () => new AbortController().signal;

describe('waitForDraft', () => {
  afterEach(() => mock.restoreAll());

  it('조회가 몇 번 흔들려도 같은 작업을 계속 확인해 결과를 받는다', async () => {
    stubPolls(['network', 502, { status: 'pending' }, { status: 'done' }]);
    const phases: DraftPhase[] = [];
    const result = await waitForDraft('job-1', signal(), (phase) => phases.push(phase), 1);
    assert.equal(result.id, 'job-1');
    assert.equal(result.revisions, 1);
    assert.deepEqual(phases, ['reconnecting', 'reconnecting', 'generating', 'generating']);
  });

  it('연속 실패가 한도를 넘으면 작업 번호를 실어 던진다(이어서 확인할 수 있게)', async () => {
    stubPolls(['network']);
    await assert.rejects(
      () => waitForDraft('job-2', signal(), undefined, 1),
      (error) => error instanceof DraftError && error.code === 'network' && error.jobId === 'job-2',
    );
  });

  it('중간에 정상 응답이 오면 연속 실패 횟수를 다시 센다', async () => {
    stubPolls(['network', 'network', 'network', { status: 'pending' }, 'network', 'network', 'network', { status: 'done' }]);
    const result = await waitForDraft('job-3', signal(), undefined, 1);
    assert.equal(result.maxRevisions, 3);
  });

  it('404 와 failed 는 이어 갈 수 없으니 작업 번호 없이 실패한다', async () => {
    for (const step of [404, { status: 'failed' as const }]) {
      stubPolls([step]);
      await assert.rejects(
        () => waitForDraft('job-4', signal(), undefined, 1),
        (error) => error instanceof DraftError && error.code === 'failed' && error.jobId === undefined,
      );
      mock.restoreAll();
    }
  });
});
