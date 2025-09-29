import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const discordUsers = pgTable("discord_users", {
  id: varchar("id").primaryKey(), // Discord user ID
  username: text("username").notNull(),
  discriminator: text("discriminator").notNull(),
  avatar: text("avatar"),
  roles: json("roles").$type<string[]>().default([]),
  joinedAt: timestamp("joined_at").notNull(),
  status: text("status").$type<"active" | "banned" | "pending">().notNull().default("active"),
  banReason: text("ban_reason"),
  bannedAt: timestamp("banned_at"),
});

export const messageLog = pgTable("message_log", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  targetUserId: varchar("target_user_id").notNull(),
  subject: text("subject"),
  message: text("message").notNull(),
  sentAt: timestamp("sent_at").notNull().default(sql`now()`),
  success: boolean("success").notNull().default(false),
  errorMessage: text("error_message"),
});

export const botConfig = pgTable("bot_config", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  serverId: text("server_id").notNull(),
  autoModeration: boolean("auto_moderation").notNull().default(true),
  logChannel: text("log_channel"),
  banReason: text("ban_reason").notNull().default("Violated server rules"),
  dmTemplate: text("dm_template").notNull().default("You have been banned from {server} for: {reason}"),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertDiscordUserSchema = createInsertSchema(discordUsers).omit({
  id: true,
});

export const insertMessageLogSchema = createInsertSchema(messageLog).omit({
  id: true,
  sentAt: true,
});

export const insertBotConfigSchema = createInsertSchema(botConfig).omit({
  id: true,
  updatedAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type DiscordUser = typeof discordUsers.$inferSelect;
export type InsertDiscordUser = z.infer<typeof insertDiscordUserSchema>;
export type MessageLog = typeof messageLog.$inferSelect;
export type InsertMessageLog = z.infer<typeof insertMessageLogSchema>;
export type BotConfig = typeof botConfig.$inferSelect;
export type InsertBotConfig = z.infer<typeof insertBotConfigSchema>;

// Discord API response types
export interface DiscordGuildMember {
  user: {
    id: string;
    username: string;
    discriminator: string;
    avatar?: string;
  };
  roles: string[];
  joined_at: string;
}

export interface BanAllResponse {
  success: boolean;
  bannedUsers: string[];
  errors: { userId: string; error: string }[];
}

export interface DMResponse {
  success: boolean;
  results: { userId: string; success: boolean; error?: string }[];
}

export interface AutoUnbanResponse {
  totalBanned: number;
  totalUnbanned: number;
  errors: { userId: string; error: string }[];
}

export interface ReInviteResponse {
  totalUsers: number;
  dmSent: number;
  dmFailed: number;
  errors: { userId: string; error: string }[];
}
