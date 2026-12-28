import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { initialRevisionState, isRevising, revisionReducer, type RevisionEvent, type RevisionState } from './revisionMachine';

const run = (events: RevisionEvent[], from: RevisionState = initialRevisionState) => events.reduce(revisionReducer, from);
const resume = { jobId: 'job-1', instruction: '제목을 크게', revisionNo: 1 };

describe('revisionReducer', () => {
  it('정상 흐름: 전송 → 생성 → 성공하면 처음 상태로 돌아온다', () => {
    assert.equal(run([{ type: 'SUBMIT' }]).status, 'sending');
    assert.equal(run([{ type: 'SUBMIT' }, { type: 'SERVER_OK' }]).status, 'generating');
    assert.deepEqual(run([{ type: 'SUBMIT' }, { type: 'SERVER_OK' }, { type: 'SUCCEEDED' }]), initialRevisionState);
  });

  it('조회가 흔들리면 재확인 중이 되고, 정상으로 돌아오면 생성 중으로 복귀한다', () => {
    const flaky = run([{ type: 'SUBMIT' }, { type: 'SERVER_OK' }, { type: 'SERVER_FLAKY' }]);
    assert.equal(flaky.status, 'reconnecting');
    assert.equal(run([{ type: 'SERVER_OK' }], flaky).status, 'generating');
  });

  it('작업 번호가 있는 실패는 결과 확인만 이어 갈 수 있다(오류는 지워지고 같은 작업을 다시 본다)', () => {
    const failed = run([{ type: 'SUBMIT' }, { type: 'SERVER_OK' }, { type: 'FAILED', code: 'network', resume }]);
    assert.deepEqual(failed, { status: 'failed', error: 'network', resume });
    assert.deepEqual(run([{ type: 'RESUME' }], failed), { status: 'reconnecting', error: null, resume });
  });

  it('작업 번호가 없는 실패(요청 자체가 거절됨)는 이어갈 수 없다', () => {
    const failed = run([{ type: 'SUBMIT' }, { type: 'FAILED', code: 'busy' }]);
    assert.equal(failed.resume, null);
    assert.equal(run([{ type: 'RESUME' }], failed), failed);
  });

  it('실패한 뒤에는 새 요청을 보낼 수 있고, 이전 오류와 이어받기 정보는 지워진다', () => {
    const failed = run([{ type: 'SUBMIT' }, { type: 'FAILED', code: 'network', resume }]);
    assert.deepEqual(run([{ type: 'SUBMIT' }], failed), { status: 'sending', error: null, resume: null });
  });

  it('허용되지 않는 전이는 무시한다(요청하지 않았는데 온 성공, 진행 중 중복 전송 등)', () => {
    assert.equal(run([{ type: 'SUCCEEDED' }]), initialRevisionState);
    assert.equal(run([{ type: 'SERVER_OK' }]), initialRevisionState);
    assert.equal(run([{ type: 'CANCEL' }]), initialRevisionState);
    const generating = run([{ type: 'SUBMIT' }, { type: 'SERVER_OK' }]);
    assert.equal(run([{ type: 'SUBMIT' }], generating), generating);
    assert.equal(run([{ type: 'RESUME' }], generating), generating);
  });

  it('진행 중 취소하면 오류 없이 처음 상태로 돌아간다', () => {
    assert.deepEqual(run([{ type: 'SUBMIT' }, { type: 'SERVER_OK' }, { type: 'CANCEL' }]), initialRevisionState);
  });

  it('로딩·성공·오류가 동시에 켜지는 상태는 만들 수 없다', () => {
    const states = [
      run([{ type: 'SUBMIT' }]),
      run([{ type: 'SUBMIT' }, { type: 'FAILED', code: 'failed' }]),
      run([{ type: 'SUBMIT' }, { type: 'FAILED', code: 'network', resume }, { type: 'RESUME' }]),
    ];
    for (const state of states) assert.ok(!(isRevising(state.status) && state.error !== null));
  });
});
