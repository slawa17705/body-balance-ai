'use strict';

function resolveAIConfig(env = process.env) {
    return {
        endpoint: env.AI_ENDPOINT || 'https://proxyapi.ru',
        model: 'gpt-4o',
        quoteModel: 'deepseek-chat'
    };
}

module.exports = { resolveAIConfig };
