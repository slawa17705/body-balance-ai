'use strict';

function resolveAIConfig(env = process.env) {
    return {
        endpoint: env.AI_ENDPOINT || 'https://proxyapi.ru',
        model: 'gpt-4o',
        quoteModel: 'deepseek-v3.2'
    };
}

module.exports = { resolveAIConfig };
