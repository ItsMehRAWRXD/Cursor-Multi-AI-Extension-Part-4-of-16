"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deactivate = exports.activate = exports.FixedChatGPTCopilot = void 0;
const vscode = __importStar(require("vscode"));
const axios_1 = __importDefault(require("axios"));
const chatgpt_web_auth_1 = require("./chatgpt-web-auth");
class FixedChatGPTCopilot {
    constructor(context) {
        this.webAuth = null;
        this.useWebAuth = false;
        this.settings = this.loadSettings();
        if (context) {
            this.webAuth = new chatgpt_web_auth_1.ChatGPTWebAuth(context);
            this.useWebAuth = vscode.workspace.getConfiguration('fixed-chatgpt-copilot').get('useWebAuth', false);
        }
    }
    loadSettings() {
        const config = vscode.workspace.getConfiguration('fixed-chatgpt-copilot');
        return {
            apiKey: config.get('apiKey', ''),
            model: config.get('model', 'gpt-3.5-turbo'),
            maxTokens: config.get('maxTokens', 2000),
            temperature: config.get('temperature', 0.7)
        };
    }
    async validateAPIKey() {
        if (this.useWebAuth && this.webAuth) {
            if (!this.webAuth.isLoggedIn()) {
                const action = await vscode.window.showWarningMessage('Not logged in to ChatGPT. Please login first.', 'Login with ChatGPT', 'Use API Key Instead');
                if (action === 'Login with ChatGPT') {
                    return await this.webAuth.login();
                }
                else if (action === 'Use API Key Instead') {
                    this.useWebAuth = false;
                    await vscode.workspace.getConfiguration('fixed-chatgpt-copilot').update('useWebAuth', false, vscode.ConfigurationTarget.Global);
                    return await this.validateAPIKey();
                }
                return false;
            }
            return true;
        }
        if (!this.settings.apiKey) {
            const action = await vscode.window.showErrorMessage('API Key not configured.', 'Configure API Key', 'Login with ChatGPT Website');
            if (action === 'Configure API Key') {
                await vscode.commands.executeCommand('fixed-chatgpt-copilot.configureAPIKey');
            }
            else if (action === 'Login with ChatGPT Website') {
                this.useWebAuth = true;
                await vscode.workspace.getConfiguration('fixed-chatgpt-copilot').update('useWebAuth', true, vscode.ConfigurationTarget.Global);
                if (this.webAuth) {
                    return await this.webAuth.login();
                }
            }
            return false;
        }
        if (!this.settings.apiKey.startsWith('sk-')) {
            await this.showErrorMessage('Invalid API key format. OpenAI API keys should start with "sk-".');
            return false;
        }
        return true;
    }
    async showErrorMessage(message) {
        const action = await vscode.window.showErrorMessage(message, 'Configure API Key');
        if (action === 'Configure API Key') {
            await vscode.commands.executeCommand('fixed-chatgpt-copilot.configureAPIKey');
        }
    }
    async makeAPIRequest(messages) {
        try {
            const response = await axios_1.default.post('https://api.openai.com/v1/chat/completions', {
                model: this.settings.model,
                messages: messages,
                max_tokens: this.settings.maxTokens,
                temperature: this.settings.temperature
            }, {
                headers: {
                    'Authorization': `Bearer ${this.settings.apiKey}`,
                    'Content-Type': 'application/json'
                },
                timeout: 30000
            });
            const data = response.data;
            if (data.choices && data.choices.length > 0) {
                return data.choices[0].message.content;
            }
            else {
                throw new Error('No response received from ChatGPT');
            }
        }
        catch (error) {
            console.error('ChatGPT API Error:', error);
            if (error.response) {
                const status = error.response.status;
                const errorData = error.response.data;
                switch (status) {
                    case 401:
                        throw new Error('Invalid API key. Please check your OpenAI API key.');
                    case 429:
                        throw new Error('Rate limit exceeded. Please try again later.');
                    case 500:
                        throw new Error('OpenAI server error. Please try again later.');
                    default:
                        throw new Error(`API Error (${status}): ${errorData?.error?.message || 'Unknown error'}`);
                }
            }
            else if (error.code === 'ECONNABORTED') {
                throw new Error('Request timeout. Please try again.');
            }
            else {
                throw new Error(`Network error: ${error.message}`);
            }
        }
    }
    getSelectedText() {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return '';
        }
        const selection = editor.selection;
        if (selection.isEmpty) {
            return editor.document.getText();
        }
        else {
            return editor.document.getText(selection);
        }
    }
    getLanguage() {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return 'text';
        }
        return editor.document.languageId;
    }
    async askChatGPT() {
        try {
            if (!(await this.validateAPIKey())) {
                return;
            }
            const question = await vscode.window.showInputBox({
                prompt: 'Ask ChatGPT anything',
                placeHolder: 'Enter your question...'
            });
            if (!question) {
                return;
            }
            await this.processChatGPTRequest(question);
        }
        catch (error) {
            await this.showErrorMessage(`Error: ${error.message}`);
        }
    }
    async explainCode() {
        try {
            if (!(await this.validateAPIKey())) {
                return;
            }
            const selectedText = this.getSelectedText();
            if (!selectedText) {
                await vscode.window.showWarningMessage('Please select some code to explain.');
                return;
            }
            const language = this.getLanguage();
            const prompt = `Please explain the following ${language} code:\n\n${selectedText}`;
            await this.processChatGPTRequest(prompt);
        }
        catch (error) {
            await this.showErrorMessage(`Error: ${error.message}`);
        }
    }
    async optimizeCode() {
        try {
            if (!(await this.validateAPIKey())) {
                return;
            }
            const selectedText = this.getSelectedText();
            if (!selectedText) {
                await vscode.window.showWarningMessage('Please select some code to optimize.');
                return;
            }
            const language = this.getLanguage();
            const prompt = `Please optimize the following ${language} code for better performance and readability:\n\n${selectedText}`;
            await this.processChatGPTRequest(prompt);
        }
        catch (error) {
            await this.showErrorMessage(`Error: ${error.message}`);
        }
    }
    async generateCode() {
        try {
            if (!(await this.validateAPIKey())) {
                return;
            }
            const description = await vscode.window.showInputBox({
                prompt: 'Describe the code you want to generate',
                placeHolder: 'e.g., Create a React component for a login form'
            });
            if (!description) {
                return;
            }
            const language = this.getLanguage();
            const prompt = `Generate ${language} code for: ${description}`;
            await this.processChatGPTRequest(prompt);
        }
        catch (error) {
            await this.showErrorMessage(`Error: ${error.message}`);
        }
    }
    async configureAPIKey() {
        const apiKey = await vscode.window.showInputBox({
            prompt: 'Enter your OpenAI API key',
            placeHolder: 'sk-...',
            password: true,
            validateInput: (value) => {
                if (!value) {
                    return 'API key is required';
                }
                if (!value.startsWith('sk-')) {
                    return 'API key should start with "sk-"';
                }
                if (value.length < 20) {
                    return 'API key seems too short';
                }
                return null;
            }
        });
        if (apiKey) {
            await vscode.workspace.getConfiguration('fixed-chatgpt-copilot').update('apiKey', apiKey, vscode.ConfigurationTarget.Global);
            await vscode.window.showInformationMessage('API key configured successfully!');
        }
    }
    async processChatGPTRequest(prompt) {
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: "ChatGPT is thinking...",
            cancellable: false
        }, async (progress) => {
            try {
                let response;
                if (this.useWebAuth && this.webAuth) {
                    response = await this.webAuth.sendMessage(prompt);
                }
                else {
                    const messages = [
                        {
                            role: 'system',
                            content: 'You are a helpful coding assistant. Provide clear, concise, and accurate responses.'
                        },
                        {
                            role: 'user',
                            content: prompt
                        }
                    ];
                    response = await this.makeAPIRequest(messages);
                }
                const doc = await vscode.workspace.openTextDocument({
                    content: `ChatGPT Response:\n\n${response}\n\n---\nPrompt: ${prompt}`,
                    language: 'markdown'
                });
                await vscode.window.showTextDocument(doc);
            }
            catch (error) {
                throw error;
            }
        });
    }
}
exports.FixedChatGPTCopilot = FixedChatGPTCopilot;
function activate(context) {
    console.log('Fixed ChatGPT Copilot extension is now active!');
    const copilot = new FixedChatGPTCopilot(context);
    // Register commands
    const commands = [
        vscode.commands.registerCommand('fixed-chatgpt-copilot.askChatGPT', () => copilot.askChatGPT()),
        vscode.commands.registerCommand('fixed-chatgpt-copilot.explainCode', () => copilot.explainCode()),
        vscode.commands.registerCommand('fixed-chatgpt-copilot.optimizeCode', () => copilot.optimizeCode()),
        vscode.commands.registerCommand('fixed-chatgpt-copilot.generateCode', () => copilot.generateCode()),
        vscode.commands.registerCommand('fixed-chatgpt-copilot.configureAPIKey', () => copilot.configureAPIKey()),
        vscode.commands.registerCommand('fixed-chatgpt-copilot.loginWeb', async () => {
            if (copilot['webAuth']) {
                await copilot['webAuth'].login();
            }
        }),
        vscode.commands.registerCommand('fixed-chatgpt-copilot.logoutWeb', async () => {
            if (copilot['webAuth']) {
                await copilot['webAuth'].logout();
            }
        })
    ];
    context.subscriptions.push(...commands);
    // Show welcome message
    const config = vscode.workspace.getConfiguration('fixed-chatgpt-copilot');
    const useWebAuth = config.get('useWebAuth', false);
    if (!useWebAuth && !config.get('apiKey')) {
        vscode.window.showInformationMessage('Welcome to Fixed ChatGPT Copilot!', 'Login with ChatGPT Website', 'Use API Key').then(selection => {
            if (selection === 'Login with ChatGPT Website') {
                vscode.commands.executeCommand('fixed-chatgpt-copilot.loginWeb');
            }
            else if (selection === 'Use API Key') {
                copilot.configureAPIKey();
            }
        });
    }
}
exports.activate = activate;
function deactivate() {
    console.log('Fixed ChatGPT Copilot extension is now deactivated');
}
exports.deactivate = deactivate;
//# sourceMappingURL=extension.js.map