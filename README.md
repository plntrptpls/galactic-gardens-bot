# Telegram Bot с Yandex GPT

Telegram бот, использующий Yandex GPT API для генерации ответов с системой подписки через YooMoney.

## Возможности

- 🤖 Интеграция с Yandex GPT API
- 💬 Обработка текстовых сообщений
- 📊 Система лимитов (бесплатные сообщения)
- 💳 Интеграция с YooMoney для подписок
- 🗄️ SQLite база данных для хранения пользователей
- 🔄 Webhook и Long Polling режимы

## Установка

1. Клонируйте репозиторий:
```bash
git clone <repository-url>
cd telegram-openai-bot
```

2. Установите зависимости:
```bash
npm install
```

3. Скопируйте файл конфигурации:
```bash
cp .env.example .env
```

4. Заполните переменные окружения в `.env`:
```env
BOT_TOKEN=your_bot_token_here
YANDEX_API_KEY=your_yandex_api_key_here
YANDEX_FOLDER_ID=your_yandex_folder_id_here
YOOMONEY_WALLET_ID=your_yoomoney_wallet_id
YOOMONEY_SECRET=your_yoomoney_secret
```

## Запуск

### Режим Long Polling (для разработки):
```bash
npm run dev
```

### Режим Webhook (для продакшена):
```bash
npm run start:webhook
```

## Структура проекта

```
src/
├── index.ts              # Основной файл бота
├── webhook.ts            # Webhook сервер
├── types/
│   └── index.ts          # TypeScript типы
└── services/
    ├── DatabaseService.ts    # Работа с базой данных
    ├── YandexGPTService.ts   # Интеграция с Yandex GPT
    └── WebhookHandler.ts     # Обработка webhook'ов
```

## API

### Команды бота

- `/start` - Начать работу с ботом
- `/help` - Показать справку
- `/stats` - Показать статистику пользователя
- `/subscription` - Управление подпиской

### Переменные окружения

| Переменная | Описание | Обязательная |
|------------|----------|--------------|
| `BOT_TOKEN` | Токен Telegram бота | Да |
| `YANDEX_API_KEY` | API ключ Yandex GPT | Да |
| `YANDEX_FOLDER_ID` | ID папки Yandex Cloud | Да |
| `YOOMONEY_WALLET_ID` | ID кошелька YooMoney | Да |
| `YOOMONEY_SECRET` | Секретный ключ YooMoney | Да |
| `WEBHOOK_URL` | URL для webhook (опционально) | Нет |
| `WEBHOOK_PORT` | Порт для webhook сервера | Нет |
| `SUBSCRIPTION_PRICE` | Цена подписки в рублях | Нет |
| `FREE_MESSAGES_LIMIT` | Лимит бесплатных сообщений | Нет |
| `DATABASE_PATH` | Путь к файлу базы данных | Нет |

## Разработка

### Сборка проекта:
```bash
npm run build
```

### Запуск в режиме разработки:
```bash
npm run dev
```

### Отслеживание изменений:
```bash
npm run watch
```

## Лицензия

MIT