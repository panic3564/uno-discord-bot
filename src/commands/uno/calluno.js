const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const gameManager = require('../../utils/gameManager');
const cardDeck = require('../../utils/cardDeck');
const stats = require('../../utils/stats');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('uno-calluno')
    .setDescription('Call out a player or AI bot who forgot to say UNO')
    .addUserOption(option =>
      option.setName('player')
        .setDescription('The user to call out for not saying UNO')
        .setRequired(false)
    )
    .addStringOption(option =>
      option.setName('bot')
        .setDescription('The name of the AI bot to call out for not saying UNO')
        .setRequired(false)
    )
    .setDMPermission(false),
  async execute(interaction) {
    const guildId = interaction.guildId;
    const userId = interaction.user.id;
    const channelId = interaction.channelId;
    const calledUser = interaction.options.getUser('player');
    const botName = interaction.options.getString('bot');

    // Exactly one target must be provided
    if (calledUser && botName) {
      await interaction.reply({
        content: 'Provide either a player or an AI bot to call out, not both.',
        ephemeral: true,
      });
      return;
    }

    if (!calledUser && !botName) {
      await interaction.reply({
        content: 'Provide the player or the AI bot you want to call out.',
        ephemeral: true,
      });
      return;
    }

    // Find the active game in this channel or its game thread
    const activeGame = gameManager.findGameByChannel(guildId, channelId, { status: 'playing' });

    if (!activeGame) {
      await interaction.reply({
        content: 'There is no active UNO game in this channel.',
        ephemeral: true,
      });
      return;
    }

    // Check if the caller is in the game
    const allPlayers = gameManager.getAllPlayers(activeGame.id);
    const callerPlayer = allPlayers.find(p => p.id === userId);

    if (!callerPlayer) {
      await interaction.reply({
        content: 'You are not in this game.',
        ephemeral: true,
      });
      return;
    }

    // Find the called player in the game: a Discord user by id, or an AI
    // bot by name (case-insensitive)
    let calledPlayerObj;
    let calledDisplay;
    if (calledUser) {
      calledPlayerObj = allPlayers.find(p => p.id === calledUser.id);
      calledDisplay = calledUser.tag;
    } else {
      calledPlayerObj = allPlayers.find(
        p => p.type === 'ai' && p.name && p.name.toLowerCase() === botName.toLowerCase()
      );
      calledDisplay = botName;
    }

    if (!calledPlayerObj) {
      await interaction.reply({
        content: calledUser
          ? 'That player is not in this game.'
          : `There is no AI bot named "${botName}" in this game.`,
        ephemeral: true,
      });
      return;
    }

    // Check if the called player has exactly 1 card and hasn't said UNO
    if (!calledPlayerObj.cards || calledPlayerObj.cards.length !== 1) {
      await interaction.reply({
        content: `${calledDisplay} does not have exactly 1 card, so they don't need to say UNO.`,
        ephemeral: true,
      });
      return;
    }

    if (calledPlayerObj.saidUno) {
      await interaction.reply({
        content: `${calledDisplay} already said UNO!`,
        ephemeral: true,
      });
      return;
    }

    // Check if it's the current player's turn to call out
    // In UNO, the next player in turn order is the one who can call out
    const currentPlayer = gameManager.getCurrentPlayer(activeGame.id);
    const currentPlayerIndex = allPlayers.findIndex(p => p.id === currentPlayer?.id);
    const callerIndex = allPlayers.findIndex(p => p.id === userId);

    // Only the current player (whose turn it is) can call out someone for not saying UNO
    if (callerIndex !== currentPlayerIndex) {
      await interaction.reply({
        content: `It's not your turn! Only the current player (${currentPlayer?.name || currentPlayer?.id || 'Unknown'}) can call out someone for not saying UNO.`,
        ephemeral: true,
      });
      return;
    }

    // Mark that the player was caught
    calledPlayerObj.saidUno = true; // Mark as caught (they said it, but too late)
    calledPlayerObj.wasCalledOut = true; // Flag that they were called out

    // Draw 2 cards as penalty
    let penaltyDrawn = 0;
    for (let i = 0; i < 2; i++) {
      const card = cardDeck.drawCard(activeGame.deck, activeGame.discardPile);
      if (card) {
        calledPlayerObj.cards.push(card);
        penaltyDrawn += 1;
      }
    }

    // Reset the turn timer since the current player just took an action
    activeGame.lastAction = new Date();

    // Track statistics: the caller made a successful callout and the called
    // player was caught and picked up penalty cards. AI targets are skipped
    // by recordCallout itself.
    stats.recordCallout(userId, calledPlayerObj, penaltyDrawn);

    const embed = new EmbedBuilder()
      .setColor('#FF0000')
      .setTitle('🚨 UNO Called Out!')
      .setDescription(`${calledDisplay} forgot to say UNO and was called out by ${interaction.user.tag}!`)
      .addFields(
        { name: 'Penalty', value: `${calledDisplay} draws 2 cards`, inline: true },
        { name: 'Cards Now', value: `${calledPlayerObj.cards.length} cards`, inline: true }
      )
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
