/**
 * Chat Interface
 * Handles AI chat UI and interactions
 */

class ChatInterface {
    constructor(ide) {
        this.ide = ide;
        this.messages = [];
        this.currentConversation = null;
        
        this.initialize();
    }

    initialize() {
        console.log('Initializing Chat Interface...');
        this.setupEventListeners();
    }

    setupEventListeners() {
        const sendButton = document.getElementById('ai-send');
        const inputField = document.getElementById('ai-input');
        
        if (sendButton) {
            sendButton.addEventListener('click', () => this.sendMessage());
        }
        
        if (inputField) {
            inputField.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && e.ctrlKey) {
                    this.sendMessage();
                }
            });
        }
    }

    async sendMessage() {
        const input = document.getElementById('ai-input');
        const message = input?.value.trim();
        
        if (!message) return;
        
        input.value = '';
        this.addMessage('user', message);
        
        if (this.ide.amazonQ) {
            await this.ide.amazonQ.sendMessage(message);
        }
    }

    addMessage(sender, content) {
        const messagesContainer = document.getElementById('ai-messages');
        if (!messagesContainer) return;
        
        const messageDiv = document.createElement('div');
        messageDiv.className = `ai-message ${sender}`;
        messageDiv.innerHTML = `
            <div class="message-header">
                <span class="sender">${this.getSenderName(sender)}</span>
                <span class="timestamp">${new Date().toLocaleTimeString()}</span>
            </div>
            <div class="message-content">${this.formatMessage(content)}</div>
        `;
        
        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
        
        this.messages.push({ sender, content, timestamp: new Date() });
    }

    getSenderName(sender) {
        const names = {
            'user': 'You',
            'assistant': 'Amazon Q',
            'system': 'System',
            'error': 'Error'
        };
        return names[sender] || sender;
    }

    formatMessage(content) {
        return content
            .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/\n/g, '<br>');
    }

    startNewChat() {
        this.messages = [];
        const messagesContainer = document.getElementById('ai-messages');
        if (messagesContainer) {
            messagesContainer.innerHTML = '';
        }
        this.currentConversation = Date.now();
    }

    clearChat() {
        if (confirm('Clear chat history?')) {
            this.startNewChat();
        }
    }

    exportChat() {
        const blob = new Blob([JSON.stringify(this.messages, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `chat-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }
}
