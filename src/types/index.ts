export interface User {
  id: number;
  telegramId: number;
  username?: string;
  firstName?: string;
  lastName?: string;
  freeQuests: number;
  paidQuests: number;
  isSubscribed: boolean;
  subscriptionExpiresAt?: Date;
  usedPromoCodes: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Quest {
    id: number;
    userId: number;
    history: string; // JSON string of previous steps
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface Payment {
  id: number;
  userId: number;
  amount: number;
  status: 'pending' | 'completed' | 'failed';
  yoomoneyPaymentId?: string;
  tinkoffPaymentId?: string;
  createdAt: Date;
  completedAt?: Date;
}

export interface BotConfig {
  botToken: string;
  yandexApiKey: string;
  yandexFolderId: string;
  yoomoneyWalletId: string;
  yoomoneySecret: string;
  webhookUrl?: string;
  webhookPort?: number;
  subscriptionPrice: number;
  freeMessagesLimit: number;
  databasePath: string;
  tinkoffTerminalKey: string;
  tinkoffSecretKey: string;
}

export interface YooMoneyPaymentRequest {
  amount: number;
  currency: string;
  description: string;
  return_url: string;
  payment_method_types: string[];
}

export interface YooMoneyPaymentResponse {
  id: string;
  status: string;
  paid: boolean;
  amount: {
    value: string;
    currency: string;
  };
  created_at: string;
  description: string;
  metadata: any;
  recipient: {
    account_id: string;
    gateway_id: string;
  };
}

export interface TinkoffPaymentRequest {
  TerminalKey: string;
  Amount: number;
  OrderId: string;
  Description: string;
  Token?: string;
  DATA?: { [key: string]: string };
  Receipt?: any;
  SuccessURL?: string;
  FailURL?: string;
}

export interface TinkoffPaymentResponse {
  Success: boolean;
  ErrorCode: string;
  Message?: string;
  PaymentId: string;
  PaymentURL: string;
  Status: string;
}

export interface TinkoffPaymentStatusResponse {
  TerminalKey: string;
  PaymentId: string;
  OrderId: string;
  Success: boolean;
  Status: string;
  ErrorCode: string;
  Amount: number;
  CardId?: number;
  Pan?: string;
  Token?: string;
}

export interface PromoCode {
  id: number;
  code: string;
  bonusQuests: number;
  isActive: boolean;
  createdAt: Date;
  expiresAt?: Date;
}

export interface PromoCodeUsage {
  id: number;
  userId: number;
  promoCodeId: number;
  usedAt: Date;
}
