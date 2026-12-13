'use strict';

function resolveAIConfig(env = process.env) {
    return {
        endpoint: env.AI_ENDPOINT || 'https://api.proxyapi.ru/v1/chat/completions',
        model: 'deepseek-v3.2',
        quoteModel: 'deepseek-v3.2'
    };
}

module.exports = { resolveAIConfig };
