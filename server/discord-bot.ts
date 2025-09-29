import { Client, GatewayIntentBits, Guild, User, GuildMember } from 'discord.js';
import { storage } from './storage';
import type { BanAllResponse, DMResponse, DiscordGuildMember } from '@shared/schema';

class DiscordBot {
  private client: Client;
  private isReady: boolean = false;
  private guild: Guild | null = null;

  constructor() {
    this.client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildBans,
        GatewayIntentBits.DirectMessages,
      ],
    });

    this.setupEventHandlers();
  }

  private setupEventHandlers() {
    this.client.once('ready', () => {
      console.log(`Discord bot ready! Logged in as ${this.client.user?.tag}`);
      this.isReady = true;
    });

    this.client.on('error', (error) => {
      console.error('Discord client error:', error);
    });
  }

  async connect(token: string, serverId: string): Promise<boolean> {
    try {
      await this.client.login(token);
      
      // Wait for ready event
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Connection timeout')), 10000);
        
        const checkReady = () => {
          if (this.isReady) {
            clearTimeout(timeout);
            resolve();
          } else {
            setTimeout(checkReady, 100);
          }
        };
        checkReady();
      });

      // Get the guild
      this.guild = this.client.guilds.cache.get(serverId) || null;
      if (!this.guild) {
        throw new Error('Guild not found or bot not in server');
      }

      return true;
    } catch (error) {
      console.error('Failed to connect Discord bot:', error);
      return false;
    }
  }

  async disconnect(): Promise<void> {
    this.client.destroy();
    this.isReady = false;
    this.guild = null;
  }

  isConnected(): boolean {
    return this.isReady && this.guild !== null;
  }

  async getGuildMembers(): Promise<DiscordGuildMember[]> {
    if (!this.guild) throw new Error('Bot not connected to guild');

    try {
      const members = await this.guild.members.fetch();
      return members.map(member => ({
        user: {
          id: member.user.id,
          username: member.user.username,
          discriminator: member.user.discriminator,
          avatar: member.user.avatar || undefined,
        },
        roles: member.roles.cache.map(role => role.name).filter(name => name !== '@everyone'),
        joined_at: member.joinedAt?.toISOString() || new Date().toISOString(),
      }));
    } catch (error) {
      console.error('Failed to fetch guild members:', error);
      throw error;
    }
  }

  async getBannedUsers(): Promise<{ id: string; username: string; reason: string | null }[]> {
    if (!this.guild) throw new Error('Bot not connected to guild');

    try {
      const bans = await this.guild.bans.fetch();
      return bans.map(ban => ({
        id: ban.user.id,
        username: ban.user.username,
        reason: ban.reason || null,
      }));
    } catch (error) {
      console.error('Failed to fetch banned users:', error);
      throw error;
    }
  }

  async unbanAllUsers(): Promise<BanAllResponse> {
    if (!this.guild) throw new Error('Bot not connected to guild');

    try {
      const bannedUsers = await this.getBannedUsers();
      const unbannedUsers: string[] = [];
      const errors: { userId: string; error: string }[] = [];

      console.log(`Starting mass unban of ${bannedUsers.length} users...`);

      // First, save all banned users to file storage before unbanning
      const { fileStorage } = await import('./storage/file-storage');
      const storedBannedUsers = bannedUsers.map(user => ({
        id: user.id,
        username: user.username,
        reason: user.reason,
        unbannedAt: new Date().toISOString(),
      }));
      await fileStorage.saveBannedUsers(storedBannedUsers);
      console.log(`Saved ${storedBannedUsers.length} banned users to storage for future messaging`);

      for (const bannedUser of bannedUsers) {
        try {
          await this.guild.members.unban(bannedUser.id, 'Mass unban operation');
          unbannedUsers.push(bannedUser.id);
          
          // Update storage
          await storage.updateDiscordUserStatus(bannedUser.id, 'active');
          
          console.log(`Unbanned user: ${bannedUser.username} (${bannedUser.id})`);
          
          // Add small delay to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 1000));
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          errors.push({ userId: bannedUser.id, error: errorMessage });
          console.error(`Failed to unban ${bannedUser.username}:`, errorMessage);
        }
      }

      return {
        success: errors.length === 0,
        bannedUsers: unbannedUsers,
        errors,
      };
    } catch (error) {
      console.error('Mass unban operation failed:', error);
      throw error;
    }
  }

  async sendDMToUsers(userIds: string[], message: string, subject?: string): Promise<DMResponse> {
    const results: { userId: string; success: boolean; error?: string }[] = [];

    console.log(`Sending DMs to ${userIds.length} users...`);

    for (const userId of userIds) {
      try {
        const user = await this.client.users.fetch(userId);
        
        let fullMessage = message;
        if (subject) {
          fullMessage = `**${subject}**\n\n${message}`;
        }
        
        await user.send(fullMessage);
        results.push({ userId, success: true });
        
        // Log the message
        await storage.createMessageLog({
          targetUserId: userId,
          subject: subject || null,
          message: message,
          success: true,
          errorMessage: null,
        });
        
        console.log(`DM sent to user: ${user.username} (${userId})`);
        
        // Add delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        results.push({ userId, success: false, error: errorMessage });
        
        // Log the failed message
        await storage.createMessageLog({
          targetUserId: userId,
          subject: subject || null,
          message: message,
          success: false,
          errorMessage: errorMessage,
        });
        
        console.error(`Failed to send DM to ${userId}:`, errorMessage);
      }
    }

    return {
      success: results.every(r => r.success),
      results,
    };
  }

  async banUser(userId: string, reason: string = 'Banned by bot'): Promise<boolean> {
    if (!this.guild) throw new Error('Bot not connected to guild');

    try {
      await this.guild.members.ban(userId, { reason });
      await storage.updateDiscordUserStatus(userId, 'banned', reason);
      return true;
    } catch (error) {
      console.error(`Failed to ban user ${userId}:`, error);
      return false;
    }
  }

  async unbanUser(userId: string): Promise<boolean> {
    if (!this.guild) throw new Error('Bot not connected to guild');

    try {
      await this.guild.members.unban(userId, 'Unbanned by bot');
      await storage.updateDiscordUserStatus(userId, 'active');
      return true;
    } catch (error) {
      console.error(`Failed to unban user ${userId}:`, error);
      return false;
    }
  }
}

export const discordBot = new DiscordBot();