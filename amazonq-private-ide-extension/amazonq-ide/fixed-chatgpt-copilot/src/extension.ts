import * as vscode from 'vscode';
import axios from 'axios';

interface ChatGPTSettings {
    apiKey: string;
    model: string;
    maxTokens: number;
    temperature: number;
}

interface ChatGPTMessage {
    role: 'system' | 'user' | 'assistant';
    content: string;
}

interface ChatGPTResponse {
    choices: Array<{
        message: {
            content: string;
        };
    }>;
    error?: {
        message: string;
        type: string;
    };
}

export class FixedChatGPTCopilot {
    private settings: ChatGPTSettings;

    constructor() {
        this.settings = this.loadSettings();
    }

    private loadSettings(): ChatGPTSettings {
        const config = vscode.workspace.getConfiguration('fixed-chatgpt-copilot');
        return {
            apiKey: config.get('apiKey', ''),
            model: config.get('model', 'gpt-3.5-turbo'),
            maxTokens: config.get('maxTokens', 2000),
            temperature: config.get('temperature', 0.7)
        };
    }

    private async validateAPIKey(): Promise<boolean> {
        if (!this.settings.apiKey) {
            await this.showErrorMessage('API Key not configured. Please configure your OpenAI API key first.');
            return false;
        }

        if (!this.settings.apiKey.startsWith('sk-')) {
            await this.showErrorMessage('Invalid API key format. OpenAI API keys should start with "sk-".');
            return false;
        }

        return true;
    }

    private async showErrorMessage(message: string): Promise<void> {
        const action = await vscode.window.showErrorMessage(message, 'Configure API Key');
        if (action === 'Configure API Key') {
            await vscode.commands.executeCommand('fixed-chatgpt-copilot.configureAPIKey');
        }
    }

    private async makeAPIRequest(messages: ChatGPTMessage[]): Promise<string> {
        try {
            const response = await axios.post('https://api.openai.com/v1/chat/completions', {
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

            const data: ChatGPTResponse = response.data;
            
            if (data.choices && data.choices.length > 0) {
                return data.choices[0].message.content;
            } else {
                throw new Error('No response received from ChatGPT');
            }
        } catch (error: any) {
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
            } else if (error.code === 'ECONNABORTED') {
                throw new Error('Request timeout. Please try again.');
            } else {
                throw new Error(`Network error: ${error.message}`);
            }
        }
    }

    private getSelectedText(): string {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return '';
        }

        const selection = editor.selection;
        if (selection.isEmpty) {
            return editor.document.getText();
        } else {
            return editor.document.getText(selection);
        }
    }

    private getLanguage(): string {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return 'text';
        }
        return editor.document.languageId;
    }

    public async askChatGPT(): Promise<void> {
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
        } catch (error: any) {
            await this.showErrorMessage(`Error: ${error.message}`);
        }
    }

    public async explainCode(): Promise<void> {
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
        } catch (error: any) {
            await this.showErrorMessage(`Error: ${error.message}`);
        }
    }

    public async optimizeCode(): Promise<void> {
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
        } catch (error: any) {
            await this.showErrorMessage(`Error: ${error.message}`);
        }
    }

    public async generateCode(): Promise<void> {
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
        } catch (error: any) {
            await this.showErrorMessage(`Error: ${error.message}`);
        }
    }

    public async configureAPIKey(): Promise<void> {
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

    private async processChatGPTRequest(prompt: string): Promise<void> {
        const messages: ChatGPTMessage[] = [
            {
                role: 'system',
                content: 'You are a helpful coding assistant. Provide clear, concise, and accurate responses.'
            },
            {
                role: 'user',
                content: prompt
            }
        ];

        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: "ChatGPT is thinking...",
            cancellable: false
        }, async (progress) => {
            try {
                const response = await this.makeAPIRequest(messages);
                
                // Create a new document to show the response
                const doc = await vscode.workspace.openTextDocument({
                    content: `ChatGPT Response:\n\n${response}\n\n---\nPrompt: ${prompt}`,
                    language: 'markdown'
                });
                
                await vscode.window.showTextDocument(doc);
            } catch (error: any) {
                throw error;
            }
        });
    }
}

export function activate(context: vscode.ExtensionContext) {
    console.log('Fixed ChatGPT Copilot extension is now active!');

    const copilot = new FixedChatGPTCopilot();

    // Register commands
    const commands = [
        vscode.commands.registerCommand('fixed-chatgpt-copilot.askChatGPT', () => copilot.askChatGPT()),
        vscode.commands.registerCommand('fixed-chatgpt-copilot.explainCode', () => copilot.explainCode()),
        vscode.commands.registerCommand('fixed-chatgpt-copilot.optimizeCode', () => copilot.optimizeCode()),
        vscode.commands.registerCommand('fixed-chatgpt-copilot.generateCode', () => copilot.generateCode()),
        vscode.commands.registerCommand('fixed-chatgpt-copilot.configureAPIKey', () => copilot.configureAPIKey())
    ];

    context.subscriptions.push(...commands);

    // Show welcome message if API key is not configured
    const config = vscode.workspace.getConfiguration('fixed-chatgpt-copilot');
    if (!config.get('apiKey')) {
        vscode.window.showInformationMessage(
            'Welcome to Fixed ChatGPT Copilot! Please configure your API key to get started.',
            'Configure API Key'
        ).then(selection => {
            if (selection === 'Configure API Key') {
                copilot.configureAPIKey();
            }
        });
    }
}

export function deactivate() {
    console.log('Fixed ChatGPT Copilot extension is now deactivated');
}
