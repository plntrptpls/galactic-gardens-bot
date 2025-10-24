import { Database } from 'sqlite3';
import { User, Payment, PromoCode, Quest } from '../types';

export class DatabaseService {
  private db: Database;

  constructor(dbPath: string) {
    this.db = new Database(dbPath);
    this.initTables();
  }

  private initTables(): void {
    // Создаем таблицу пользователей
    this.db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        telegram_id INTEGER UNIQUE NOT NULL,
        username TEXT,
        first_name TEXT,
        last_name TEXT,
        free_quests INTEGER DEFAULT 2,
        paid_quests INTEGER DEFAULT 0,
        is_subscribed BOOLEAN DEFAULT FALSE,
        subscription_expires_at DATETIME,
        used_promo_codes TEXT DEFAULT '[]',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    this.db.run(`
      CREATE TABLE IF NOT EXISTS quests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        history TEXT DEFAULT '[]',
        is_active BOOLEAN DEFAULT TRUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
      )
    `);

    // Создаем таблицу платежей
    this.db.run(`
      CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        amount INTEGER NOT NULL,
        status TEXT DEFAULT 'pending',
        yoomoney_payment_id TEXT,
        tinkoff_payment_id TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        completed_at DATETIME,
        FOREIGN KEY (user_id) REFERENCES users (id)
      )
    `);

    // Создаем таблицу промокодов
    this.db.run(`
      CREATE TABLE IF NOT EXISTS promo_codes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT UNIQUE NOT NULL,
        bonus_quests INTEGER NOT NULL,
        is_active BOOLEAN DEFAULT TRUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        expires_at DATETIME
      )
    `);

    // Создаем таблицу использования промокодов
    this.db.run(`
      CREATE TABLE IF NOT EXISTS promo_code_usage (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        promo_code_id INTEGER NOT NULL,
        used_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id),
        FOREIGN KEY (promo_code_id) REFERENCES promo_codes (id)
      )
    `);

    // Добавляем промокод "tomato" если его еще нет
    this.db.run(`
      INSERT OR IGNORE INTO promo_codes (code, bonus_quests, is_active) 
      VALUES ('tomato', 5, 1)
    `);
  }

  async getUserByTelegramId(telegramId: number): Promise<User | null> {
    return new Promise((resolve, reject) => {
      this.db.get(
        'SELECT * FROM users WHERE telegram_id = ?',
        [telegramId],
        (err, row) => {
          if (err) {
            reject(err);
          } else {
            resolve(row ? this.mapRowToUser(row) : null);
          }
        }
      );
    });
  }

  async getUserById(id: number): Promise<User | null> {
    return new Promise((resolve, reject) => {
      this.db.get(
        'SELECT * FROM users WHERE id = ?',
        [id],
        (err, row) => {
          if (err) {
            reject(err);
          } else {
            resolve(row ? this.mapRowToUser(row) : null);
          }
        }
      );
    });
  }

  async createUser(telegramId: number, username?: string, firstName?: string, lastName?: string): Promise<User> {
    return new Promise((resolve, reject) => {
      this.db.run(
        'INSERT INTO users (telegram_id, username, first_name, last_name) VALUES (?, ?, ?, ?)',
        [telegramId, username, firstName, lastName],
        function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({
              id: this.lastID,
              telegramId,
              username,
              firstName,
              lastName,
              freeQuests: 2,
              paidQuests: 0,
              isSubscribed: false,
              usedPromoCodes: [],
              createdAt: new Date(),
              updatedAt: new Date()
            });
          }
        }
      );
    });
  }

  async decreaseFreeQuests(telegramId: number): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.run(
        'UPDATE users SET free_quests = free_quests - 1, updated_at = CURRENT_TIMESTAMP WHERE telegram_id = ?',
        [telegramId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  async decreasePaidQuests(telegramId: number): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.run(
        'UPDATE users SET paid_quests = paid_quests - 1, updated_at = CURRENT_TIMESTAMP WHERE telegram_id = ?',
        [telegramId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  async addPaidQuests(telegramId: number, quests: number): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.run(
        'UPDATE users SET paid_quests = paid_quests + ?, updated_at = CURRENT_TIMESTAMP WHERE telegram_id = ?',
        [quests, telegramId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }


  async updateUserSubscription(telegramId: number, isSubscribed: boolean, expiresAt?: Date): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.run(
        'UPDATE users SET is_subscribed = ?, subscription_expires_at = ?, updated_at = CURRENT_TIMESTAMP WHERE telegram_id = ?',
        [isSubscribed, expiresAt, telegramId],
        (err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        }
      );
    });
  }

  async createPayment(userId: number, amount: number, paymentId: string, paymentSystem: 'yoomoney' | 'tinkoff'): Promise<Payment> {
    return new Promise((resolve, reject) => {
      const field = paymentSystem === 'yoomoney' ? 'yoomoney_payment_id' : 'tinkoff_payment_id';
      this.db.run(
        `INSERT INTO payments (user_id, amount, ${field}) VALUES (?, ?, ?)`,
        [userId, amount, paymentId],
        function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({
              id: this.lastID,
              userId,
              amount,
              status: 'pending',
              yoomoneyPaymentId: paymentSystem === 'yoomoney' ? paymentId : undefined,
              tinkoffPaymentId: paymentSystem === 'tinkoff' ? paymentId : undefined,
              createdAt: new Date()
            });
          }
        }
      );
    });
  }

  async updatePaymentStatus(paymentId: number, status: 'pending' | 'completed' | 'failed'): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.run(
        'UPDATE payments SET status = ?, completed_at = CURRENT_TIMESTAMP WHERE id = ?',
        [status, paymentId],
        (err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        }
      );
    });
  }

  // Методы для работы с промокодами
  async getPromoCode(code: string): Promise<PromoCode | null> {
    return new Promise((resolve, reject) => {
      this.db.get(
        'SELECT * FROM promo_codes WHERE code = ? AND is_active = 1',
        [code],
        (err, row) => {
          if (err) {
            reject(err);
          } else {
            resolve(row ? this.mapRowToPromoCode(row) : null);
          }
        }
      );
    });
  }

  async usePromoCode(userId: number, promoCodeId: number): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.run(
        'INSERT INTO promo_code_usage (user_id, promo_code_id) VALUES (?, ?)',
        [userId, promoCodeId],
        (err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        }
      );
    });
  }

  async addPromoCodeToUser(telegramId: number, promoCode: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.get('SELECT used_promo_codes FROM users WHERE telegram_id = ?', [telegramId], (err, row: any) => {
        if (err) return reject(err);
        const usedCodes = row?.used_promo_codes ? JSON.parse(row.used_promo_codes) : [];
        usedCodes.push(promoCode);
        this.db.run(
          'UPDATE users SET used_promo_codes = ?, updated_at = CURRENT_TIMESTAMP WHERE telegram_id = ?',
          [JSON.stringify(usedCodes), telegramId],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    });
  }

  async hasUserUsedPromoCode(telegramId: number, promoCode: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      this.db.get(
        'SELECT used_promo_codes FROM users WHERE telegram_id = ?',
        [telegramId],
        (err, row: any) => {
          if (err) {
            reject(err);
          } else {
            const usedCodes = row?.used_promo_codes ? JSON.parse(row.used_promo_codes) : [];
            resolve(usedCodes.includes(promoCode));
          }
        }
      );
    });
  }

  // Quest methods
  async createQuest(userId: number): Promise<Quest> {
    return new Promise((resolve, reject) => {
      this.db.run(
        'INSERT INTO quests (user_id) VALUES (?)',
        [userId],
        function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({
              id: this.lastID,
              userId,
              history: '[]',
              isActive: true,
              createdAt: new Date(),
              updatedAt: new Date()
            });
          }
        }
      );
    });
  }

  async getActiveQuest(userId: number): Promise<Quest | null> {
    return new Promise((resolve, reject) => {
      this.db.get(
        'SELECT * FROM quests WHERE user_id = ? AND is_active = 1',
        [userId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row ? this.mapRowToQuest(row) : null);
        }
      );
    });
  }

  async updateQuestHistory(questId: number, newHistory: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.run(
        'UPDATE quests SET history = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [newHistory, questId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  async completeQuest(questId: number): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.run(
        'UPDATE quests SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [questId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  private mapRowToPromoCode(row: any): PromoCode {
    return {
      id: row.id,
      code: row.code,
      bonusQuests: row.bonus_quests,
      isActive: Boolean(row.is_active),
      createdAt: new Date(row.created_at),
      expiresAt: row.expires_at ? new Date(row.expires_at) : undefined
    };
  }

  private mapRowToUser(row: any): User {
    return {
      id: row.id,
      telegramId: row.telegram_id,
      username: row.username,
      firstName: row.first_name,
      lastName: row.last_name,
      freeQuests: row.free_quests,
      paidQuests: row.paid_quests,
      isSubscribed: Boolean(row.is_subscribed),
      subscriptionExpiresAt: row.subscription_expires_at ? new Date(row.subscription_expires_at) : undefined,
      usedPromoCodes: row.used_promo_codes ? JSON.parse(row.used_promo_codes) : [],
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at)
    };
  }
  
  private mapRowToQuest(row: any): Quest {
    return {
      id: row.id,
      userId: row.user_id,
      history: row.history,
      isActive: Boolean(row.is_active),
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at)
    };
  }

  close(): void {
    this.db.close();
  }
}
