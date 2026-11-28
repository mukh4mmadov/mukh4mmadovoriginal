import { OpenAIProvider } from './openai';
import { GeminiProvider } from './gemini';
import { OpenRouterProvider } from './openrouter';

export class AIProviderFactory {
  static create(provider, config) {
    switch (provider) {
      case 'openai':
        return new OpenAIProvider(config);
      case 'gemini':
        return new GeminiProvider(config);
      case 'openrouter':
        return new OpenRouterProvider(config);
      default:
        throw new Error(`Unknown provider: ${provider}`);
    }
  }
}

export * from './openai';
export * from './gemini';
export * from './openrouter';
