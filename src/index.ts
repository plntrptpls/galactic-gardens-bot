import { Bot, Context, InlineKeyboard } from 'grammy';
import { config } from 'dotenv';
import { BotConfig, User, Quest } from './types';
import { DatabaseService } from './services/DatabaseService';
import { YandexGPTService } from './services/YandexGPTService';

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
  subscriptionPrice: parseInt(process.env.SUBSCRIPTION_PRICE || '500'),
  freeMessagesLimit: 2, // Теперь это бесплатные квесты
  databasePath: process.env.DATABASE_PATH || './bot.db',
  tinkoffTerminalKey: process.env.TINKOFF_TERMINAL_KEY || '',
  tinkoffSecretKey: process.env.TINKOFF_SECRET_KEY || ''
};

// Инициализируем сервисы
const db = new DatabaseService(botConfig.databasePath);
const yandexGPT = new YandexGPTService(botConfig);

// Создаем бота
const bot = new Bot(botConfig.botToken);

// Middleware для получения пользователя
bot.use(async (ctx, next) => {
  if (ctx.from) {
    let user = await db.getUserByTelegramId(ctx.from.id);
    if (!user) {
      user = await db.createUser(
        ctx.from.id,
        ctx.from.username,
        ctx.from.first_name,
        ctx.from.last_name
      );
    }
    (ctx as any).user = user;
  }
  await next();
});

// Команда /start
bot.command('start', async (ctx) => {
  const user = (ctx as any).user as User;
  const keyboard = new InlineKeyboard().text('🚀 Начать новый квест!', 'new_quest');
  await ctx.reply(
    `Привет, ${user.firstName || 'капитан'}! 🚀\n\n` +
    `Добро пожаловать в "Галактические Грядки"! Здесь вас ждут уморительные и непредсказуемые текстовые квесты в жанре космооперы.\n\n` +
    `Забудьте о лазерных мечах и бластерах, ваше главное оружие — огородная смекалка и старый добрый звездолет "Тяпка-1".\n\n` +
    `У вас есть ${user.freeQuests} бесплатных квеста. Готовы отправиться навстречу приключениям?`,
    { reply_markup: keyboard }
  );
});

// Команда /promo
bot.command('promo', async (ctx) => {
  await ctx.reply(
    `🎁 Введите промокод, чтобы получить бонусные квесты.\n\n` +
    `Например: \`tomato\``
  );
});

// Обработка callback запросов
bot.on('callback_query:data', async (ctx) => {
  const data = ctx.callbackQuery.data;
  const user = (ctx as any).user as User;

  await ctx.answerCallbackQuery();

  if (data === 'new_quest') {
    await handleNewQuest(ctx, user);
  } else if (data.startsWith('choice_')) {
    const choice = data.replace('choice_', '');
    await handleQuestStep(ctx, user, choice);
  } else if (data === 'buy_quests') {
    await showPaymentMenu(ctx);
  } else if (data === 'cancel_payment') {
    await ctx.editMessageText('Покупка отменена.');
  }
});

// Обработка текстовых сообщений (для промокодов)
bot.on('message:text', async (ctx) => {
  const user = (ctx as any).user as User;
  const message = ctx.message.text.toLowerCase();

  if (message === 'tomato') {
    await handlePromoCode(ctx, user, 'tomato');
  }
});

// --- Функции игровой логики ---

async function handleNewQuest(ctx: Context, user: User) {
  // Проверяем, есть ли у пользователя активный квест
  const activeQuest = await db.getActiveQuest(user.id);
  if (activeQuest) {
    await db.completeQuest(activeQuest.id); // Завершаем старый
  }

  // Проверяем наличие квестов
  if (user.freeQuests > 0) {
    await db.decreaseFreeQuests(user.telegramId);
  } else if (user.paidQuests > 0) {
    await db.decreasePaidQuests(user.telegramId);
  } else {
    await showPurchaseOffer(ctx);
    return;
  }

  // Создаем новый квест
  const newQuest = await db.createQuest(user.id);
  await ctx.reply('⏳ Генерирую завязку вашего нового приключения... Пожалуйста, подождите.');
  await ctx.replyWithChatAction('typing');

  try {
    const { situation, choices } = await yandexGPT.generateQuestStep([]);
    const history = [{ situation, choice: null }];
    await db.updateQuestHistory(newQuest.id, JSON.stringify(history));

    const keyboard = new InlineKeyboard();
    choices.forEach((choice, index) => {
      keyboard.text(choice, `choice_${index}`).row();
    });

    await ctx.reply(situation, { reply_markup: keyboard });
  } catch (error) {
    console.error('Error starting new quest:', error);
    await ctx.reply('😔 Произошла ошибка при генерации квеста. Попробуйте позже.');
  }
}

async function handleQuestStep(ctx: Context, user: User, choiceIndex: string) {
    const activeQuest = await db.getActiveQuest(user.id);
    if (!activeQuest) {
        await ctx.reply('🤔 Не найдено активного квеста. Начните новый с помощью команды /start.');
        return;
    }

    const history = JSON.parse(activeQuest.history);
    const lastStep = history[history.length - 1];
    
    // Получаем текст выбора по индексу
    const gptResponse = await yandexGPT.generateQuestStep(history.slice(0, -1), lastStep.situation);
    const choiceText = gptResponse.choices[parseInt(choiceIndex, 10)];
    
    if (!choiceText) {
        await ctx.reply('⚠️ Произошла ошибка с выбором. Попробуйте еще раз.');
        return;
    }
    
    lastStep.choice = choiceText; // Обновляем выбор в последнем шаге

    await ctx.editMessageText('⏳ Генерирую продолжение...');
    await ctx.replyWithChatAction('typing');

    try {
        const { situation, choices } = await yandexGPT.generateQuestStep(history, choiceText);
        
        history.push({ situation, choice: null });
        await db.updateQuestHistory(activeQuest.id, JSON.stringify(history));

        const keyboard = new InlineKeyboard();
        choices.forEach((choice, index) => {
            keyboard.text(choice, `choice_${index}`).row();
        });

        // Проверяем, не является ли это концовка
        if (choices.length === 0 || choices.includes("Начать новый квест")) {
            await db.completeQuest(activeQuest.id);
            await ctx.reply(situation + '\n\n**Квест завершен!**');
            const startKeyboard = new InlineKeyboard().text('🚀 Начать новый квест!', 'new_quest');
            await ctx.reply('Хотите сыграть еще раз?', { reply_markup: startKeyboard });
        } else {
            await ctx.reply(situation, { reply_markup: keyboard });
        }
    } catch (error) {
        console.error('Error on quest step:', error);
        await ctx.reply('😔 Произошла ошибка при генерации продолжения. Попробуйте позже.');
    }
}


async function showPurchaseOffer(ctx: Context) {
  const keyboard = new InlineKeyboard()
    .text('Купить (500 руб)', 'buy_quests')
    .row()
    .text('Отмена', 'cancel_payment');
  await ctx.reply(
    'У вас закончились бесплатные квесты. Хотите приобрести пакет из 5 квестов за 500 рублей?',
    { reply_markup: keyboard }
  );
}

async function showPaymentMenu(ctx: Context) {
    // Здесь будет логика оплаты, пока заглушка
    await ctx.editMessageText('Функция оплаты в данный момент находится в разработке. Мы сообщим вам, когда она станет доступна.');
}


// --- Функции промокодов ---

async function handlePromoCode(ctx: Context, user: User, promoCode: string) {
  const hasUsed = await db.hasUserUsedPromoCode(user.telegramId, promoCode);
  if (hasUsed) {
    await ctx.reply(`❌ Промокод "${promoCode}" уже был использован.`);
    return;
  }

  const promoCodeData = await db.getPromoCode(promoCode);
  if (!promoCodeData) {
    await ctx.reply(`❌ Промокод "${promoCode}" не найден или неактивен.`);
    return;
  }

  await db.addPaidQuests(user.telegramId, promoCodeData.bonusQuests);
  await db.addPromoCodeToUser(user.telegramId, promoCode);
  
  await ctx.reply(
    `🎉 Промокод успешно применен! Вам начислено ${promoCodeData.bonusQuests} платных квестов.`
  );
}

// Обработка ошибок
bot.catch((err) => {
  console.error('Bot error:', err);
});

// Запуск бота
async function startBot() {
  try {
    console.log('🤖 Запуск Telegram бота "Галактические Грядки"...');
    await bot.start();
    console.log('✅ Бот успешно запущен в режиме long polling');
  } catch (error) {
    console.error('❌ Ошибка при запуске бота:', error);
    process.exit(1);
  }
}

// Обработка сигналов завершения
process.on('SIGINT', () => {
  console.log('\n🛑 Получен сигнал SIGINT, завершение работы...');
  db.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Получен сигнал SIGTERM, завершение работы...');
  db.close();
  process.exit(0);
});

// Запускаем бота
startBot();
