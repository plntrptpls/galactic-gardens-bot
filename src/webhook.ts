import { Bot } from 'grammy';
import { config } from 'dotenv';
import { BotConfig } from './types';
import { DatabaseService } from './services/DatabaseService';
import { WebhookHandler } from './services/WebhookHandler';

// Загружаем переменные окружения
config();

// Конфигурация бота
const botConfig: BotConfig = {
  botToken: process.env.BOT_TOKEN || '',
  yandexApiKey: process.env.YANDEX_API_KEY || '',
  yandexFolderId: process.env.YANDEX_FOLDER_ID || '',
  yoomoneyWalletId: process.env.YOOMONEY_WALLET_ID || '',
  yoomoneySecret: process.env.YOOMONEY_SECRET || '',
  webhookUrl: process.env.WEBHOOK_URL,
  webhookPort: parseInt(process.env.WEBHOOK_PORT || '3000'),
  subscriptionPrice: parseInt(process.env.SUBSCRIPTION_PRICE || '100'),
  freeMessagesLimit: parseInt(process.env.FREE_MESSAGES_LIMIT || '5'),
  databasePath: process.env.DATABASE_PATH || './bot.db',
  tinkoffTerminalKey: process.env.TINKOFF_TERMINAL_KEY || '',
  tinkoffSecretKey: process.env.TINKOFF_SECRET_KEY || ''
};

// Создаем бота
const bot = new Bot(botConfig.botToken);

// Создаем webhook handler
const webhookHandler = new WebhookHandler(botConfig);

// Настраиваем webhook для Telegram
if (botConfig.webhookUrl) {
  bot.api.setWebhook(botConfig.webhookUrl);
  console.log(`✅ Webhook установлен: ${botConfig.webhookUrl}`);
}

// Запускаем webhook сервер
webhookHandler.start(botConfig.webhookPort || 3000);

console.log('🚀 Бот запущен в режиме webhook');
