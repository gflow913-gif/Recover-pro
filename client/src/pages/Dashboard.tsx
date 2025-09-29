import { useState, useEffect } from "react";
import BotStatus from "@/components/BotStatus";
import UserTable from "@/components/UserTable";
import MessageCenter from "@/components/MessageCenter";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface DiscordUser {
  user: {
    id: string;
    username: string;
    discriminator: string;
    avatar?: string;
  };
  roles: string[];
  joined_at: string;
}

interface BannedUser {
  id: string;
  username: string;
  reason: string | null;
}

interface BotStatusResponse {
  connected: boolean;
  status: string;
}

interface UnbanResponse {
  success: boolean;
  bannedUsers: string[];
  errors: { userId: string; error: string }[];
}

interface DMResponse {
  success: boolean;
  results: { userId: string; success: boolean; error?: string }[];
}

export default function Dashboard() {
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [targetUsers, setTargetUsers] = useState<string[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch bot status
  const { data: botStatus, refetch: refetchBotStatus } = useQuery<BotStatusResponse>({
    queryKey: ['/api/bot/status'],
    refetchInterval: 5000, // Poll every 5 seconds
  });

  // Fetch Discord users
  const { data: discordUsers = [], refetch: refetchUsers, isLoading: usersLoading } = useQuery<DiscordUser[]>({
    queryKey: ['/api/discord/users'],
    enabled: botStatus?.connected === true,
  });

  // Fetch banned users
  const { data: bannedUsers = [], refetch: refetchBannedUsers } = useQuery<BannedUser[]>({
    queryKey: ['/api/discord/banned-users'],
    enabled: botStatus?.connected === true,
  });

  // Mass unban mutation
  const unbanAllMutation = useMutation<UnbanResponse>({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/discord/unban-all');
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Mass Unban Complete",
        description: `Unbanned ${data.bannedUsers.length} users. ${data.errors.length} errors.`,
      });
      if (data.bannedUsers.length > 0) {
        setTargetUsers(prev => Array.from(new Set([...prev, ...data.bannedUsers])));
      }
      refetchBannedUsers();
      refetchUsers();
    },
    onError: (error) => {
      toast({
        title: "Mass Unban Failed",
        description: "Failed to complete mass unban operation.",
        variant: "destructive",
      });
    },
  });

  // Send DM mutation
  const sendDMMutation = useMutation<DMResponse, Error, { userIds: string[], message: string, subject?: string }>({
    mutationFn: async ({ userIds, message, subject }) => {
      const response = await apiRequest('POST', '/api/discord/send-dm', { userIds, message, subject });
      return response.json();
    },
    onSuccess: (data) => {
      const successCount = data.results.filter(r => r.success).length;
      toast({
        title: "Messages Sent",
        description: `Successfully sent ${successCount} out of ${data.results.length} messages.`,
      });
    },
    onError: () => {
      toast({
        title: "Send Messages Failed",
        description: "Failed to send DMs.",
        variant: "destructive",
      });
    },
  });

  // Convert Discord users to format expected by UserTable
  const tableUsers = discordUsers.map((member: DiscordUser) => ({
    id: member.user.id,
    username: member.user.username,
    discriminator: member.user.discriminator,
    avatar: member.user.avatar,
    roles: member.roles,
    joinedAt: new Date(member.joined_at).toLocaleDateString(),
    status: 'active' as const, // All fetched users are active (not banned)
  }));

  const handleUnbanAll = () => {
    unbanAllMutation.mutate();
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
    if (targetUsers.length > 0) {
      // Add a special invitation message for unbanned users
      const inviteMessage = message || \"🎉 Great news! You have been unbanned from our Discord server. We'd love to have you back! Feel free to rejoin us and be part of our community again. Thanks for your understanding!\";
      sendDMMutation.mutate({ 
        userIds: targetUsers, 
        message: inviteMessage, 
        subject: subject || \"You're Welcome Back!\" 
      });
      setTargetUsers([]);
    }
  };

  const handleRemoveTargetUser = (userId: string) => {
    setTargetUsers(prev => prev.filter(id => id !== userId));
  };

  const handleClearTargetUsers = () => {
    setTargetUsers([]);
  };

  const handleRefresh = async () => {
    await Promise.all([
      refetchBotStatus(),
      refetchUsers(),
      refetchBannedUsers(),
    ]);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Discord Unban Manager</h1>
          <p className="text-muted-foreground">
            Mass unban users and send them invitation messages
          </p>
        </div>
        <Button 
          onClick={handleRefresh}
          variant="outline"
          data-testid="button-refresh"
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      <div className="grid gap-6">
        {/* Bot Status Row */}
        <div className="max-w-md">
          <BotStatus
            botName="Discord Manager Bot"
            isOnline={botStatus?.connected || false}
            serverCount={discordUsers.length}
            lastActivity={botStatus?.connected ? "Connected" : "Disconnected"}
            onToggleBot={() => console.log('Toggle bot - configure in settings')}
            onSettings={() => console.log('Settings clicked')}
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* User Management */}
          <UserTable
            users={tableUsers}
            onBanUser={(userId) => console.log('Ban user:', userId)}
            onBanAll={handleUnbanAll}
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