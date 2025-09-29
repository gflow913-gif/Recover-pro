import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, Send, Users, X } from "lucide-react";
import { useState } from "react";

interface MessageCenterProps {
  targetUsers: string[];
  onSendMessage: (message: string, subject: string) => void;
  onRemoveUser: (userId: string) => void;
  onClearUsers: () => void;
}

export default function MessageCenter({
  targetUsers,
  onSendMessage,
  onRemoveUser,
  onClearUsers
}: MessageCenterProps) {
  const [message, setMessage] = useState('');
  const [subject, setSubject] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    if (!message.trim() || targetUsers.length === 0) return;
    
    setLoading(true);
    console.log('Sending message to users:', targetUsers);
    await new Promise(resolve => setTimeout(resolve, 2000));
    onSendMessage(message, subject);
    setMessage('');
    setSubject('');
    setLoading(false);
  };

  return (
    <Card data-testid="card-message-center">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center gap-2">
          <MessageCircle className="h-5 w-5" />
          Message Center
        </CardTitle>
        <Badge variant="secondary" className="flex items-center gap-1">
          <Users className="h-3 w-3" />
          {targetUsers.length} recipients
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Target Users */}
        {targetUsers.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">Recipients</Label>
              <Button
                size="sm"
                variant="ghost"
                onClick={onClearUsers}
                data-testid="button-clear-recipients"
              >
                Clear All
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
              {targetUsers.map((userId) => (
                <Badge
                  key={userId}
                  variant="outline"
                  className="flex items-center gap-1 pr-1"
                  data-testid={`badge-recipient-${userId}`}
                >
                  <span className="font-mono text-xs truncate max-w-20">
                    {userId.substring(0, 8)}...
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-4 w-4 p-0"
                    onClick={() => onRemoveUser(userId)}
                    data-testid={`button-remove-${userId}`}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              ))}
            </div>
          </div>
        )}
        
        {/* Message Form */}
        <div className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="subject">Subject (Optional)</Label>
            <Input
              id="subject"
              placeholder="Message subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              data-testid="input-subject"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="message">Message</Label>
            <Textarea
              id="message"
              placeholder="Enter your message here..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={6}
              data-testid="textarea-message"
            />
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              {message.length}/2000 characters
            </span>
            <Button
              onClick={handleSend}
              disabled={loading || !message.trim() || targetUsers.length === 0}
              data-testid="button-send-message"
            >
              <Send className="h-4 w-4 mr-2" />
              {loading ? 'Sending...' : 'Send Messages'}
            </Button>
          </div>
        </div>
        
        {/* Warning */}
        {targetUsers.length === 0 && (
          <div className="text-center p-4 text-muted-foreground">
            Select users from the user table to send messages
          </div>
        )}
      </CardContent>
    </Card>
  );
}