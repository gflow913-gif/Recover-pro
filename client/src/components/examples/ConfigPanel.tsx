import ConfigPanel from '../ConfigPanel';
import { useState } from 'react';

// TODO: remove mock functionality
const mockConfig = {
  botToken: '',
  serverId: '',
  autoModeration: true,
  logChannel: 'moderation',
  banReason: 'Violated server rules',
  dmTemplate: 'You have been banned from {server} for: {reason}'
};

export default function ConfigPanelExample() {
  const [config, setConfig] = useState(mockConfig);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected' | 'testing'>('disconnected');

  const handleConfigUpdate = (newConfig: typeof config) => {
    setConfig(newConfig);
    console.log('Configuration updated:', newConfig);
  };

  const handleTestConnection = async () => {
    setConnectionStatus('testing');
    await new Promise(resolve => setTimeout(resolve, 2000));
    setConnectionStatus(config.botToken ? 'connected' : 'disconnected');
  };

  return (
    <ConfigPanel
      config={config}
      onConfigUpdate={handleConfigUpdate}
      onTestConnection={handleTestConnection}
      connectionStatus={connectionStatus}
    />
  );
}