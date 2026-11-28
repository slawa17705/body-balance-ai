'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveAIConfig } = require('./aiConfig');

test('uses ProxyAPI endpoint and configured model defaults', () => {
    assert.deepEqual(resolveAIConfig({ PROXY_API_KEY: 'test-key' }), {
        endpoint: 'https://api.proxyapi.ru/v1/chat/completions',
        model: 'deepseek-chat',
        quoteModel: 'deepseek-chat'
    });
});

test('does not switch providers when an unrelated OpenRouter key is present', () => {
    assert.deepEqual(resolveAIConfig({
        PROXY_API_KEY: 'proxy-key',
        OPENROUTER_API_KEY: 'unused-key'
    }), {
        endpoint: 'https://api.proxyapi.ru/v1/chat/completions',
        model: 'deepseek-chat',
        quoteModel: 'deepseek-chat'
    });
});

test('keeps DeepSeek as the primary model even when AI_MODEL is overridden', () => {
    assert.deepEqual(resolveAIConfig({
        PROXY_API_KEY: 'test-key',
        AI_ENDPOINT: 'https://api.proxyapi.ru/v1/chat/completions',
        AI_MODEL: 'custom-proxy-model',
        QUOTE_MODEL: 'custom-quote-model'
    }), {
        endpoint: 'https://api.proxyapi.ru/v1/chat/completions',
        model: 'deepseek-chat',
        quoteModel: 'custom-quote-model'
    });
});
