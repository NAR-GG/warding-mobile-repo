import { Fragment } from 'react';

/**
 * 번역 문자열의 `\n` 을 `<br>` 로 그린다. arb 문구가 줄바꿈을 `\n` 으로 갖고 있어서
 * (`cheerAdHeadline`·`withdrawHeadline` 등) 같은 문자열을 그대로 쓰려고 둔다.
 */
export function Lines({ text }: { text: string }) {
  return (
    <>
      {text.split('\n').map((line, i) => (
        <Fragment key={i}>
          {i > 0 ? <br /> : null}
          {line}
        </Fragment>
      ))}
    </>
  );
}
