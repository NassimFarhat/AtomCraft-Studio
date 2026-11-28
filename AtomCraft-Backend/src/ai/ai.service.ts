import {
  HttpException,
  Injectable,
  Logger,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  formatIssues,
  getRegistry,
  sanitizeComposition,
  validateComposition,
} from '@atomcraft-studio/shared';
import type { Composition } from '@atomcraft-studio/shared';
import type { AuthUser } from '../common/public.decorator.js';
import { UsageService } from '../usage/usage.service.js';
import type { Usage } from '../usage/usage.service.js';
import { GeminiClient } from './gemini.client.js';
import { SYSTEM_INSTRUCTION, buildPrompt } from './prompt.js';
import type { PromptInput } from './prompt.js';

export interface ComposeRequest extends Omit<PromptInput, 'problems'> {}

export interface ComposeResponse {
  explanation: string;
  composition?: Composition;
  removed?: string[];
  usage: Usage['ai'];
}

const registry = getRegistry();

interface Parsed {
  explanation: string;
  compositionJson: string;
}

function parseEnvelope(text: string): Parsed | undefined {
  try {
    const value = JSON.parse(text) as Partial<Parsed>;
    if (typeof value.explanation !== 'string') return undefined;
    return {
      explanation: value.explanation,
      compositionJson:
        typeof value.compositionJson === 'string' ? value.compositionJson : '',
    };
  } catch {
    return undefined;
  }
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly gemini: GeminiClient,
    private readonly usage: UsageService,
  ) {}

  async compose(
    user: AuthUser,
    request: ComposeRequest,
  ): Promise<ComposeResponse> {
    if (request.mode !== 'generate' && !request.composition) {
      throw new UnprocessableEntityException({
        code: 'COMPOSITION_REQUIRED',
        message: 'Send the current composition for this mode.',
      });
    }
    // Reserve the quota first (atomic), and give it back if Gemini fails: users are not charged for errors.
    if (!(await this.usage.consumeAi(user))) {
      const { ai } = await this.usage.forUser(user);
      throw new HttpException(
        {
          code: 'PLAN_LIMIT',
          message: `You have used your ${ai.limit} AI requests for today.`,
          details: { limit: 'ai', max: ai.limit, resetsAt: ai.resetsAt },
        },
        403,
      );
    }
    const started = Date.now();
    try {
      const result = await this.run(request);
      this.logger.log(
        `compose mode=${request.mode} user=${user.id} ok ms=${Date.now() - started}`,
      );
      return { ...result, usage: (await this.usage.forUser(user)).ai };
    } catch (error) {
      await this.usage.refundAi(user);
      // Never log the prompt or the answer: they may hold user data.
      this.logger.warn(
        `compose mode=${request.mode} user=${user.id} failed ms=${Date.now() - started}`,
      );
      throw error;
    }
  }

  private async run(
    request: ComposeRequest,
  ): Promise<Omit<ComposeResponse, 'usage'>> {
    let problems: string | undefined;
    for (let attempt = 0; attempt < 2; attempt++) {
      const text = await this.gemini.generate({
        system: SYSTEM_INSTRUCTION,
        prompt: buildPrompt({ ...request, ...(problems ? { problems } : {}) }),
      });
      const envelope = parseEnvelope(text);
      if (!envelope) {
        problems =
          'The answer was not the required JSON object with "explanation" and "compositionJson".';
        continue;
      }
      if (
        request.mode === 'explain' ||
        envelope.compositionJson.trim() === ''
      ) {
        // A limitation or an explanation: nothing to validate, nothing is invented.
        return { explanation: envelope.explanation };
      }
      let raw: unknown;
      try {
        raw = JSON.parse(envelope.compositionJson);
      } catch {
        problems = '"compositionJson" is not valid JSON.';
        continue;
      }
      const { composition, removed } = sanitizeComposition(raw, registry);
      const check = composition
        ? validateComposition(composition, registry)
        : undefined;
      if (composition && check?.ok) {
        return {
          explanation: envelope.explanation,
          composition,
          ...(removed.length
            ? { removed: removed.slice(0, 20).map((r) => r.message) }
            : {}),
        };
      }
      problems = composition
        ? formatIssues(check?.issues.slice(0, 10) ?? [])
        : removed
            .slice(0, 10)
            .map((r) => `${r.path}: ${r.message}`)
            .join('\n') || 'No usable root node.';
    }
    throw new UnprocessableEntityException({
      code: 'AI_INVALID_OUTPUT',
      message:
        'The assistant could not produce a valid composition from the available components. Try describing it differently.',
    });
  }
}
