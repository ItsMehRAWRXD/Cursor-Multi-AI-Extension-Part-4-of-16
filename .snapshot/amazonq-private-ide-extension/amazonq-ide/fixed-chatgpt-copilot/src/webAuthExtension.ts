import * as vscode from 'vscode';
import axios from 'axios';
import * as puppeteer from 'puppeteer';

interface ChatGPTSettings {
    useWebAuth: boolean;
    sessionToken?: string;
    accessToken?: string;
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

export class WebAuthChatGPTCopilot {
    private settings: ChatGPTSettings;
    private browser: puppeteer.Browser | null = null;
    private page: puppeteer.Page | null = null;

    constructor() {
        this.settings = this.loadSettings();
    }

    private loadSettings(): ChatGPTSettings {
        const config = vscode.workspace.getConfiguration('web-auth-chatgpt-copilot');
        return {
            useWebAuth: config.get('useWebAuth', true),
            sessionToken: config.get('sessionToken', ''),
            accessToken: config.get('accessToken', ''),
            model: config.get('model', 'gpt-4'),
            maxTokens: config.get('maxTokens', 2000),
            temperature: config.get('temperature', 0.7)
        };
    }

    private async saveSettings(): Promise<void> {
        const config = vscode.workspace.getConfiguration('web-auth-chatgpt-copilot');
        await config.update('sessionToken', this.settings.sessionToken, vscode.ConfigurationTarget.Global);
        await config.update('accessToken', this.settings.accessToken, vscode.ConfigurationTarget.Global);
    }

    public async authenticateWithChatGPT(): Promise<boolean> {
        try {
            await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: "Opening ChatGPT for authentication...",
                cancellable: true
            }, async (progress) => {
                progress.report({ increment: 10, message: "Launching browser..." });
                
                this.browser = await puppeteer.launch({
                    headless: false, // Show browser for user interaction
                    args: ['--no-sandbox', '--disable-setuid-sandbox'],
                    defaultViewport: null
                });

                this.page = await this.browser.newPage();
                
                progress.report({ increment: 20, message: "Navigating to ChatGPT..." });
                await this.page.goto('https://chat.openai.com/auth/login', { waitUntil: 'networkidle2' });

                progress.report({ increment: 30, message: "Please log in to ChatGPT in the browser window..." });
                
                // Wait for user to log in manually
                await this.waitForLogin();
                
                progress.report({ increment: 50, message: "Extracting authentication tokens..." });
                await this.extractTokens();
                
                progress.report({ increment: 80, message: "Saving authentication..." });
                await this.saveSettings();
                
                progress.report({ increment: 100, message: "Authentication complete!" });
            });

            await vscode.window.showInformationMessage('Successfully authenticated with ChatGPT!');
            return true;

        } catch (error: any) {
            await vscode.window.showErrorMessage(`Authentication failed: ${error.message}`);
            return false;
        } finally {
            if (this.browser) {
                await this.browser.close();
                this.browser = null;
                this.page = null;
            }
        }
    }

    private async waitForLogin(): Promise<void> {
        if (!this.page) throw new Error('Browser page not available');

        // Wait for the main chat interface to load (indicating successful login)
        try {
            await this.page.waitForSelector('textarea[placeholder*="Message"]', { timeout: 120000 }); // 2 minutes timeout
        } catch (error) {
            throw new Error('Login timeout. Please try again and make sure you complete the login process.');
        }
    }

    private async extractTokens(): Promise<void> {
        if (!this.page) throw new Error('Browser page not available');

        try {
            // Extract session token from cookies
            const cookies = await this.page.cookies();
            const sessionCookie = cookies.find(cookie => cookie.name === '__Secure-next-auth.session-token' || cookie.name === 'next-auth.session-token');
            
            if (sessionCookie) {
                this.settings.sessionToken = sessionCookie.value;
            }

            // Try to extract access token from localStorage or network requests
            const accessToken = await this.page.evaluate(() => {
                // Try different possible locations for the access token
                return localStorage.getItem('accessToken') || 
                       localStorage.getItem('openai_access_token') ||
                       localStorage.getItem('auth_token') ||
                       sessionStorage.getItem('accessToken');
            });

            if (accessToken) {
                this.settings.accessToken = accessToken;
            }

            // If we still don't have tokens, try to intercept network requests
            if (!this.settings.sessionToken && !this.settings.accessToken) {
                await this.interceptNetworkRequests();
            }

        } catch (error) {
            console.warn('Token extraction warning:', error);
            // Continue anyway, we might still be able to use the session
        }
    }

    private async interceptNetworkRequests(): Promise<void> {
        if (!this.page) return;

        // Set up request interception
        await this.page.setRequestInterception(true);
        
        this.page.on('request', (request) => {
            const headers = request.headers();
            
            // Look for authorization headers
            if (headers.authorization) {
                const token = headers.authorization.replace('Bearer ', '');
                if (token && token !== 'undefined') {
                    this.settings.accessToken = token;
                }
            }
            
            request.continue();
        });

        // Make a test request to trigger token usage
        try {
            await this.page.evaluate(() => {
                fetch('/api/conversation', { method: 'GET' }).catch(() => {});
            });
            await this.page.waitForTimeout(2000); // Wait for requests to complete
        } catch (error) {
            // Ignore errors, we're just trying to capture tokens
        }
    }

    private async makeWebAPIRequest(messages: ChatGPTMessage[]): Promise<string> {
        if (!this.settings.sessionToken && !this.settings.accessToken) {
            throw new Error('Not authenticated. Please authenticate with ChatGPT first.');
        }

        try {
            const response = await axios.post('https://chat.openai.com/backend-api/conversation', {
                action: 'next',
                messages: messages.map(msg => ({
                    id: this.generateId(),
                    role: msg.role,
                    content: {
                        content_type: 'text',
                        parts: [msg.content]
                    }
                })),
                model: this.settings.model,
                parent_message_id: this.generateId(),
                conversation_id: null
            }, {
                headers: {
                    'Authorization': this.settings.accessToken ? `Bearer ${this.settings.accessToken}` : undefined,
                    'Cookie': this.settings.sessionToken ? `__Secure-next-auth.session-token=${this.settings.sessionToken}` : undefined,
                    'Content-Type': 'application/json',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
                },
                timeout: 30000
            });

            if (response.data && response.data.message) {
                return response.data.message.content.parts[0];
            } else {
                throw new Error('Unexpected response format from ChatGPT');
            }

        } catch (error: any) {
            console.error('ChatGPT Web API Error:', error);
            
            if (error.response) {
                const status = error.response.status;
                const errorData = error.response.data;
                
                switch (status) {
                    case 401:
                        throw new Error('Authentication expired. Please re-authenticate with ChatGPT.');
                    case 429:
                        throw new Error('Rate limit exceeded. Please try again later.');
                    case 403:
                        throw new Error('Access forbidden. Please check your ChatGPT account status.');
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

    private generateId(): string {
        return Math.random().toString(36).substring(2) + Date.now().toString(36);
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
            if (!this.settings.sessionToken && !this.settings.accessToken) {
                const auth = await this.authenticateWithChatGPT();
                if (!auth) return;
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
            await vscode.window.showErrorMessage(`Error: ${error.message}`);
        }
    }

    public async explainCode(): Promise<void> {
        try {
            if (!this.settings.sessionToken && !this.settings.accessToken) {
                const auth = await this.authenticateWithChatGPT();
                if (!auth) return;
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
            await vscode.window.showErrorMessage(`Error: ${error.message}`);
        }
    }

    public async optimizeCode(): Promise<void> {
        try {
            if (!this.settings.sessionToken && !this.settings.accessToken) {
                const auth = await this.authenticateWithChatGPT();
                if (!auth) return;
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
            await vscode.window.showErrorMessage(`Error: ${error.message}`);
        }
    }

    public async generateCode(): Promise<void> {
        try {
            if (!this.settings.sessionToken && !this.settings.accessToken) {
                const auth = await this.authenticateWithChatGPT();
                if (!auth) return;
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
            await vscode.window.showErrorMessage(`Error: ${error.message}`);
        }
    }

    public async logout(): Promise<void> {
        this.settings.sessionToken = '';
        this.settings.accessToken = '';
        await this.saveSettings();
        await vscode.window.showInformationMessage('Logged out from ChatGPT');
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
                const response = await this.makeWebAPIRequest(messages);
                
                // Create a new document to show the response
                const doc = await vscode.workspace.openTextDocument({
                    content: `ChatGPT Response:\n\n${response}\n\n---\nPrompt: ${prompt}`,
                    language: 'markdown'
                });
                
                await vscode.window.showTextDocument(doc);
            } catch (error: any) {
                if (error.message.includes('Authentication expired') || error.message.includes('401')) {
                    // Try to re-authenticate
                    const auth = await this.authenticateWithChatGPT();
                    if (auth) {
                        // Retry the request
                        const response = await this.makeWebAPIRequest(messages);
                        const doc = await vscode.workspace.openTextDocument({
                            content: `ChatGPT Response:\n\n${response}\n\n---\nPrompt: ${prompt}`,
                            language: 'markdown'
                        });
                        await vscode.window.showTextDocument(doc);
                    }
                } else {
                    throw error;
                }
            }
        });
    }
}

export function activate(context: vscode.ExtensionContext) {
    console.log('Web Auth ChatGPT Copilot extension is now active!');

    const copilot = new WebAuthChatGPTCopilot();

    // Register commands
    const commands = [
        vscode.commands.registerCommand('web-auth-chatgpt-copilot.askChatGPT', () => copilot.askChatGPT()),
        vscode.commands.registerCommand('web-auth-chatgpt-copilot.explainCode', () => copilot.explainCode()),
        vscode.commands.registerCommand('web-auth-chatgpt-copilot.optimizeCode', () => copilot.optimizeCode()),
        vscode.commands.registerCommand('web-auth-chatgpt-copilot.generateCode', () => copilot.generateCode()),
        vscode.commands.registerCommand('web-auth-chatgpt-copilot.authenticate', () => copilot.authenticateWithChatGPT()),
        vscode.commands.registerCommand('web-auth-chatgpt-copilot.logout', () => copilot.logout())
    ];

    context.subscriptions.push(...commands);

    // Show welcome message
    vscode.window.showInformationMessage(
        'Web Auth ChatGPT Copilot loaded! Press Ctrl+Shift+G to start.',
        'Authenticate with ChatGPT'
    ).then(selection => {
        if (selection === 'Authenticate with ChatGPT') {
            copilot.authenticateWithChatGPT();
        }
    });
}

export function deactivate() {
    console.log('Web Auth ChatGPT Copilot extension is now deactivated');
}
