import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { discordBot } from "./discord-bot";
import { 
  insertBotConfigSchema, 
  insertMessageLogSchema,
  type BanAllResponse,
  type DMResponse 
} from "@shared/schema";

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
