import { Bot } from 'grammy';
import { config } from 'dotenv';

config();

const botToken = process.env.BOT_TOKEN || '';
console.log('Bot token:', botToken ? 'Present' : 'Missing');

const bot = new Bot(botToken);

async function testBot() {
  try {
    const me = await bot.api.getMe();
    console.log('✅ Bot is working! Bot info:', me);
  } catch (error) {
    console.error('❌ Bot error:', error);
  }
}

testBot();