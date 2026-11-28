import { describe, expect, it } from 'vitest';
import { loadConfig } from './app-config.js';

describe('loadConfig', () => {
  it('applies defaults and coerces numbers', () => {
    const config = loadConfig({ JWT_SECRET: 'x'.repeat(32), PORT: '4000' });
    expect(config.PORT).toBe(4000);
    expect(config.FRONTEND_ORIGIN).toBe('http://localhost:5173');
    expect(config.FREE_MAX_COMPOSITIONS).toBe(5);
  });

  it('refuses a short JWT secret with a readable message', () => {
    expect(() => loadConfig({ JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
  });

  it('never needs the Gemini key to start', () => {
    expect(
      loadConfig({ JWT_SECRET: 'x'.repeat(32) }).GEMINI_API_KEY,
    ).toBeUndefined();
  });
});
