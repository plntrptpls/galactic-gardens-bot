import axios from 'axios';
import { BotConfig } from '../types';

export class YandexGPTService {
  private apiKey: string;
  private folderId: string;

  constructor(config: BotConfig) {
    this.apiKey = config.yandexApiKey;
    this.folderId = config.yandexFolderId;
  }

  async generateResponse(prompt: string): Promise<string> {
    try {
      console.log('Sending request to Yandex GPT with:', {
        folderId: this.folderId,
        prompt: prompt.substring(0, 50) + '...'
      });

      const response = await axios.post(
        'https://llm.api.cloud.yandex.net/foundationModels/v1/completion',
        {
          modelUri: `gpt://${this.folderId}/yandexgpt`,
          completionOptions: {
            stream: false,
            temperature: 0.7,
            maxTokens: 1000
          },
          messages: [
            {
              role: "user",
              text: prompt
            }
          ]
        },
        {
          headers: {
            'Authorization': `Api-Key ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      console.log('Yandex GPT response received');
      return response.data.result.alternatives[0].message.text || 'Извините, не удалось сгенерировать ответ.';
    } catch (error: any) {
      console.error('Yandex GPT API Error:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      throw new Error('Ошибка при обращении к Yandex GPT API');
    }
  }

  async generateResponseWithContext(prompt: string, context?: string): Promise<string> {
    try {
      let systemPrompt = "Ты полезный AI-ассистент. Отвечай на русском языке, будь дружелюбным и полезным.";
      
      if (context) {
        systemPrompt += `\n\nКонтекст: ${context}`;
      }

      const response = await axios.post(
        'https://llm.api.cloud.yandex.net/foundationModels/v1/completion',
        {
          modelUri: `gpt://${this.folderId}/yandexgpt`,
          completionOptions: {
            stream: false,
            temperature: 0.7,
            maxTokens: 1000
          },
          messages: [
            {
              role: "user",
              text: `${systemPrompt}\n\nВопрос: ${prompt}`
            }
          ]
        },
        {
          headers: {
            'Authorization': `Api-Key ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      return response.data.result.alternatives[0].message.text || 'Извините, не удалось сгенерировать ответ.';
    } catch (error: any) {
      console.error('Yandex GPT API Error:', error);
      throw new Error('Ошибка при обращении к Yandex GPT API');
    }
  }

  async generateQuestStep(history: any[], playerChoice?: string): Promise<{ situation: string, choices: string[] }> {
    const systemPrompt = `Ты — Мастер Игры в текстовом квесте "Галактические Грядки".
Сеттинг: Юмористическая космоопера, где проблемы галактического масштаба решаются с помощью огородной смекалки.
Твоя задача:
1.  Сгенерировать текстовый блок, описывающий ситуацию.
2.  Предложить 2-4 варианта действия.
3.  Текст должен быть легким, ироничным, с отсылками к научной фантастике и дачной культуре.
4.  Никогда не заканчивай повествование. Всегда предлагай варианты действий.
5.  Формат ответа СТРОГО JSON: {"situation": "текст ситуации", "choices": ["вариант 1", "вариант 2", "вариант 3"]}.`;

    const messages = [
      {
        role: "system",
        text: systemPrompt
      }
    ];

    if (history.length === 0) {
      // Генерация завязки
      messages.push({
        role: "user",
        text: "Сгенерируй завязку для нового квеста. Например: 'Вы — капитан старенького звездолета Тяпка-1...'."
      });
    } else {
      // Продолжение квеста
      const historyText = history.map(item => `Ситуация: ${item.situation}\nВыбор игрока: ${item.choice}`).join('\n\n');
      messages.push({
        role: "user",
        text: `Вот история предыдущих событий:\n${historyText}\n\nПоследний выбор игрока: "${playerChoice}".\n\nСгенерируй следующий шаг.`
      });
    }

    try {
      const response = await axios.post(
        'https://llm.api.cloud.yandex.net/foundationModels/v1/completion',
        {
          modelUri: `gpt://${this.folderId}/yandexgpt`,
          completionOptions: {
            stream: false,
            temperature: 0.8,
            maxTokens: 1500
          },
          messages: messages
        },
        {
          headers: {
            'Authorization': `Api-Key ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 40000
        }
      );

      const gptResponseText = response.data.result.alternatives[0].message.text;
      
      // Попытка исправить JSON, если он некорректен
      const fixedJson = gptResponseText.replace(/```json\n|\n```/g, '').trim();

      try {
        const parsedResponse = JSON.parse(fixedJson);
        if (parsedResponse.situation && Array.isArray(parsedResponse.choices)) {
          return parsedResponse;
        } else {
          throw new Error('Invalid JSON structure');
        }
      } catch (e) {
        console.error("Failed to parse YandexGPT response as JSON:", gptResponseText, e);
        // Аварийный вариант, если JSON совсем не парсится
        return {
          situation: "Космический эфир трещит от помех... кажется, мы потеряли связь с реальностью. Попробуйте начать квест заново.",
          choices: ["Начать новый квест"]
        };
      }

    } catch (error: any) {
      console.error('Yandex GPT API Error:', error);
      throw new Error('Ошибка при обращении к Yandex GPT API');
    }
  }
}
