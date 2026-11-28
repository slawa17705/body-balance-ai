'use strict';

function resolveAIConfig(env = process.env) {
    const hasProxyKey = Boolean(env.PROXY_API_KEY);
    const hasOpenRouterKey = Boolean(env.OPENROUTER_API_KEY);
    const useOpenRouter = !hasProxyKey && hasOpenRouterKey;

    return {
        endpoint: env.AI_ENDPOINT || (useOpenRouter
            ? 'https://openrouter.ai/api/v1/chat/completions'
            : 'https://api.proxyapi.ru/v1/chat/completions'),
        model: env.AI_MODEL || (useOpenRouter ? 'openai/gpt-4o' : 'gpt-4o'),
        quoteModel: env.QUOTE_MODEL || (useOpenRouter ? 'deepseek/deepseek-chat' : 'deepseek-chat')
    };
}

module.exports = { resolveAIConfig };
