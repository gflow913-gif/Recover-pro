import { useState } from "react";
import BotStatus from "@/components/BotStatus";
import UserTable from "@/components/UserTable";
import MessageCenter from "@/components/MessageCenter";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

// TODO: remove mock functionality
type MockUser = {
  id: string;
  username: string;
  discriminator: string;
  avatar?: string;
  roles: string[];
  joinedAt: string;
  status: 'banned' | 'active' | 'pending';
};

const mockUsers: MockUser[] = [
  {
    id: '123456789012345678',
    username: 'john_doe',
    discriminator: '1234',
    avatar: undefined,
    roles: ['Member', 'Verified'],
    joinedAt: '2 months ago',
    status: 'active'
  },
  {
    id: '987654321098765432',
    username: 'jane_smith',
    discriminator: '5678',
    avatar: undefined,
    roles: ['Admin', 'Moderator'],
    joinedAt: '6 months ago',
    status: 'active'
  },
  {
    id: '456789123456789123',
    username: 'test_user',
    discriminator: '9999',
    avatar: undefined,
    roles: ['Member'],
    joinedAt: '1 week ago',
    status: 'active'
  },
  {
    id: '789123456789123456',
    username: 'moderator_bob',
    discriminator: '0001',
    avatar: undefined,
    roles: ['Moderator', 'Trusted'],
    joinedAt: '8 months ago',
    status: 'active'
  }
];

export default function Dashboard() {
  const [botOnline, setBotOnline] = useState(true);
  const [users, setUsers] = useState(mockUsers);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [targetUsers, setTargetUsers] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const handleBotToggle = () => {
    setBotOnline(!botOnline);
  };

  const handleBanUser = (userId: string) => {
    setUsers(prev => prev.map(user => 
      user.id === userId ? { ...user, status: 'banned' as const } : user
    ));
    // Add banned user to message targets
    setTargetUsers(prev => Array.from(new Set([...prev, userId])));
  };

  const handleBanAll = () => {
    const activeUserIds = users.filter(u => u.status === 'active').map(u => u.id);
    setUsers(prev => prev.map(user => ({ ...user, status: 'banned' as const })));
    // Add all banned users to message targets
    setTargetUsers(prev => Array.from(new Set([...prev, ...activeUserIds])));
  };

  const handleMessageUser = (userId: string) => {
    setTargetUsers(prev => Array.from(new Set([...prev, userId])));
  };

  const handleSelectionChange = (userId: string, selected: boolean) => {
    setSelectedUsers(prev => 
      selected 
        ? [...prev, userId]
        : prev.filter(id => id !== userId)
    );
  };

  const handleSendMessage = (message: string, subject: string) => {
    console.log('Sending message:', { message, subject, to: targetUsers });
    setTargetUsers([]);
  };

  const handleRemoveTargetUser = (userId: string) => {
    setTargetUsers(prev => prev.filter(id => id !== userId));
  };

  const handleClearTargetUsers = () => {
    setTargetUsers([]);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    console.log('Refreshing data...');
    await new Promise(resolve => setTimeout(resolve, 1000));
    setRefreshing(false);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Monitor and manage your Discord bot operations
          </p>
        </div>
        <Button 
          onClick={handleRefresh} 
          disabled={refreshing}
          variant="outline"
          data-testid="button-refresh"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      <div className="grid gap-6">
        {/* Bot Status Row */}
        <div className="max-w-md">
          <BotStatus
            botName="Discord Manager Bot"
            isOnline={botOnline}
            serverCount={12}
            lastActivity="2 minutes ago"
            onToggleBot={handleBotToggle}
            onSettings={() => console.log('Settings clicked')}
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* User Management */}
          <UserTable
            users={users}
            onBanUser={handleBanUser}
            onBanAll={handleBanAll}
            onMessageUser={handleMessageUser}
            selectedUsers={selectedUsers}
            onSelectionChange={handleSelectionChange}
          />

          {/* Message Center */}
          <MessageCenter
            targetUsers={targetUsers}
            onSendMessage={handleSendMessage}
            onRemoveUser={handleRemoveTargetUser}
            onClearUsers={handleClearTargetUsers}
          />
        </div>
      </div>
    </div>
  );
}