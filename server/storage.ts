import { 
  type User, 
  type InsertUser, 
  type DiscordUser, 
  type InsertDiscordUser,
  type MessageLog,
  type InsertMessageLog,
  type BotConfig,
  type InsertBotConfig
} from "@shared/schema";
import { randomUUID } from "crypto";

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Discord Users
  getDiscordUser(id: string): Promise<DiscordUser | undefined>;
  getAllDiscordUsers(): Promise<DiscordUser[]>;
  getBannedDiscordUsers(): Promise<DiscordUser[]>;
  createDiscordUser(user: InsertDiscordUser): Promise<DiscordUser>;
  updateDiscordUserStatus(id: string, status: "active" | "banned" | "pending", banReason?: string): Promise<void>;
  
  // Message Log
  createMessageLog(log: InsertMessageLog): Promise<MessageLog>;
  getMessageLogs(): Promise<MessageLog[]>;
  
  // Bot Config
  getBotConfig(): Promise<BotConfig | undefined>;
  updateBotConfig(config: InsertBotConfig): Promise<BotConfig>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private discordUsers: Map<string, DiscordUser>;
  private messageLogs: Map<string, MessageLog>;
  private botConfig: BotConfig | undefined;

  constructor() {
    this.users = new Map();
    this.discordUsers = new Map();
    this.messageLogs = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // Discord Users
  async getDiscordUser(id: string): Promise<DiscordUser | undefined> {
    return this.discordUsers.get(id);
  }

  async getAllDiscordUsers(): Promise<DiscordUser[]> {
    return Array.from(this.discordUsers.values());
  }

  async getBannedDiscordUsers(): Promise<DiscordUser[]> {
    return Array.from(this.discordUsers.values()).filter(user => user.status === "banned");
  }

  async createDiscordUser(insertUser: InsertDiscordUser): Promise<DiscordUser> {
    const user: DiscordUser = {
      ...insertUser,
      id: insertUser.username + "#" + insertUser.discriminator, // temporary ID
      avatar: insertUser.avatar || null,
      roles: (insertUser.roles as string[]) || [],
      status: "active",
      banReason: null,
      bannedAt: null
    };
    this.discordUsers.set(user.id, user);
    return user;
  }

  async updateDiscordUserStatus(id: string, status: "active" | "banned" | "pending", banReason?: string): Promise<void> {
    const user = this.discordUsers.get(id);
    if (user) {
      user.status = status;
      user.banReason = banReason || null;
      user.bannedAt = status === "banned" ? new Date() : null;
      this.discordUsers.set(id, user);
    }
  }

  // Message Log
  async createMessageLog(insertLog: InsertMessageLog): Promise<MessageLog> {
    const id = randomUUID();
    const log: MessageLog = {
      ...insertLog,
      id,
      sentAt: new Date(),
      success: insertLog.success ?? false,
      subject: insertLog.subject || null,
      errorMessage: insertLog.errorMessage || null
    };
    this.messageLogs.set(id, log);
    return log;
  }

  async getMessageLogs(): Promise<MessageLog[]> {
    return Array.from(this.messageLogs.values());
  }

  // Bot Config
  async getBotConfig(): Promise<BotConfig | undefined> {
    return this.botConfig;
  }

  async updateBotConfig(insertConfig: InsertBotConfig): Promise<BotConfig> {
    const id = randomUUID();
    const config: BotConfig = {
      ...insertConfig,
      id,
      updatedAt: new Date(),
      autoModeration: insertConfig.autoModeration ?? true,
      logChannel: insertConfig.logChannel || null,
      banReason: insertConfig.banReason || "Violated server rules",
      dmTemplate: insertConfig.dmTemplate || "You have been banned from {server} for: {reason}"
    };
    this.botConfig = config;
    return config;
  }
}

export const storage = new MemStorage();
