import * as vscode from 'vscode';
import axios from 'axios';

interface AIService {
    name: string;
    available: boolean;
    lastCheck: number;
}

interface AIResponse {
    service: string;
    message: string;
    response: string;
    timestamp: string;
}

class MultiAIExtension {
    private outputChannel: vscode.OutputChannel;
    private statusBarItem: vscode.StatusBarItem;
    private services: Map<string, AIService> = new Map();
    private chatPanel: vscode.WebviewPanel | undefined;

    constructor() {
        this.outputChannel = vscode.window.createOutputChannel('Multi-AI Assistant');
        this.statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
        this.statusBarItem.command = 'cursor-multi-ai.askQuestion';
        this.statusBarItem.text = '$(robot) Multi-AI';
        this.statusBarItem.tooltip = 'Click to ask AI a question';
        this.statusBarItem.show();
    }

    private getConfig() {
        return vscode.workspace.getConfiguration('multiAI');
    }

    private async checkServerHealth(): Promise<boolean> {
        try {
            const serverUrl = this.getConfig().get('serverUrl', 'http://localhost:3003');
            const response = await axios.get(`${serverUrl}/health`, { 
                timeout: this.getConfig().get('timeout', 30000) / 6 // Use 1/6 of timeout for health check
            });
            return response.status === 200;
        } catch (error) {
            return false;
        }
    }

    private async sendToServer(service: string, message: string): Promise<string> {
        const serverUrl = this.getConfig().get('serverUrl', 'http://localhost:3003');
        const timeout = this.getConfig().get('timeout', 30000);
        
        try {
            const response = await axios.post(`${serverUrl}/chat/${service}`, {
                message: message
            }, { timeout });
            
            return response.data.response;
        } catch (error: any) {
            throw new Error(`Server error: ${error.response?.data?.error || error.message}`);
        }
    }

    private async fallbackAI(message: string, context?: string): Promise<string> {
        // Enhanced built-in responses for when server is down
        const responses = {
            'explain': `I would explain this code, but the AI server is currently unavailable.

**To fix this:**
1. Ensure your Multi-AI Aggregator server is running at ${this.getConfig().get('serverUrl', 'http://localhost:3003')}
2. Check that the server is accessible and not blocked by firewall
3. Verify your API keys are configured correctly

**Selected Code:**
\`\`\`
${context || 'No code selected'}
\`\`\`

**What I would do if connected:**
- Analyze the code structure and logic
- Explain the purpose of each function/block
- Highlight key concepts and patterns
- Provide examples and best practices`,

            'optimize': `I would optimize this code, but the AI server is currently unavailable.

**To fix this:**
1. Start your Multi-AI Aggregator server
2. Check server connectivity at ${this.getConfig().get('serverUrl', 'http://localhost:3003')}

**Selected Code:**
\`\`\`
${context || 'No code selected'}
\`\`\`

**What I would optimize if connected:**
- Performance improvements
- Code readability enhancements
- Best practice implementations
- Security considerations`,

            'debug': `I would help debug this code, but the AI server is currently unavailable.

**To fix this:**
1. Ensure Multi-AI server is running
2. Check server logs for errors

**Selected Code:**
\`\`\`
${context || 'No code selected'}
\`\`\`

**What I would check if connected:**
- Potential runtime errors
- Logic issues
- Edge cases
- Common pitfalls`,

            'comment': `I would add comments to this code, but the AI server is currently unavailable.

**Selected Code:**
\`\`\`
${context || 'No code selected'}
\`\`\`

**What I would add if connected:**
- Function/class descriptions
- Parameter explanations
- Complex logic comments
- Usage examples`,

            'test': `I would generate tests for this code, but the AI server is currently unavailable.

**Selected Code:**
\`\`\`
${context || 'No code selected'}
\`\`\`

**What I would generate if connected:**
- Unit tests for functions
- Integration tests
- Edge case coverage
- Mock implementations`,

            'default': `The Multi-AI server is currently unavailable.

**Question:** ${message}

**To fix this:**
1. Ensure your Multi-AI Aggregator server is running at ${this.getConfig().get('serverUrl', 'http://localhost:3003')}
2. Check server status and logs
3. Verify network connectivity
4. Ensure all API keys are properly configured

**Available AI Services (when connected):**
- Amazon Q - AWS-specific assistance
- Claude - Advanced reasoning and analysis
- ChatGPT - General programming help
- Gemini - Google's AI capabilities
- Kimi - Additional AI perspective

**Extension Features:**
- Right-click selected code for AI assistance
- Use Ctrl+Shift+I to ask questions
- Use Ctrl+Shift+E to explain selected code
- Status bar shows connection status`
        };

        const lowerMessage = message.toLowerCase();
        
        if (lowerMessage.includes('explain')) return responses.explain;
        if (lowerMessage.includes('optimize')) return responses.optimize;
        if (lowerMessage.includes('debug')) return responses.debug;
        if (lowerMessage.includes('comment')) return responses.comment;
        if (lowerMessage.includes('test')) return responses.test;
        
        return responses.default;
    }

    async askQuestion() {
        const message = await vscode.window.showInputBox({
            prompt: 'What would you like to ask the AI?',
            placeHolder: 'e.g., How do I implement authentication in Node.js?'
        });

        if (!message) return;

        const preferredAI = this.getConfig().get('preferredAI', 'amazonq');
        
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: `Asking ${preferredAI}...`,
            cancellable: false
        }, async () => {
            try {
                const serverAvailable = await this.checkServerHealth();
                let response: string;

                if (serverAvailable) {
                    response = await this.sendToServer(preferredAI, message);
                    this.statusBarItem.text = '$(robot) Multi-AI ✓';
                } else {
                    const useFallback = this.getConfig().get('fallbackMode', true);
                    if (useFallback) {
                        response = await this.fallbackAI(message);
                        this.statusBarItem.text = '$(robot) Multi-AI ⚠';
                    } else {
                        throw new Error('Server unavailable and fallback mode disabled');
                    }
                }

                this.showResponse('AI Assistant', message, response);
            } catch (error: any) {
                vscode.window.showErrorMessage(`AI Error: ${error.message}`);
                this.statusBarItem.text = '$(robot) Multi-AI ✗';
            }
        });
    }

    async askSpecificAI(service: string) {
        const message = await vscode.window.showInputBox({
            prompt: `Ask ${service}`,
            placeHolder: `What would you like to ask ${service}?`
        });

        if (!message) return;
        
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: `Asking ${service}...`,
            cancellable: false
        }, async () => {
            try {
                const serverAvailable = await this.checkServerHealth();
                let response: string;

                if (serverAvailable) {
                    response = await this.sendToServer(service, message);
                } else {
                    const useFallback = this.getConfig().get('fallbackMode', true);
                    if (useFallback) {
                        response = await this.fallbackAI(message);
                    } else {
                        throw new Error('Server unavailable and fallback mode disabled');
                    }
                }

                this.showResponse(`${service} Assistant`, message, response);
            } catch (error: any) {
                vscode.window.showErrorMessage(`${service} Error: ${error.message}`);
            }
        });
    }

    async askAllAIs() {
        const message = await vscode.window.showInputBox({
            prompt: 'Ask all AI services',
            placeHolder: 'Compare different perspectives...'
        });

        if (!message) return;

        const services = ['amazonq', 'claude', 'chatgpt', 'gemini', 'kimi'];
        
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'Asking all AIs...',
            cancellable: false
        }, async (progress) => {
            const responses: {[key: string]: string} = {};
            const serverAvailable = await this.checkServerHealth();
            
            for (let i = 0; i < services.length; i++) {
                const service = services[i];
                progress.report({ 
                    increment: (100 / services.length),
                    message: `Asking ${service}...` 
                });
                
                try {
                    if (serverAvailable) {
                        responses[service] = await this.sendToServer(service, message);
                    } else {
                        responses[service] = await this.fallbackAI(message);
                    }
                } catch (error: any) {
                    responses[service] = `Error: ${error.message}`;
                }
            }
            
            this.showAllResponses(message, responses);
        });
    }

    async explainCode() {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showErrorMessage('No active editor found');
            return;
        }

        const selection = editor.selection;
        const selectedText = editor.document.getText(selection);
        
        if (!selectedText) {
            vscode.window.showErrorMessage('Please select some code first');
            return;
        }

        const language = editor.document.languageId;
        const message = `Please explain this ${language} code in detail:\n\n\`\`\`${language}\n${selectedText}\n\`\`\``;

        await this.processCodeRequest('Explaining code', message, selectedText);
    }

    async optimizeCode() {
        const editor = vscode.window.activeTextEditor;
        if (!editor) return;

        const selection = editor.selection;
        const selectedText = editor.document.getText(selection);
        if (!selectedText) return;

        const language = editor.document.languageId;
        const message = `Please optimize this ${language} code for better performance, readability, and best practices:\n\n\`\`\`${language}\n${selectedText}\n\`\`\``;

        await this.processCodeRequest('Optimizing code', message, selectedText);
    }

    async debugCode() {
        const editor = vscode.window.activeTextEditor;
        if (!editor) return;

        const selection = editor.selection;
        const selectedText = editor.document.getText(selection);
        if (!selectedText) return;

        const language = editor.document.languageId;
        const message = `Please help me debug this ${language} code. Look for potential bugs, errors, or issues:\n\n\`\`\`${language}\n${selectedText}\n\`\`\``;

        await this.processCodeRequest('Debugging code', message, selectedText);
    }

    async addComments() {
        const editor = vscode.window.activeTextEditor;
        if (!editor) return;

        const selection = editor.selection;
        const selectedText = editor.document.getText(selection);
        if (!selectedText) return;

        const language = editor.document.languageId;
        const message = `Please add comprehensive comments to this ${language} code:\n\n\`\`\`${language}\n${selectedText}\n\`\`\``;

        await this.processCodeRequest('Adding comments', message, selectedText);
    }

    async generateTests() {
        const editor = vscode.window.activeTextEditor;
        if (!editor) return;

        const selection = editor.selection;
        const selectedText = editor.document.getText(selection);
        if (!selectedText) return;

        const language = editor.document.languageId;
        const message = `Please generate comprehensive unit tests for this ${language} code:\n\n\`\`\`${language}\n${selectedText}\n\`\`\``;

        await this.processCodeRequest('Generating tests', message, selectedText);
    }

    private async processCodeRequest(title: string, message: string, selectedText: string) {
        const preferredAI = this.getConfig().get('preferredAI', 'amazonq');
        
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: `${title} with ${preferredAI}...`,
            cancellable: false
        }, async () => {
            try {
                const serverAvailable = await this.checkServerHealth();
                let response: string;

                if (serverAvailable) {
                    response = await this.sendToServer(preferredAI, message);
                } else {
                    response = await this.fallbackAI(message, selectedText);
                }

                this.showResponse(title, message, response);
            } catch (error: any) {
                vscode.window.showErrorMessage(`${title} failed: ${error.message}`);
            }
        });
    }

    private showResponse(title: string, question: string, response: string) {
        // Create a new document to show the response
        vscode.workspace.openTextDocument({
            content: `# ${title}\n\n## Question:\n${question}\n\n## Response:\n${response}`,
            language: 'markdown'
        }).then(doc => {
            vscode.window.showTextDocument(doc, vscode.ViewColumn.Beside);
        });

        // Also log to output channel
        this.outputChannel.appendLine(`\n=== ${title} ===`);
        this.outputChannel.appendLine(`Q: ${question}`);
        this.outputChannel.appendLine(`A: ${response}`);
        this.outputChannel.appendLine('='.repeat(50));
    }

    private showAllResponses(question: string, responses: {[key: string]: string}) {
        if (!this.chatPanel) {
            this.chatPanel = vscode.window.createWebviewPanel(
                'multiAiChat',
                'Multi-AI Comparison',
                vscode.ViewColumn.Beside,
                {
                    enableScripts: true,
                    retainContextWhenHidden: true
                }
            );

            this.chatPanel.onDidDispose(() => {
                this.chatPanel = undefined;
            });
        }

        const chatData = Object.entries(responses).map(([service, response]) => ({
            ai: service.charAt(0).toUpperCase() + service.slice(1),
            question: question,
            response: response,
            timestamp: new Date().toLocaleTimeString()
        }));

        const html = this.generateChatHTML(chatData);
        this.chatPanel.webview.html = html;
        this.chatPanel.reveal();
    }

    private generateChatHTML(chatData: Array<{ai: string, question: string, response: string, timestamp: string}>) {
        const chatItems = chatData.map(item => `
            <div class="chat-item">
                <div class="ai-header">
                    <h3>${item.ai}</h3>
                    <span class="timestamp">${item.timestamp}</span>
                </div>
                <div class="question">
                    <strong>Q:</strong> ${item.question.replace(/\n/g, '<br>')}
                </div>
                <div class="response">
                    <strong>A:</strong> ${item.response.replace(/\n/g, '<br>').replace(/```/g, '<pre>').replace(/```/g, '</pre>')}
                </div>
            </div>
        `).join('');

        return `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { 
                        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                        padding: 20px;
                        background: var(--vscode-editor-background);
                        color: var(--vscode-editor-foreground);
                        line-height: 1.6;
                    }
                    .chat-item {
                        margin-bottom: 30px;
                        padding: 15px;
                        border: 1px solid var(--vscode-panel-border);
                        border-radius: 8px;
                        background: var(--vscode-panel-background);
                    }
                    .ai-header {
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        margin-bottom: 10px;
                        border-bottom: 1px solid var(--vscode-panel-border);
                        padding-bottom: 5px;
                    }
                    .ai-header h3 {
                        margin: 0;
                        color: var(--vscode-textLink-foreground);
                    }
                    .timestamp {
                        font-size: 0.8em;
                        color: var(--vscode-descriptionForeground);
                    }
                    .question {
                        margin: 10px 0;
                        padding: 10px;
                        background: var(--vscode-input-background);
                        border-radius: 4px;
                    }
                    .response {
                        margin: 10px 0;
                        line-height: 1.6;
                    }
                    pre {
                        background: var(--vscode-textCodeBlock-background);
                        padding: 10px;
                        border-radius: 4px;
                        overflow-x: auto;
                    }
                </style>
            </head>
            <body>
                <h1>Multi-AI Responses</h1>
                ${chatItems}
            </body>
            </html>
        `;
    }

    dispose() {
        this.outputChannel.dispose();
        this.statusBarItem.dispose();
        if (this.chatPanel) {
            this.chatPanel.dispose();
        }
    }
}

export function activate(context: vscode.ExtensionContext) {
    console.log('Cursor Multi-AI Extension activated');

    const extension = new MultiAIExtension();

    // Register commands
    const commands = [
        vscode.commands.registerCommand('cursor-multi-ai.askQuestion', () => extension.askQuestion()),
        vscode.commands.registerCommand('cursor-multi-ai.explainCode', () => extension.explainCode()),
        vscode.commands.registerCommand('cursor-multi-ai.optimizeCode', () => extension.optimizeCode()),
        vscode.commands.registerCommand('cursor-multi-ai.debugCode', () => extension.debugCode()),
        vscode.commands.registerCommand('cursor-multi-ai.addComments', () => extension.addComments()),
        vscode.commands.registerCommand('cursor-multi-ai.generateTests', () => extension.generateTests()),
        vscode.commands.registerCommand('cursor-multi-ai.askAmazonQ', () => extension.askSpecificAI('amazonq')),
        vscode.commands.registerCommand('cursor-multi-ai.askClaude', () => extension.askSpecificAI('claude')),
        vscode.commands.registerCommand('cursor-multi-ai.askChatGPT', () => extension.askSpecificAI('chatgpt')),
        vscode.commands.registerCommand('cursor-multi-ai.askGemini', () => extension.askSpecificAI('gemini')),
        vscode.commands.registerCommand('cursor-multi-ai.askKimi', () => extension.askSpecificAI('kimi')),
        vscode.commands.registerCommand('cursor-multi-ai.askAll', () => extension.askAllAIs())
    ];

    context.subscriptions.push(...commands, extension);

    // Show activation message
    vscode.window.showInformationMessage(
        'Multi-AI Assistant activated! Use Ctrl+Shift+I to ask questions.',
        'Test Connection'
    ).then(async (selection) => {
        if (selection === 'Test Connection') {
            const serverAvailable = await extension['checkServerHealth']();
            if (serverAvailable) {
                vscode.window.showInformationMessage('✓ Multi-AI server is running!');
            } else {
                vscode.window.showWarningMessage('⚠ Multi-AI server not available. Extension will use fallback mode.');
            }
        }
    });
}

export function deactivate() {
    console.log('Cursor Multi-AI Extension deactivated');
}
