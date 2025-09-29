import { useState } from "react";
import ConfigPanel from "@/components/ConfigPanel";

// TODO: remove mock functionality
const mockConfig = {
  botToken: '',
  serverId: '',
  autoModeration: true,
  logChannel: 'moderation',
  banReason: 'Violated server rules',
  dmTemplate: 'You have been banned from {server} for: {reason}'
};

export default function Config() {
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
    <div className="p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Configuration</h1>
        <p className="text-muted-foreground">
          Configure your Discord bot settings and connection
        </p>
      </div>

      <ConfigPanel
        config={config}
        onConfigUpdate={handleConfigUpdate}
        onTestConnection={handleTestConnection}
        connectionStatus={connectionStatus}
      />
    </div>
  );
}