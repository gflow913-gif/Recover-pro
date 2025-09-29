import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Ban, MessageCircle, Shield, User } from "lucide-react";
import { useState } from "react";

interface UserData {
  id: string;
  username: string;
  discriminator: string;
  avatar?: string;
  roles: string[];
  joinedAt: string;
  status: 'banned' | 'active' | 'pending';
}

interface UserTableProps {
  users: UserData[];
  onBanUser: (userId: string) => void;
  onBanAll: () => void;
  onMessageUser: (userId: string) => void;
  selectedUsers: string[];
  onSelectionChange: (userId: string, selected: boolean) => void;
}

export default function UserTable({
  users,
  onBanUser,
  onBanAll,
  onMessageUser,
  selectedUsers,
  onSelectionChange
}: UserTableProps) {
  const [loading, setLoading] = useState<string | null>(null);

  const handleAction = async (action: () => void, userId?: string) => {
    setLoading(userId || 'all');
    console.log(`Action triggered for user: ${userId || 'all'}`);
    await new Promise(resolve => setTimeout(resolve, 1000));
    action();
    setLoading(null);
  };

  const getInitials = (username: string) => {
    return username.substring(0, 2).toUpperCase();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'banned':
        return <Badge variant="destructive">Banned</Badge>;
      case 'active':
        return <Badge variant="secondary">Active</Badge>;
      case 'pending':
        return <Badge variant="outline">Pending</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  return (
    <Card data-testid="card-user-table">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center gap-2">
          <User className="h-5 w-5" />
          Server Members ({users.length})
        </CardTitle>
        <Button
          variant="default"
          size="sm"
          onClick={() => handleAction(onBanAll)}
          disabled={loading === 'all'}
          data-testid="button-unban-all"
        >
          <Ban className="h-4 w-4 mr-2" />
          {loading === 'all' ? 'Unbanning...' : `Unban All Banned (${users.filter(u => u.status === 'banned').length})`}
        </Button>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {users.map((user) => (
            <div
              key={user.id}
              className={`flex items-center gap-4 p-3 border rounded-md hover-elevate ${
                user.status === 'banned' ? 'bg-red-50 border-red-200 dark:bg-red-950 dark:border-red-800' : ''
              }`}
              data-testid={`row-user-${user.id}`}
            >
              <Checkbox
                checked={selectedUsers.includes(user.id)}
                onCheckedChange={(checked) => 
                  onSelectionChange(user.id, checked as boolean)
                }
                data-testid={`checkbox-user-${user.id}`}
              />
              
              <Avatar className="h-8 w-8">
                {user.avatar ? (
                  <AvatarImage src={user.avatar} alt={user.username} />
                ) : null}
                <AvatarFallback>{getInitials(user.username)}</AvatarFallback>
              </Avatar>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{user.username}</span>
                  <span className="text-muted-foreground text-sm">#{user.discriminator}</span>
                  {getStatusBadge(user.status)}
                </div>
                <div className="text-sm text-muted-foreground font-mono">
                  ID: {user.id}
                </div>
                <div className="text-xs text-muted-foreground">
                  Joined {user.joinedAt}
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                {user.roles.map((role, idx) => (
                  <Badge key={idx} variant="outline" className="text-xs">
                    <Shield className="h-3 w-3 mr-1" />
                    {role}
                  </Badge>
                ))}
              </div>
              
              <div className="flex gap-2">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleAction(() => onMessageUser(user.id), user.id)}
                  disabled={loading === user.id}
                  data-testid={`button-message-${user.id}`}
                >
                  <MessageCircle className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleAction(() => onBanUser(user.id), user.id)}
                  disabled={loading === user.id}
                  data-testid={`button-action-${user.id}`}
                  title={user.status === 'banned' ? 'Unban User' : 'Ban User'}
                >
                  <Ban className={`h-4 w-4 ${user.status === 'banned' ? 'text-green-600' : 'text-red-600'}`} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}