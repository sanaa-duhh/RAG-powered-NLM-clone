'use strict';

const { logInfo, logWarn, logError } = require('../utils/logger');

/**
 * These env vars are required when running in production.
 * In development, their absence is a warning (Phase 1 stubs don't call them yet).
 * In production, absence means an immediate startup failure with a clear message.
 */
const REQUIRED_IN_PRODUCTION = ['QDRANT_URL', 'CLIENT_URL'];

/**
 * Requirements that depend on which provider is configured:
 * - chat model: LLM_API_KEY (any OpenAI-compatible endpoint) or MISTRAL_API_KEY
 * - embeddings: HF_API_KEY only when EMBEDDING_PROVIDER=huggingface; local needs nothing
 * - Qdrant: an API key only for a hosted (https) cluster, not a local instance
 */
function conditionalRequirements() {
  const missing = [];
  if (!process.env.LLM_API_KEY && !process.env.MISTRAL_API_KEY) missing.push('LLM_API_KEY or MISTRAL_API_KEY');
  if ((process.env.EMBEDDING_PROVIDER || 'huggingface') === 'huggingface' && !process.env.HF_API_KEY) missing.push('HF_API_KEY');
  if ((process.env.EMBEDDING_PROVIDER || '') === 'openai' && !process.env.OPENAI_API_KEY) missing.push('OPENAI_API_KEY');
  if ((process.env.QDRANT_URL || '').startsWith('https://') && !process.env.QDRANT_API_KEY) missing.push('QDRANT_API_KEY');
  return missing;
}

/**
 * Run at startup before any routes are registered.
 * Fails fast in production so broken deployments are caught at boot, not at runtime.
 */
function validateEnv() {
  const missing = [...REQUIRED_IN_PRODUCTION.filter((key) => !process.env[key]), ...conditionalRequirements()];

  if (process.env.NODE_ENV === 'production' && missing.length > 0) {
    logError('CONFIG', `Missing required environment variables:\n  ${missing.join('\n  ')}`);
    logError('CONFIG', 'Set these in your Render dashboard before deploying.');
    process.exit(1);
  }

  if (process.env.NODE_ENV !== 'production' && missing.length > 0) {
    logWarn(
      'CONFIG',
      `Missing env vars: ${missing.join(', ')}`,
    );
  }

  logInfo('Environment configuration loaded');
}

module.exports = { validateEnv };
