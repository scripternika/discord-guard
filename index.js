
import { Client, GatewayIntentBits, AuditLogEvent } from "discord.js";
import express from "express";
import fs from "fs";
import config from "./config.json" assert { type: "json" };

const app = express();
app.get("/", (req, res) => res.send("Guard aktif"));
app.listen(3000);

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers
  ]
});

const whitelist = JSON.parse(fs.readFileSync("./whitelist.json"));

const isWhitelisted = id => whitelist.users.includes(id);

client.once("ready", () => {
  console.log(`Guard aktif: ${client.user.tag}`);
});

client.on("channelDelete", async channel => {
  const logs = await channel.guild.fetchAuditLogs({
    type: AuditLogEvent.ChannelDelete,
    limit: 1
  });
  const entry = logs.entries.first();
  if (!entry) return;

  const executor = entry.executor;
  if (isWhitelisted(executor.id)) return;

  await channel.guild.members.ban(executor.id, { reason: "Channel Guard" });

  const logChannel = channel.guild.channels.cache.get(config.logChannelID);
  if (logChannel) {
    logChannel.send(`🛡 Kanal silme engellendi: ${executor.tag}`);
  }
});

client.on("roleDelete", async role => {
  const logs = await role.guild.fetchAuditLogs({
    type: AuditLogEvent.RoleDelete,
    limit: 1
  });
  const entry = logs.entries.first();
  if (!entry) return;

  const executor = entry.executor;
  if (isWhitelisted(executor.id)) return;

  await role.guild.members.ban(executor.id, { reason: "Role Guard" });

  const logChannel = role.guild.channels.cache.get(config.logChannelID);
  if (logChannel) {
    logChannel.send(`🛡 Rol silme engellendi: ${executor.tag}`);
  }
});

client.on("guildMemberAdd", async member => {
  if (!member.user.bot) return;

  const logs = await member.guild.fetchAuditLogs({
    type: AuditLogEvent.BotAdd,
    limit: 1
  });
  const entry = logs.entries.first();
  if (!entry) return;

  const executor = entry.executor;
  if (isWhitelisted(executor.id)) return;

  await member.kick("Bot Guard");
  await member.guild.members.ban(executor.id, { reason: "Bot Guard" });

  const logChannel = member.guild.channels.cache.get(config.logChannelID);
  if (logChannel) {
    logChannel.send(`🛡 Bot ekleme engellendi: ${executor.tag}`);
  }
});

client.login(config.token);
