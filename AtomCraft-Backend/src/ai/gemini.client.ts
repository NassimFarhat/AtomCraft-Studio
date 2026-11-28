import {
  HttpException,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';
import { APP_CONFIG } from '../config/config.module.js';
import type { AppConfig } from '../config/app-config.js';

export interface GeminiRequest {
  system: string;
  prompt: string;
}

/**
 * The only place that talks to Gemini. Tests replace it with a fake, so no test needs a key.
 * `generate` resolves to the model's raw JSON text: `{ "explanation": string, "compositionJson": string }`.
 */
export abstract class GeminiClient {
  abstract generate(request: GeminiRequest): Promise<string>;
}

/** Structured output: a fixed envelope. The composition itself is validated by our own validator. */
const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    explanation: {
      type: 'string',
      description: 'Two or three short sentences for the user.',
    },
    compositionJson: {
      type: 'string',
      description:
        'The composition as a JSON string. Empty string when no composition is returned.',
    },
  },
  required: ['explanation', 'compositionJson'],
} as const;

@Injectable()
export class GoogleGeminiClient extends GeminiClient {
  private client?: GoogleGenAI;

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {
    super();
  }

  async generate({ system, prompt }: GeminiRequest): Promise<string> {
    if (!this.config.GEMINI_API_KEY) {
      throw new ServiceUnavailableException({
        code: 'AI_NOT_CONFIGURED',
        message: 'The AI assistant is not configured on this server.',
      });
    }
    this.client ??= new GoogleGenAI({ apiKey: this.config.GEMINI_API_KEY });
    try {
      const response = await this.client.models.generateContent({
        model: this.config.GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction: system,
          responseMimeType: 'application/json',
          responseJsonSchema: RESPONSE_SCHEMA,
          temperature: 0.2,
          abortSignal: AbortSignal.timeout(this.config.AI_REQUEST_TIMEOUT_MS),
        },
      });
      return response.text ?? '';
    } catch (error) {
      const status = (error as { status?: number }).status;
      if (status === 429)
        throw new HttpException(
          {
            code: 'AI_UPSTREAM_BUSY',
            message: 'The AI service is busy. Try again in a moment.',
          },
          503,
        );
      throw new ServiceUnavailableException({
        code: 'AI_UPSTREAM_ERROR',
        message: 'The AI service could not answer. Try again.',
      });
    }
  }
}
