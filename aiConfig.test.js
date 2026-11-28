'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveAIConfig } = require('./aiConfig');

test('uses ProxyAPI defaults when PROXY_API_KEY is configured', () => {
    assert.deepEqual(resolveAIConfig({ PROXY_API_KEY: 'test-key' }), {
        endpoint: 'https://api.proxyapi.ru/v1/chat/completions',
        model: 'gpt-4o',
        quoteModel: 'deepseek-chat'
    });
});

test('uses OpenRouter endpoint and model slugs with OPENROUTER_API_KEY', () => {
    assert.deepEqual(resolveAIConfig({ OPENROUTER_API_KEY: 'test-key' }), {
        endpoint: 'https://openrouter.ai/api/v1/chat/completions',
        model: 'openai/gpt-4o',
        quoteModel: 'deepseek/deepseek-chat'
    });
});

test('prefers ProxyAPI when both provider keys are present', () => {
    assert.equal(resolveAIConfig({
        PROXY_API_KEY: 'proxy-key',
        OPENROUTER_API_KEY: 'openrouter-key'
    }).endpoint, 'https://api.proxyapi.ru/v1/chat/completions');
});

test('allows explicit endpoint and model overrides', () => {
    assert.deepEqual(resolveAIConfig({
        OPENROUTER_API_KEY: 'test-key',
        AI_ENDPOINT: 'https://gateway.example.test/v1/chat/completions',
        AI_MODEL: 'custom-main-model',
        QUOTE_MODEL: 'custom-quote-model'
    }), {
        endpoint: 'https://gateway.example.test/v1/chat/completions',
        model: 'custom-main-model',
        quoteModel: 'custom-quote-model'
    });
});
