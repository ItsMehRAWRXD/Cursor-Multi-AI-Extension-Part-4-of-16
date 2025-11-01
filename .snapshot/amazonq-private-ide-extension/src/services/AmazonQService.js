const BaseService = require('../core/BaseService');
const Message = require('../domain/Message');

class AmazonQService extends BaseService {
    constructor(dependencies) {
        super(dependencies);
        this.bedrockClient = dependencies.bedrockClient;
        this.conversationManager = dependencies.conversationManager;
        this.cacheManager = dependencies.cacheManager;
    }

    async ask(question, context = null) {
        const cacheKey = `ask:${question}`;
        const cached = this.cacheManager?.get(cacheKey);
        if (cached) return cached;

        const messages = this.buildMessages(question, context);
        const response = await this.bedrockClient.invoke(messages);
        
        this.cacheManager?.set(cacheKey, response, 3600);
        this.conversationManager?.addMessage(new Message('user', question));
        this.conversationManager?.addMessage(new Message('assistant', response));
        
        return response;
    }

    buildMessages(question, context) {
        const messages = [];
        
        if (context) {
            messages.push({
                role: 'user',
                content: `${context.getPromptContext()}\n\n${context.getFormattedCode()}\n\n${question}`
            });
        } else {
            messages.push({ role: 'user', content: question });
        }
        
        return messages;
    }
}

module.exports = AmazonQService;
