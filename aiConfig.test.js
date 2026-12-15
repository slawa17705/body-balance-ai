'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveAIConfig } = require('./aiConfig');

test('uses ProxyAPI endpoint and configured model defaults', () => {
    assert.deepEqual(resolveAIConfig({ PROXY_API_KEY: 'test-key' }), {
        endpoint: 'https://api.proxyapi.ru/v1/chat/completions',
        model: 'deepseek-v3.2',
        quoteModel: 'deepseek-v3.2'
    });
});

test('does not switch providers when an unrelated OpenRouter key is present', () => {
    assert.deepEqual(resolveAIConfig({
        PROXY_API_KEY: 'proxy-key',
        OPENROUTER_API_KEY: 'unused-key'
    }), {
        endpoint: 'https://api.proxyapi.ru/v1/chat/completions',
        model: 'deepseek-v3.2',
        quoteModel: 'deepseek-v3.2'
    });
});

test('keeps the configured DeepSeek model even when model overrides are provided', () => {
    assert.deepEqual(resolveAIConfig({
        PROXY_API_KEY: 'test-key',
        AI_ENDPOINT: 'https://api.proxyapi.ru/v1/chat/completions',
        AI_MODEL: 'custom-proxy-model',
        QUOTE_MODEL: 'custom-quote-model'
    }), {
        endpoint: 'https://api.proxyapi.ru/v1/chat/completions',
        model: 'deepseek-v3.2',
        quoteModel: 'deepseek-v3.2'
    });
});
