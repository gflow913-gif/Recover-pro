import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { discordBot } from "./discord-bot";
import { 
  insertBotConfigSchema, 
  insertMessageLogSchema,
  type BanAllResponse,
  type DMResponse,
  type AutoUnbanResponse,
  type ReInviteResponse
} from "@shared/schema";
import { fileStorage } from "./storage/file-storage";

export async function registerRoutes(app: Express): Promise<Server> {
  // Bot Connection Routes
  app.post("/api/bot/connect", async (req, res) => {
    try {
      const { botToken, serverId } = req.body;
      
      if (!botToken || !serverId) {
        return res.status(400).json({ error: "Bot token and server ID are required" });
      }

      const connected = await discordBot.connect(botToken, serverId);
      
      if (connected) {
        res.json({ success: true, message: "Bot connected successfully" });
      } else {
        res.status(500).json({ error: "Failed to connect bot" });
      }
    } catch (error) {
      console.error("Bot connection error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/bot/disconnect", async (req, res) => {
    try {
      await discordBot.disconnect();
      res.json({ success: true, message: "Bot disconnected" });
    } catch (error) {
      console.error("Bot disconnection error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/bot/status", (req, res) => {
    res.json({ 
      connected: discordBot.isConnected(),
      status: discordBot.isConnected() ? "online" : "offline"
    });
  });

  // Discord User Management Routes
  app.get("/api/discord/users", async (req, res) => {
    try {
      if (!discordBot.isConnected()) {
        return res.status(400).json({ error: "Bot not connected" });
      }

      const members = await discordBot.getGuildMembers();
      res.json(members);
    } catch (error) {
      console.error("Failed to fetch users:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.get("/api/discord/banned-users", async (req, res) => {
    try {
      if (!discordBot.isConnected()) {
        return res.status(400).json({ error: "Bot not connected" });
      }

      const bannedUsers = await discordBot.getBannedUsers();
      res.json(bannedUsers);
    } catch (error) {
      console.error("Failed to fetch banned users:", error);
      res.status(500).json({ error: "Failed to fetch banned users" });
    }
  });

  app.get("/api/discord/stored-banned-users", async (req, res) => {
    try {
      const { fileStorage } = await import("./storage/file-storage");
      const storedUsers = await fileStorage.loadBannedUsers();
      res.json(storedUsers);
    } catch (error) {
      console.error("Failed to fetch stored banned users:", error);
      res.status(500).json({ error: "Failed to fetch stored banned users" });
    }
  });

  // Mass Unban Route
  app.post("/api/discord/unban-all", async (req, res) => {
    try {
      if (!discordBot.isConnected()) {
        return res.status(400).json({ error: "Bot not connected" });
      }

      const result: BanAllResponse = await discordBot.unbanAllUsers();
      res.json(result);
    } catch (error) {
      console.error("Mass unban failed:", error);
      res.status(500).json({ error: "Mass unban operation failed" });
    }
  });

  // Individual User Actions
  app.post("/api/discord/unban/:userId", async (req, res) => {
    try {
      if (!discordBot.isConnected()) {
        return res.status(400).json({ error: "Bot not connected" });
      }

      const { userId } = req.params;
      const success = await discordBot.unbanUser(userId);
      
      if (success) {
        res.json({ success: true, message: "User unbanned successfully" });
      } else {
        res.status(500).json({ error: "Failed to unban user" });
      }
    } catch (error) {
      console.error("Unban user failed:", error);
      res.status(500).json({ error: "Failed to unban user" });
    }
  });

  app.post("/api/discord/ban/:userId", async (req, res) => {
    try {
      if (!discordBot.isConnected()) {
        return res.status(400).json({ error: "Bot not connected" });
      }

      const { userId } = req.params;
      const { reason } = req.body;
      const success = await discordBot.banUser(userId, reason || "Banned by bot");
      
      if (success) {
        res.json({ success: true, message: "User banned successfully" });
      } else {
        res.status(500).json({ error: "Failed to ban user" });
      }
    } catch (error) {
      console.error("Ban user failed:", error);
      res.status(500).json({ error: "Failed to ban user" });
    }
  });

  // Message Routes
  app.post("/api/discord/send-dm", async (req, res) => {
    try {
      if (!discordBot.isConnected()) {
        return res.status(400).json({ error: "Bot not connected" });
      }

      const { userIds, message, subject } = req.body;
      
      if (!userIds || !Array.isArray(userIds) || !message) {
        return res.status(400).json({ error: "User IDs and message are required" });
      }

      const result: DMResponse = await discordBot.sendDMToUsers(userIds, message, subject);
      res.json(result);
    } catch (error) {
      console.error("Send DM failed:", error);
      res.status(500).json({ error: "Failed to send DMs" });
    }
  });

  // Message Log Routes
  app.get("/api/messages/logs", async (req, res) => {
    try {
      const logs = await storage.getMessageLogs();
      res.json(logs);
    } catch (error) {
      console.error("Failed to fetch message logs:", error);
      res.status(500).json({ error: "Failed to fetch message logs" });
    }
  });

  // Auto Unban Route
  app.post("/api/bot/auto-unban", async (req, res) => {
    try {
      if (!discordBot.isConnected()) {
        return res.status(400).json({ error: "Bot not connected" });
      }

      // Fetch all banned users
      const bannedUsers = await discordBot.getBannedUsers();
      const totalBanned = bannedUsers.length;

      if (totalBanned === 0) {
        return res.json({
          totalBanned: 0,
          totalUnbanned: 0,
          errors: []
        });
      }

      // Save banned users to file storage
      const storedUsers = bannedUsers.map(user => ({
        id: user.id,
        username: user.username,
        reason: user.reason,
        unbannedAt: new Date().toISOString()
      }));
      
      await fileStorage.saveBannedUsers(storedUsers);

      // Unban all users
      const result: BanAllResponse = await discordBot.unbanAllUsers();

      const response: AutoUnbanResponse = {
        totalBanned,
        totalUnbanned: result.bannedUsers.length,
        errors: result.errors
      };

      res.json(response);
    } catch (error) {
      console.error("Auto unban failed:", error);
      res.status(500).json({ error: "Auto unban operation failed" });
    }
  });

  // Re-Invite Route
  app.post("/api/bot/reinvite", async (req, res) => {
    try {
      if (!discordBot.isConnected()) {
        return res.status(400).json({ error: "Bot not connected" });
      }

      // Load stored banned users
      const storedUsers = await fileStorage.loadBannedUsers();
      const totalUsers = storedUsers.length;

      if (totalUsers === 0) {
        return res.json({
          totalUsers: 0,
          dmSent: 0,
          dmFailed: 0,
          errors: []
        });
      }

      // Get invite message and link from environment
      const inviteMessage = process.env.INVITE_MESSAGE || "🎉 Great news! You have been unbanned from our Discord server. We'd love to have you back!";
      const inviteLink = process.env.INVITE_LINK || "https://discord.gg/your-server-invite";
      
      const fullMessage = `${inviteMessage}\n\n🔗 **Rejoin here:** ${inviteLink}`;
      const userIds = storedUsers.map(user => user.id);

      // Send DMs using existing functionality
      const result: DMResponse = await discordBot.sendDMToUsers(userIds, fullMessage, "You're Welcome Back!");

      const response: ReInviteResponse = {
        totalUsers,
        dmSent: result.results.filter(r => r.success).length,
        dmFailed: result.results.filter(r => !r.success).length,
        errors: result.results.filter(r => !r.success).map(r => ({
          userId: r.userId,
          error: r.error || "Unknown error"
        }))
      };

      res.json(response);
    } catch (error) {
      console.error("Re-invite failed:", error);
      res.status(500).json({ error: "Re-invite operation failed" });
    }
  });

  // Nuke Notification Route
  app.post("/api/discord/send-nuke-notification", async (req, res) => {
    try {
      if (!discordBot.isConnected()) {
        return res.status(400).json({ error: "Bot not connected" });
      }

      // Get all current server members
      const members = await discordBot.getGuildMembers();
      const activeUserIds = members.map(member => member.user.id);

      // Get stored banned users (previously banned)
      const storedUsers = await fileStorage.loadBannedUsers();
      const storedUserIds = storedUsers.map(user => user.id);

      // Combine all users (active + previously banned)
      const allUserIds = [...activeUserIds, ...storedUserIds];

      if (allUserIds.length === 0) {
        return res.json({
          success: true,
          results: []
        });
      }

      // Create nuke notification message
      const inviteLink = process.env.INVITE_LINK || "https://discord.gg/your-server-invite";
      const nukeMessage = `🚨 **SERVER UPDATE** 🚨

We got nuked! Please join us again.

Our server has been compromised but we're back up and running. We need all our community members to rejoin us!

🔗 **Join us again here:** ${inviteLink}

Thanks for your support and sorry for the inconvenience!`;

      // Send DMs to all users
      const result: DMResponse = await discordBot.sendDMToUsers(allUserIds, nukeMessage, "🚨 Server Nuked - Please Rejoin!");

      res.json(result);
    } catch (error) {
      console.error("Nuke notification failed:", error);
      res.status(500).json({ error: "Nuke notification operation failed" });
    }
  });

  // Bot Configuration Routes
  app.get("/api/bot/config", async (req, res) => {
    try {
      const config = await storage.getBotConfig();
      res.json(config);
    } catch (error) {
      console.error("Failed to fetch bot config:", error);
      res.status(500).json({ error: "Failed to fetch configuration" });
    }
  });

  app.post("/api/bot/config", async (req, res) => {
    try {
      const validation = insertBotConfigSchema.safeParse(req.body);
      
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid configuration data" });
      }

      const config = await storage.updateBotConfig(validation.data);
      res.json(config);
    } catch (error) {
      console.error("Failed to update bot config:", error);
      res.status(500).json({ error: "Failed to update configuration" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
