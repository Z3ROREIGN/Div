// ---- Enviar DM para TODOS os membros do servidor ----
if (dmMessage) {
  try {
    const members = await guild.members.fetch(); // ← pega TODOS os membros

    for (const [memberId, member] of members) {
      if (member.user.bot) continue; // pula bots

      try {
        const dmChannel = await member.user.createDM();
        await dmChannel.send(dmMessage);
        dmSentCount++;
      } catch (e) {
        // Usuário pode ter DMs fechadas
        console.log(`DM falhou para ${member.user.tag}: ${e.message}`);
      }

      // Delay para evitar rate limit
      await new Promise((r) => setTimeout(r, 1500));
    }

    console.log(`✅ DMs enviadas: ${dmSentCount}`);
  } catch (e) {
    console.log(`Erro ao buscar membros: ${e.message}`);
  }
}