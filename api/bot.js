// Discord Bot as Vercel Serverless Function
const { Client, GatewayIntentBits, Events, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, EmbedBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, Partials } = require('discord.js');

let client;

// Initialize Discord client
function initializeClient() {
  if (!client) {
    client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
      ],
      partials: [Partials.Channel],
    });

    // Import your bot logic here
    require('../index.js');
    
    client.login(process.env.DISCORD_TOKEN);
  }
  return client;
}

// Vercel serverless function handler
module.exports = async (req, res) => {
  try {
    initializeClient();
    
    res.status(200).json({ 
      status: 'Discord bot is running',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ 
      error: 'Failed to initialize bot',
      message: error.message 
    });
  }
};