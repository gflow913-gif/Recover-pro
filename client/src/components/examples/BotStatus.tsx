import BotStatus from '../BotStatus';
import { useState } from 'react';

export default function BotStatusExample() {
  const [isOnline, setIsOnline] = useState(true);

  return (
    <BotStatus
      botName="Discord Manager Bot"
      isOnline={isOnline}
      serverCount={12}
      lastActivity="2 minutes ago"
      onToggleBot={() => setIsOnline(!isOnline)}
      onSettings={() => console.log('Settings clicked')}
    />
  );
}