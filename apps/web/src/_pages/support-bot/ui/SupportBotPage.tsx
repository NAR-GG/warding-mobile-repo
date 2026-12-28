import './support-bot.css';

import { SupportChat } from './SupportChat';
import { SupportHeader } from './SupportHeader';

export function SupportBotPage() {
  return (
    <>
      <SupportHeader />
      <div className="support-bot" data-hide-nav>
        <SupportChat />
      </div>
    </>
  );
}
