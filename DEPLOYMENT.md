# Галактические Грядки - Инструкция по настройке

## 🚀 Быстрый старт

### 1. Установка зависимостей
```bash
cd galactic-gardens-bot
npm install
```

### 2. Настройка переменных окружения
Скопируйте файл `.env.example` в `.env` и заполните необходимые переменные:

```bash
cp .env.example .env
```

Отредактируйте `.env` файл:
```env
# Конфигурация бота
BOT_TOKEN=your_bot_token_here

# YandexGPT настройки
YANDEX_API_KEY=your_yandex_api_key_here
YANDEX_FOLDER_ID=your_yandex_folder_id_here

# YooMoney настройки (для будущих платежей)
YOOMONEY_WALLET_ID=your_yoomoney_wallet_id
YOOMONEY_SECRET=your_yoomoney_secret_key

# Tinkoff настройки (для будущих платежей)
TINKOFF_TERMINAL_KEY=your_tinkoff_terminal_key
TINKOFF_SECRET_KEY=your_tinkoff_secret_key

# Webhook настройки (опционально)
WEBHOOK_URL=https://your-domain.com/webhook
WEBHOOK_PORT=3000

# Настройки квестов
SUBSCRIPTION_PRICE=500
FREE_MESSAGES_LIMIT=2

# База данных
DATABASE_PATH=./bot.db
```

### 3. Получение необходимых ключей

#### Telegram Bot Token
1. Найдите [@BotFather](https://t.me/BotFather) в Telegram
2. Отправьте команду `/newbot`
3. Следуйте инструкциям для создания бота
4. Скопируйте полученный токен в `BOT_TOKEN`

#### YandexGPT API Key
1. Перейдите на [yandex.cloud](https://yandex.cloud)
2. Войдите в аккаунт Yandex
3. Создайте сервисный аккаунт
4. Получите API ключ для YandexGPT
5. Скопируйте ключ в `YANDEX_API_KEY`
6. Получите Folder ID и вставьте в `YANDEX_FOLDER_ID`

### 4. Сборка и запуск

#### Для разработки (Long Polling)
```bash
npm run build
npm run dev
```

#### Для продакшена (Webhook)
```bash
npm run build
npm run start:webhook
```

## 📁 Структура проекта

```
telegram-openai-bot/
├── src/
│   ├── index.ts              # Основной файл бота
│   ├── webhook.ts            # Webhook сервер
│   ├── types/
│   │   ├── index.ts          # TypeScript типы
│   │   └── grammy.d.ts       # Расширения для grammY
│   └── services/
│       ├── DatabaseService.ts    # Работа с базой данных
│       ├── OpenAIService.ts      # Интеграция с OpenAI
│       ├── YooMoneyService.ts    # Интеграция с YooMoney
│       └── WebhookHandler.ts     # Обработка webhook'ов
├── package.json
├── tsconfig.json
├── .env.example
└── README.md
```

## 🔧 Функции бота

### Основные команды
- `/start` - Начать работу с ботом
- `/help` - Показать справку
- `/stats` - Показать статистику пользователя
- `/subscription` - Управление подпиской

### Система ограничений
- **Бесплатно**: 5 сообщений для каждого пользователя
- **Подписка**: Неограниченное количество сообщений
- **Стоимость подписки**: Настраивается в `.env` (по умолчанию 100 ₽)

### Интеграции
- **Google Gemini Pro**: Генерация ответов на вопросы
- **YooMoney**: Обработка платежей за подписку
- **SQLite**: Хранение данных пользователей и платежей

## 🌐 Развертывание на сервере

### Использование PM2
```bash
npm install -g pm2
npm run build
pm2 start dist/index.js --name telegram-bot
pm2 startup
pm2 save
```

### Использование Docker
Создайте `Dockerfile`:
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist/ ./dist/
EXPOSE 3000
CMD ["npm", "start:webhook"]
```

### Настройка Nginx (для webhook)
```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    location /webhook {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## 🔒 Безопасность

1. **Никогда не коммитьте `.env` файл**
2. **Используйте HTTPS для webhook'ов**
3. **Регулярно обновляйте зависимости**
4. **Настройте мониторинг логов**

## 📊 Мониторинг

### Логи
Бот выводит логи в консоль. Для продакшена рекомендуется настроить ротацию логов.

### База данных
SQLite база данных создается автоматически при первом запуске. Регулярно создавайте резервные копии.

## 🐛 Устранение неполадок

### Частые проблемы

1. **"Bot token is invalid"**
   - Проверьте правильность токена в `.env`
   - Убедитесь, что бот не заблокирован

2. **"Gemini API Error"**
   - Проверьте правильность API ключа
   - Убедитесь, что у вас есть доступ к Gemini API

3. **"YooMoney API Error"**
   - Проверьте правильность ID кошелька и секретного ключа
   - Убедитесь, что кошелек активен

4. **"Database locked"**
   - Убедитесь, что база данных не используется другим процессом
   - Проверьте права доступа к файлу базы данных

### Получение помощи
- Проверьте логи бота в консоли
- Убедитесь, что все переменные окружения заполнены
- Проверьте подключение к интернету

## 📈 Масштабирование

Для высоких нагрузок рекомендуется:
1. Использовать PostgreSQL вместо SQLite
2. Настроить Redis для кэширования
3. Использовать несколько экземпляров бота с балансировщиком нагрузки
4. Настроить мониторинг производительности
