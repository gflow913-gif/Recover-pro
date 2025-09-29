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

interface AutoUnbanResponse {
  totalBanned: number;
  totalUnbanned: number;
  errors: { userId: string; error: string }[];
}

interface ReInviteResponse {
  totalUsers: number;
  dmSent: number;
  dmFailed: number;
  errors: { userId: string; error: string }[];
}

export default function Dashboard() {
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [targetUsers, setTargetUsers] = useState<string[]>([]);
  const [storedBannedCount, setStoredBannedCount] = useState<number>(0);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Bot connection state
  const [botToken, setBotToken] = useState("");
  const [serverId, setServerId] = useState("");

  // Fetch bot status
  const { data: botStatus, refetch: refetchBotStatus } = useQuery<BotStatusResponse>({
    queryKey: ['/api/bot/status'],
    refetchInterval: 5000, // Poll every 5 seconds
  });

  // Bot connection mutations
  const connectBotMutation = useMutation({
    mutationFn: async ({ botToken, serverId }: { botToken: string; serverId: string }) => {
      const response = await apiRequest('POST', '/api/bot/connect', { botToken, serverId });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Bot Connected",
        description: "Discord bot connected successfully!",
      });
      refetchBotStatus();
    },
    onError: () => {
      toast({
        title: "Connection Failed",
        description: "Failed to connect Discord bot. Check your token and server ID.",
        variant: "destructive",
      });
    },
  });

  const disconnectBotMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/bot/disconnect');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Bot Disconnected",
        description: "Discord bot disconnected successfully!",
      });
      refetchBotStatus();
    },
    onError: () => {
      toast({
        title: "Disconnection Failed",
        description: "Failed to disconnect Discord bot.",
        variant: "destructive",
      });
    },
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

  // Fetch stored banned users count
  useEffect(() => {
    const fetchStoredCount = async () => {
      try {
        const response = await fetch('/api/discord/stored-banned-users');
        const storedUsers = await response.json();
        setStoredBannedCount(storedUsers.length);
      } catch (error) {
        console.error('Failed to fetch stored banned users count:', error);
      }
    };

    if (botStatus?.connected) {
      fetchStoredCount();
    }
  }, [botStatus?.connected]);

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

  // Auto Unban mutation
  const autoUnbanMutation = useMutation<AutoUnbanResponse>({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/bot/auto-unban');
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Auto Unban Complete",
        description: `Found ${data.totalBanned} banned users, unbanned ${data.totalUnbanned}. ${data.errors.length} errors.`,
      });
      refetchBannedUsers();
      refetchUsers();
    },
    onError: () => {
      toast({
        title: "Auto Unban Failed",
        description: "Failed to complete auto unban operation.",
        variant: "destructive",
      });
    },
  });

  // Re-Invite mutation
  const reInviteMutation = useMutation<DMResponse>({
    mutationFn: async () => {
      // First get stored banned users
      const storedResponse = await fetch('/api/discord/stored-banned-users');
      const storedUsers = await storedResponse.json();
      
      if (storedUsers.length === 0) {
        throw new Error('No stored banned users found');
      }

      // Send DM to all stored users
      const userIds = storedUsers.map(user => user.id);
      const inviteMessage = "🎉 Great news! You have been unbanned from our Discord server. We'd love to have you back! Feel free to rejoin us and be part of our community again. Thanks for your understanding!";
      
      const response = await apiRequest('POST', '/api/discord/send-dm', { 
        userIds, 
        message: inviteMessage,
        subject: "You're Welcome Back!"
      });
      return response.json();
    },
    onSuccess: (data) => {
      const successCount = data.results.filter(r => r.success).length;
      const totalCount = data.results.length;
      toast({
        title: "Re-Invite Complete",
        description: `Sent invites to ${successCount} out of ${totalCount} previously banned users.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Re-Invite Failed",
        description: error.message || "Failed to send re-invites.",
        variant: "destructive",
      });
    },
  });

  // Nuke Notification mutation
  const nukeNotificationMutation = useMutation<DMResponse>({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/discord/send-nuke-notification');
      return response.json();
    },
    onSuccess: (data) => {
      const successCount = data.results.filter(r => r.success).length;
      const totalCount = data.results.length;
      toast({
        title: "Nuke Notification Complete",
        description: `Sent notification to ${successCount} out of ${totalCount} users.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Nuke Notification Failed",
        description: error.message || "Failed to send nuke notifications.",
        variant: "destructive",
      });
    },
  });

  // Convert Discord users to format expected by UserTable (active users)
  const activeUsers = discordUsers.map((member: DiscordUser) => ({
    id: member.user.id,
    username: member.user.username,
    discriminator: member.user.discriminator,
    avatar: member.user.avatar,
    roles: member.roles,
    joinedAt: new Date(member.joined_at).toLocaleDateString(),
    status: 'active' as const,
  }));

  // Convert banned users to format expected by UserTable
  const bannedTableUsers = bannedUsers.map((user: BannedUser) => ({
    id: user.id,
    username: user.username,
    discriminator: '0000', // Banned users don't have discriminator in the API
    avatar: undefined,
    roles: [],
    joinedAt: 'Unknown',
    status: 'banned' as const,
  }));

  // Combine active and banned users
  const tableUsers = [...activeUsers, ...bannedTableUsers];

  const handleUnbanAll = () => {
    if (bannedUsers.length === 0) {
      toast({
        title: "No Banned Users",
        description: "There are no banned users to unban.",
        variant: "destructive",
      });
      return;
    }
    unbanAllMutation.mutate();
  };

  const handleAutoUnban = () => {
    autoUnbanMutation.mutate();
  };

  const handleReInvite = () => {
    reInviteMutation.mutate();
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
      const inviteMessage = message || "🎉 Great news! You have been unbanned from our Discord server. We'd love to have you back! Feel free to rejoin us and be part of our community again. Thanks for your understanding!";
      sendDMMutation.mutate({ 
        userIds: targetUsers, 
        message: inviteMessage, 
        subject: subject || "You're Welcome Back!" 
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

  const getAllUserIds = async () => {
    const allIds = {
      active: discordUsers.map(member => member.user.id),
      currentlyBanned: bannedUsers.map(user => user.id),
      previouslyBanned: []
    };

    try {
      const response = await fetch('/api/discord/stored-banned-users');
      const storedUsers = await response.json();
      allIds.previouslyBanned = storedUsers.map(user => user.id);
    } catch (error) {
      console.error('Failed to fetch stored banned users:', error);
    }

    return allIds;
  };

  const handleConnectBot = () => {
    if (botToken && serverId) {
      connectBotMutation.mutate({ botToken, serverId });
    } else {
      toast({
        title: "Missing Information",
        description: "Please enter both bot token and server ID.",
        variant: "destructive",
      });
    }
  };

  const handleDisconnectBot = () => {
    disconnectBotMutation.mutate();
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
        {/* Bot Connection Row */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Bot Connection</h3>
            <div className="space-y-2">
              <input
                type="text"
                placeholder="Bot Token"
                value={botToken}
                onChange={(e) => setBotToken(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="text"
                placeholder="Server ID"
                value={serverId}
                onChange={(e) => setServerId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex gap-2">
                {!botStatus?.connected ? (
                  <Button 
                    onClick={handleConnectBot}
                    disabled={connectBotMutation.isPending || !botToken || !serverId}
                    className="flex-1"
                  >
                    {connectBotMutation.isPending ? "Connecting..." : "Connect Bot"}
                  </Button>
                ) : (
                  <Button 
                    onClick={handleDisconnectBot}
                    disabled={disconnectBotMutation.isPending}
                    variant="destructive"
                    className="flex-1"
                  >
                    {disconnectBotMutation.isPending ? "Disconnecting..." : "Disconnect Bot"}
                  </Button>
                )}
              </div>
            </div>
          </div>
          
          <div>
            <BotStatus
              botName="Discord Manager Bot"
              isOnline={botStatus?.connected || false}
              serverCount={discordUsers.length}
              lastActivity={botStatus?.connected ? "Connected" : "Disconnected"}
              onToggleBot={botStatus?.connected ? handleDisconnectBot : handleConnectBot}
              onSettings={() => console.log('Settings clicked')}
            />
          </div>
        </div>

        {/* Action Buttons Row */}
        <div className="flex gap-4 flex-wrap">
          <Button 
            onClick={handleAutoUnban}
            variant="default"
            disabled={!botStatus?.connected || autoUnbanMutation.isPending || bannedUsers.length === 0}
            data-testid="button-auto-unban"
          >
            {autoUnbanMutation.isPending ? "Processing..." : `Auto Unban (${bannedUsers.length})`}
          </Button>
          
          <Button 
            onClick={() => {
              fetch('/api/discord/stored-banned-users')
                .then(res => res.json())
                .then(data => {
                  console.log('Stored Banned User IDs:', data.map(u => u.id));
                  toast({
                    title: "Stored User IDs",
                    description: `${data.length} user IDs logged to console. Check browser dev tools.`,
                  });
                });
            }}
            variant="outline"
            disabled={!botStatus?.connected}
            data-testid="button-view-stored-ids"
          >
            View Stored IDs
          </Button>
          <Button 
            onClick={() => setTargetUsers(bannedUsers.map(u => u.id))}
            variant="outline"
            disabled={!botStatus?.connected || bannedUsers.length === 0}
            data-testid="button-message-all-banned"
          >
            Message All Banned ({bannedUsers.length})
          </Button>
          <Button 
            onClick={async () => {
              try {
                const response = await fetch('/api/discord/stored-banned-users');
                const storedUsers = await response.json();
                const userIds = storedUsers.map(user => user.id);
                setTargetUsers(prev => Array.from(new Set([...prev, ...userIds])));
                toast({
                  title: "Users Added",
                  description: `Added ${userIds.length} previously banned users to message list.`,
                });
              } catch (error) {
                toast({
                  title: "Failed",
                  description: "Could not load previously banned users.",
                  variant: "destructive",
                });
              }
            }}
            variant="outline"
            disabled={!botStatus?.connected || storedBannedCount === 0}
            data-testid="button-load-stored-users"
          >
            Load Previously Banned ({storedBannedCount})
          </Button>
          <Button 
            onClick={handleReInvite}
            variant="secondary"
            disabled={!botStatus?.connected || reInviteMutation.isPending || storedBannedCount === 0}
            data-testid="button-re-invite"
          >
            {reInviteMutation.isPending ? "Sending..." : `Re-Invite Previously Banned (${storedBannedCount})`}
          </Button>
          <Button 
            onClick={() => nukeNotificationMutation.mutate()}
            variant="destructive"
            disabled={!botStatus?.connected || nukeNotificationMutation.isPending}
            data-testid="button-nuke-notification"
          >
            {nukeNotificationMutation.isPending ? "Sending..." : "Send Nuke Notification"}
          </Button>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* User Management */}
          <UserTable
            users={tableUsers}
            onBanUser={(userId) => {
              const user = tableUsers.find(u => u.id === userId);
              if (user?.status === 'banned') {
                // Unban this user
                fetch('/api/discord/unban/' + userId, { method: 'POST' })
                  .then(() => {
                    toast({
                      title: "User Unbanned",
                      description: "User has been unbanned successfully.",
                    });
                    refetchBannedUsers();
                    refetchUsers();
                  })
                  .catch(() => {
                    toast({
                      title: "Unban Failed",
                      description: "Failed to unban user.",
                      variant: "destructive",
                    });
                  });
              } else {
                console.log('Ban user:', userId);
              }
            }}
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