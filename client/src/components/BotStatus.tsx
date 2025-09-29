import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Bot, Circle, Settings } from "lucide-react";
import { useState } from "react";

interface BotStatusProps {
  botName: string;
  isOnline: boolean;
  serverCount: number;
  lastActivity: string;
  onToggleBot: () => void;
  onSettings: () => void;
}

export default function BotStatus({
  botName,
  isOnline,
  serverCount,
  lastActivity,
  onToggleBot,
  onSettings
}: BotStatusProps) {
  const [loading, setLoading] = useState(false);

  const handleToggle = async () => {
    setLoading(true);
    console.log('Bot toggle triggered');
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API call
    onToggleBot();
    setLoading(false);
  };

  return (
    <Card data-testid="card-bot-status">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center gap-2">
          <Bot className="h-5 w-5" />
          {botName}
        </CardTitle>
        <Button
          size="icon"
          variant="ghost"
          onClick={onSettings}
          data-testid="button-bot-settings"
        >
          <Settings className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Circle
              className={`h-3 w-3 ${
                isOnline ? 'fill-status-online text-status-online' : 'fill-status-offline text-status-offline'
              }`}
            />
            <span className="font-medium">
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </div>
          <Badge variant={isOnline ? "secondary" : "outline"}>
            {serverCount} servers
          </Badge>
        </div>
        
        <div className="text-sm text-muted-foreground">
          Last activity: {lastActivity}
        </div>
        
        <Button
          onClick={handleToggle}
          disabled={loading}
          variant={isOnline ? "destructive" : "default"}
          className="w-full"
          data-testid="button-toggle-bot"
        >
          {loading ? "Processing..." : isOnline ? "Stop Bot" : "Start Bot"}
        </Button>
      </CardContent>
    </Card>
  );
}