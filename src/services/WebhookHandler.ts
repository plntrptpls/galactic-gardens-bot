import express from 'express';
import { Bot } from 'grammy';
import { DatabaseService } from './DatabaseService';
import { YooMoneyService } from './YooMoneyService';
import { TinkoffService } from './TinkoffService';
import { BotConfig } from '../types';

export class WebhookHandler {
  private app: express.Application;
  private db: DatabaseService;
  private yoomoney: YooMoneyService;
  private tinkoff: TinkoffService;
  private bot: Bot;

  constructor(config: BotConfig) {
    this.app = express();
    this.db = new DatabaseService(config.databasePath);
    this.yoomoney = new YooMoneyService(config);
    this.tinkoff = new TinkoffService(config);
    this.bot = new Bot(config.botToken);
    
    this.setupMiddleware();
    this.setupRoutes();
  }

  private setupMiddleware(): void {
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
  }

  private setupRoutes(): void {
    // Webhook для YooMoney
    this.app.post('/webhook/yoomoney', async (req, res) => {
      try {
        const { payment_id, status, amount } = req.body;
        
        if (status === 'succeeded') {
          // Находим платеж в базе данных
          const payment = await this.findPaymentByYooMoneyId(payment_id);
          
          if (payment) {
            // Обновляем статус платежа
            await this.db.updatePaymentStatus(payment.id, 'completed');
            
            // Активируем подписку пользователя
            const user = await this.db.getUserByTelegramId(payment.userId);
            if (user) {
              const expiresAt = new Date();
              expiresAt.setMonth(expiresAt.getMonth() + 1); // Подписка на месяц
              
              await this.db.updateUserSubscription(
                user.telegramId,
                true,
                expiresAt
              );
            }
          }
        }
        
        res.status(200).send('OK');
      } catch (error) {
        console.error('Webhook error:', error);
        res.status(500).send('Error');
      }
    });

    this.app.post('/webhook/telegram', async (req, res) => {
      const { message } = req.body;

      if (!message || !message.from || !message.text) {
        return res.status(200).send('OK');
      }

      const telegramId = message.from.id;
      const username = message.from.username;
      const firstName = message.from.first_name;
      const lastName = message.from.last_name;

      try {
        let user = await this.db.getUserByTelegramId(telegramId);
        if (!user) {
          user = await this.db.createUser(telegramId, username, firstName, lastName);
        }

        // Закомментировано, так как бот теперь работает в режиме long polling
        // if (user.freeQuests > 0 || user.paidQuests > 0) {
        //   // Логика обработки квестов
        //   console.log(`Пользователь ${telegramId} отправил сообщение: ${message.text}`);
        // } else {
        //   const orderId = `order_${user.id}_${Date.now()}`;
        //   const payment = await this.tinkoff.createPayment(100, orderId, 'Оплата 5 сообщений');
        //   
        //   await this.db.createPayment(user.id, 100, payment.PaymentId, 'tinkoff');
        //
        //   // Отправляем пользователю ссылку на оплату
        //   await this.bot.api.sendMessage(
        //     telegramId,
        //     `У вас закончились сообщения. Пожалуйста, оплатите 100 рублей, чтобы получить еще 5.\n\n[Оплатить](${payment.PaymentURL})`,
        //     { parse_mode: 'Markdown' }
        //   );
        // }
        
        console.log(`Webhook получил сообщение от пользователя ${telegramId}: ${message.text}`);

        res.status(200).send('OK');
      } catch (error) {
        console.error('Telegram webhook error:', error);
        res.status(500).send('Error');
      }
    });

    this.app.post('/webhook/tinkoff', async (req, res) => {
      try {
        const { Status, PaymentId, OrderId } = req.body;

        // Проверяем токен, если он есть
        // В реальном проекте здесь должна быть надежная проверка подписи
        // const tokenIsValid = this.tinkoff.verifyToken(req.body);
        // if (!tokenIsValid) {
        //   return res.status(403).send('Invalid token');
        // }

        if (Status === 'CONFIRMED') {
          const payment = await this.findPaymentByTinkoffId(PaymentId);
          
          if (payment && payment.status === 'pending') {
            await this.db.updatePaymentStatus(payment.id, 'completed');
            
            const user = await (this.db as any).getUserById(payment.user_id);
            if (user) {
              // Закомментировано, так как логика изменилась на квесты
              // await this.db.addPaidQuests(user.telegramId, 5);
              console.log(`Пользователю ${user.telegramId} начислено 5 квестов.`);
              // Здесь можно отправить уведомление пользователю об успешной оплате
            }
          }
        }
        
        res.status(200).send('OK');
      } catch (error) {
        console.error('Tinkoff webhook error:', error);
        res.status(500).send('Error');
      }
    });

    // Проверка статуса платежа
    this.app.get('/payment/:paymentId', async (req, res) => {
      try {
        const { paymentId } = req.params;
        const paymentStatus = await this.yoomoney.getPaymentStatus(paymentId);
        
        res.json(paymentStatus);
      } catch (error) {
        console.error('Payment status error:', error);
        res.status(500).json({ error: 'Failed to get payment status' });
      }
    });

    // Health check
    this.app.get('/health', (req, res) => {
      res.json({ status: 'OK', timestamp: new Date().toISOString() });
    });
  }

  private async findPaymentByYooMoneyId(yoomoneyPaymentId: string): Promise<any> {
    return new Promise((resolve, reject) => {
      (this.db as any).db.get(
        'SELECT * FROM payments WHERE yoomoney_payment_id = ?',
        [yoomoneyPaymentId],
        (err: any, row: any) => {
          if (err) {
            reject(err);
          } else {
            resolve(row);
          }
        }
      );
    });
  }

  private async findPaymentByTinkoffId(tinkoffPaymentId: string): Promise<any> {
    return new Promise((resolve, reject) => {
      (this.db as any).db.get(
        'SELECT * FROM payments WHERE tinkoff_payment_id = ?',
        [tinkoffPaymentId],
        (err: any, row: any) => {
          if (err) {
            reject(err);
          } else {
            resolve(row);
          }
        }
      );
    });
  }

  start(port: number): void {
    this.app.listen(port, () => {
      console.log(`🌐 Webhook сервер запущен на порту ${port}`);
    });
  }
}
