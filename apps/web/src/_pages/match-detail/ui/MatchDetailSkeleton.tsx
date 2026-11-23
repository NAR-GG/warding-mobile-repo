import { MatchDetailHeader } from './MatchDetailHeader';

export function MatchDetailSkeleton() {
  return (
    <>
      <MatchDetailHeader />
      <div className="md-skel" aria-busy="true" />
    </>
  );
}
