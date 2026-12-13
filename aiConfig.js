'use strict';

function resolveAIConfig(env = process.env) {
    return {
        endpoint: env.AI_ENDPOINT || 'https://proxyapi.ru',
        model: 'openai/gpt-4o',
        quoteModel: 'deepseek/deepseek-v3.2'
    };
}

module.exports = { resolveAIConfig };
