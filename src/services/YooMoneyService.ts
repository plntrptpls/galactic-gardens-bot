import axios from 'axios';
import { BotConfig, YooMoneyPaymentRequest, YooMoneyPaymentResponse } from '../types';

export class YooMoneyService {
  private walletId: string;
  private secret: string;
  private baseUrl = 'https://yoomoney.ru/api';

  constructor(config: BotConfig) {
    this.walletId = config.yoomoneyWalletId;
    this.secret = config.yoomoneySecret;
  }

  async createPayment(amount: number, description: string, returnUrl: string): Promise<YooMoneyPaymentResponse> {
    try {
      const paymentData: YooMoneyPaymentRequest = {
        amount: amount,
        currency: 'RUB',
        description: description,
        return_url: returnUrl,
        payment_method_types: ['bank_card', 'yoo_money']
      };

      const response = await axios.post(
        `${this.baseUrl}/v3/payments`,
        paymentData,
        {
          headers: {
            'Authorization': `Bearer ${this.secret}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;
    } catch (error) {
      console.error('YooMoney API Error:', error);
      throw new Error('Ошибка при создании платежа в YooMoney');
    }
  }

  async getPaymentStatus(paymentId: string): Promise<YooMoneyPaymentResponse> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/v3/payments/${paymentId}`,
        {
          headers: {
            'Authorization': `Bearer ${this.secret}`
          }
        }
      );

      return response.data;
    } catch (error) {
      console.error('YooMoney API Error:', error);
      throw new Error('Ошибка при получении статуса платежа');
    }
  }

  generatePaymentUrl(paymentId: string): string {
    return `https://yoomoney.ru/checkout/payments/v2/show?orderId=${paymentId}`;
  }

  async verifyWebhook(data: any, signature: string): Promise<boolean> {
    // Простая проверка подписи (в реальном проекте используйте более надежную проверку)
    try {
      const crypto = require('crypto');
      const expectedSignature = crypto
        .createHmac('sha256', this.secret)
        .update(JSON.stringify(data))
        .digest('hex');
      
      return signature === expectedSignature;
    } catch (error) {
      console.error('Webhook verification error:', error);
      return false;
    }
  }
}
