import axios from 'axios';
import { BotConfig, TinkoffPaymentRequest, TinkoffPaymentResponse, TinkoffPaymentStatusResponse } from '../types';
import * as crypto from 'crypto';

export class TinkoffService {
  private terminalKey: string;
  private secretKey: string;
  private apiUrl = 'https://securepay.tinkoff.ru/v2';

  constructor(config: BotConfig) {
    this.terminalKey = config.tinkoffTerminalKey;
    this.secretKey = config.tinkoffSecretKey;
  }

  private generateToken(request: Record<string, any>): string {
    const values = Object.keys(request)
      .sort()
      .filter(key => key !== 'Token' && key !== 'Receipt' && key !== 'DATA')
      .map(key => request[key])
      .join('');
    
    const dataToHash = values + this.secretKey;
    const hash = crypto.createHash('sha256').update(dataToHash).digest('hex');
    return hash;
  }

  async createPayment(amount: number, orderId: string, description: string): Promise<TinkoffPaymentResponse> {
    const request: TinkoffPaymentRequest = {
      TerminalKey: this.terminalKey,
      Amount: amount * 100, // в копейках
      OrderId: orderId,
      Description: description,
    };

    request.Token = this.generateToken(request);

    try {
      const response = await axios.post<TinkoffPaymentResponse>(`${this.apiUrl}/Init`, request);
      if (!response.data.Success) {
        throw new Error(`Tinkoff API Error: ${response.data.Message}`);
      }
      return response.data;
    } catch (error) {
      console.error('Tinkoff API Error:', error);
      throw new Error('Ошибка при создании платежа в Tinkoff');
    }
  }

  async getPaymentState(paymentId: string): Promise<TinkoffPaymentStatusResponse> {
    const request = {
      TerminalKey: this.terminalKey,
      PaymentId: paymentId,
    };

    const token = this.generateToken(request);

    try {
      const response = await axios.post<TinkoffPaymentStatusResponse>(`${this.apiUrl}/GetState`, { ...request, Token: token });
      if (!response.data.Success) {
        throw new Error(`Tinkoff API Error: ${response.data.ErrorCode}`);
      }
      return response.data;
    } catch (error) {
      console.error('Tinkoff API Error:', error);
      throw new Error('Ошибка при получении статуса платежа');
    }
  }
}
