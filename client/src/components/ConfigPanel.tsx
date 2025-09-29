import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Settings, Server, Key, Shield } from "lucide-react";
import { useState } from "react";

interface ConfigData {
  botToken: string;
  serverId: string;
  autoModeration: boolean;
  logChannel: string;
  banReason: string;
  dmTemplate: string;
}

interface ConfigPanelProps {
  config: ConfigData;
  onConfigUpdate: (config: ConfigData) => void;
  onTestConnection: () => void;
  connectionStatus: 'connected' | 'disconnected' | 'testing';
}

export default function ConfigPanel({
  config,
  onConfigUpdate,
  onTestConnection,
  connectionStatus
}: ConfigPanelProps) {
  const [localConfig, setLocalConfig] = useState(config);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    console.log('Saving configuration:', localConfig);
    await new Promise(resolve => setTimeout(resolve, 1000));
    onConfigUpdate(localConfig);
    setSaving(false);
  };

  const updateConfig = (field: keyof ConfigData, value: any) => {
    setLocalConfig(prev => ({ ...prev, [field]: value }));
  };

  const getStatusBadge = () => {
    switch (connectionStatus) {
      case 'connected':
        return <Badge variant="secondary" className="bg-status-online text-white">Connected</Badge>;
      case 'testing':
        return <Badge variant="outline">Testing...</Badge>;
      case 'disconnected':
      default:
        return <Badge variant="destructive">Disconnected</Badge>;
    }
  };

  return (
    <Card data-testid="card-config-panel">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Bot Configuration
        </CardTitle>
        {getStatusBadge()}
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Connection Settings */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium flex items-center gap-2">
            <Key className="h-4 w-4" />
            Connection Settings
          </h3>
          
          <div className="space-y-2">
            <Label htmlFor="bot-token">Bot Token</Label>
            <Input
              id="bot-token"
              type="password"
              placeholder="Enter your Discord bot token"
              value={localConfig.botToken}
              onChange={(e) => updateConfig('botToken', e.target.value)}
              data-testid="input-bot-token"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="server-id">Server ID</Label>
            <Input
              id="server-id"
              placeholder="Enter Discord server ID"
              value={localConfig.serverId}
              onChange={(e) => updateConfig('serverId', e.target.value)}
              data-testid="input-server-id"
            />
          </div>
          
          <Button
            onClick={onTestConnection}
            disabled={connectionStatus === 'testing' || !localConfig.botToken}
            variant="outline"
            className="w-full"
            data-testid="button-test-connection"
          >
            <Server className="h-4 w-4 mr-2" />
            {connectionStatus === 'testing' ? 'Testing Connection...' : 'Test Connection'}
          </Button>
        </div>
        
        {/* Moderation Settings */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Moderation Settings
          </h3>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="auto-mod">Auto Moderation</Label>
              <p className="text-xs text-muted-foreground">
                Automatically moderate content
              </p>
            </div>
            <Switch
              id="auto-mod"
              checked={localConfig.autoModeration}
              onCheckedChange={(checked) => updateConfig('autoModeration', checked)}
              data-testid="switch-auto-moderation"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="log-channel">Log Channel</Label>
            <Select
              value={localConfig.logChannel}
              onValueChange={(value) => updateConfig('logChannel', value)}
            >
              <SelectTrigger data-testid="select-log-channel">
                <SelectValue placeholder="Select log channel" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="general">#general</SelectItem>
                <SelectItem value="moderation">#moderation</SelectItem>
                <SelectItem value="bot-logs">#bot-logs</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="ban-reason">Default Ban Reason</Label>
            <Input
              id="ban-reason"
              placeholder="Violated server rules"
              value={localConfig.banReason}
              onChange={(e) => updateConfig('banReason', e.target.value)}
              data-testid="input-ban-reason"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="dm-template">DM Template</Label>
            <Input
              id="dm-template"
              placeholder="You have been banned from {server} for: {reason}"
              value={localConfig.dmTemplate}
              onChange={(e) => updateConfig('dmTemplate', e.target.value)}
              data-testid="input-dm-template"
            />
          </div>
        </div>
        
        <Button
          onClick={handleSave}
          disabled={saving}
          className="w-full"
          data-testid="button-save-config"
        >
          {saving ? 'Saving...' : 'Save Configuration'}
        </Button>
      </CardContent>
    </Card>
  );
}