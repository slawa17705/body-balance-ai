'use strict';

function resolveAIConfig(env = process.env) {
    return {
        endpoint: env.AI_ENDPOINT || 'https://api.proxyapi.ru/v1/chat/completions',
        model: 'gpt-4o',
        quoteModel: env.QUOTE_MODEL || 'deepseek-chat'
    };
}

module.exports = { resolveAIConfig };
