import express from "express";
import cors from "cors";
import { Client, GatewayIntentBits } from "discord.js";

const app = express();
app.use(cors());
app.use(express.json());

// ──────────────────────────────────────
// VALIDAR TOKENS
// ──────────────────────────────────────
app.post("/api/validate", async (req, res) => {
  const { tokens } = req.body;
  const results = [];

  for (const token of tokens) {
    const result = await validateToken(token.trim());
    results.push(result);
  }

  res.json({ results });
});

// ──────────────────────────────────────
// ENVIAR MENSAGENS
// ──────────────────────────────────────
app.post("/api/send", async (req, res) => {
  const { tokens, guildId, dmMessage, channelIds, channelMessage } = req.body;
  const log = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i].trim();
    const result = await processToken(token, guildId, dmMessage, channelIds, channelMessage);
    log.push(result);

    // Delay entre tokens
    if (i < tokens.length - 1) {
      await sleep(5000);
    }
  }

  res.json({ log });
});

// ──────────────────────────────────────
// FUNÇÕES AUXILIARES
// ──────────────────────────────────────

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function createClient() {
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildMessages,
    ],
  });

  await new Promise((resolve, reject) => {
    client.once("ready", resolve);
    client.once("invalidToken", () => reject(new Error("Token inválido")));
    setTimeout(() => reject(new Error("Timeout ao conectar")), 30000);
    client.login(arguments[0] || "");
  });

  return client;
}

async function validateToken(token) {
  let client;
  try {
    client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
      ],
    });

    await new Promise((resolve, reject) => {
      client.once("ready", resolve);
      client.once("invalidToken", () => reject(new Error("Token inválido")));
      setTimeout(() => reject(new Error("Timeout ao conectar")), 30000);
      client.login(token);
    });

    return { token: token.substring(0, 10) + "...", status: "valid" };
  } catch (e) {
    return { token: token.substring(0, 10) + "...", status: "invalid", error: e.message };
  } finally {
    if (client) client.destroy();
  }
}

async function processToken(token, guildId, dmMessage, channelIds, channelMessage) {
  let client;
  const result = { token: token.substring(0, 10) + "...", dmSent: 0, channelsSent: [], errors: [] };

  try {
    client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
      ],
    });

    await new Promise((resolve, reject) => {
      client.once("ready", resolve);
      client.once("invalidToken", () => reject(new Error("Token inválido")));
      setTimeout(() => reject(new Error("Timeout ao conectar")), 30000);
      client.login(token);
    });

    const guild = await client.guilds.fetch(guildId);
    if (!guild) throw new Error(`Servidor ${guildId} não encontrado`);

    // ─── DM para TODOS os membros ───
    if (dmMessage) {
      const members = await guild.members.fetch();

      for (const [, member] of members) {
        if (member.user.bot) continue;

        try {
          const dmChannel = await member.user.createDM();
          await dmChannel.send(dmMessage);
          result.dmSent++;
        } catch (e) {
          result.errors.push(`DM falhou: ${e.message}`);
        }

        await sleep(1500);
      }
    }

    // ─── Mensagem nos canais de texto ───
    if (channelMessage && channelIds && channelIds.length > 0) {
      for (const channelId of channelIds) {
        try {
          const channel = await client.channels.fetch(channelId.trim());
          await channel.send(channelMessage);
          result.channelsSent.push(channelId);
        } catch (e) {
          result.errors.push(`Canal ${channelId}: ${e.message}`);
        }

        await sleep(2000);
      }
    }

    result.status = "success";
  } catch (e) {
    result.status = "error";
    result.errors.push(e.message);
  } finally {
    if (client) client.destroy();
  }

  return result;
}

// ──────────────────────────────────────
// START
// ──────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Chroma Xit rodando na porta ${PORT}`);
});