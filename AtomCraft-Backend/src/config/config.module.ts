import { Module } from '@nestjs/common';
import { loadConfig } from './app-config.js';

/** Injection token for the validated configuration. */
export const APP_CONFIG = Symbol('APP_CONFIG');

/**
 * Provides the validated configuration, read from the environment when the app is created.
 * Feature modules import it explicitly; it is deliberately not global.
 */
@Module({
  providers: [{ provide: APP_CONFIG, useFactory: () => loadConfig() }],
  exports: [APP_CONFIG],
})
export class ConfigModule {}
