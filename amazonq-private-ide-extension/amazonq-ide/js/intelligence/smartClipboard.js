/**
 * Smart Clipboard History - Hidden Power Feature
 * Intelligent clipboard management with code categorization and pattern recognition
 */

class SmartClipboard {
    constructor(ide) {
        this.ide = ide;
        this.clipboardHistory = [];
        this.maxHistorySize = 50;
        this.categories = {
            code: [],
            aws: [],
            config: [],
            test: [],
            documentation: [],
            other: []
        };
        this.patterns = {
            code: [
                /^[\s]*function\s+\w+/,
                /^[\s]*class\s+\w+/,
                /^[\s]*const\s+\w+\s*=/,
                /^[\s]*let\s+\w+\s*=/,
                /^[\s]*import\s+.*from/,
                /^[\s]*export\s+/,
                /^[\s]*if\s*\(/,
                /^[\s]*for\s*\(/,
                /^[\s]*while\s*\(/,
                /^[\s]*async\s+function/,
                /^[\s]*await\s+/,
                /^[\s]*return\s+/,
                /^[\s]*console\.log/,
                /^[\s]*try\s*{/,
                /^[\s]*catch\s*\(/
            ],
            aws: [
                /aws-sdk/,
                /@aws-sdk/,
                /boto3/,
                /CloudFormation/,
                /Lambda/,
                /S3/,
                /DynamoDB/,
                /API Gateway/,
                /IAM/,
                /VPC/,
                /EC2/,
                /CloudWatch/,
                /EventBridge/,
                /Step Functions/,
                /SQS/,
                /SNS/,
                /RDS/,
                /ElastiCache/
            ],
            config: [
                /package\.json/,
                /\.env/,
                /\.config\./,
                /webpack\.config/,
                /tsconfig\.json/,
                /\.gitignore/,
                /Dockerfile/,
                /docker-compose/,
                /yaml|yml/,
                /json/,
                /xml/
            ],
            test: [
                /describe\s*\(/,
                /it\s*\(/,
                /test\s*\(/,
                /expect\s*\(/,
                /assert\s*\(/,
                /\.spec\./,
                /\.test\./,
                /jest/,
                /mocha/,
                /chai/,
                /cypress/
            ],
            documentation: [
                /\/\*\*/,
                /\/\/\s*@/,
                /README/,
                /\.md$/,
                /docs/,
                /api-doc/,
                /swagger/
            ]
        };
        
        this.initialize();
    }

    initialize() {
        console.log('Smart Clipboard initialized - Hidden power feature activated');
        this.setupClipboardMonitoring();
        this.loadClipboardHistory();
        this.createClipboardUI();
    }

    setupClipboardMonitoring() {
        // Monitor clipboard changes
        document.addEventListener('copy', (e) => {
            setTimeout(() => {
                this.handleClipboardChange();
            }, 100);
        });

        // Monitor paste events
        document.addEventListener('paste', (e) => {
            setTimeout(() => {
                this.handlePasteEvent(e);
            }, 100);
        });

        // Monitor cut events
        document.addEventListener('cut', (e) => {
            setTimeout(() => {
                this.handleClipboardChange();
            }, 100);
        });
    }

    async handleClipboardChange() {
        try {
            const clipboardText = await navigator.clipboard.readText();
            if (clipboardText && clipboardText.trim().length > 0) {
                this.addToHistory(clipboardText);
            }
        } catch (error) {
            // Fallback for browsers that don't support clipboard API
            console.log('Clipboard API not available, using fallback');
        }
    }

    handlePasteEvent(event) {
        // Track paste events for analytics
        const pastedData = event.clipboardData?.getData('text/plain');
        if (pastedData) {
            this.analyzePastePattern(pastedData);
        }
    }

    addToHistory(text) {
        // Avoid duplicates
        if (this.clipboardHistory.length > 0 && 
            this.clipboardHistory[0].text === text) {
            return;
        }

        const item = {
            id: this.generateId(),
            text: text,
            category: this.categorizeText(text),
            timestamp: new Date().toISOString(),
            language: this.detectLanguage(text),
            length: text.length,
            lines: text.split('\n').length,
            usage: 0,
            tags: this.generateTags(text)
        };

        // Add to beginning of history
        this.clipboardHistory.unshift(item);
        
        // Add to category
        this.categories[item.category].push(item);

        // Limit history size
        if (this.clipboardHistory.length > this.maxHistorySize) {
            const removed = this.clipboardHistory.pop();
            this.removeFromCategory(removed);
        }

        // Save to localStorage
        this.saveClipboardHistory();
        
        // Update UI
        this.updateClipboardUI();
    }

    categorizeText(text) {
        const lowerText = text.toLowerCase();
        
        // Check each category pattern
        for (const [category, patterns] of Object.entries(this.patterns)) {
            for (const pattern of patterns) {
                if (pattern.test(text) || lowerText.includes(pattern.source.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))) {
                    return category;
                }
            }
        }

        // Special AWS service detection
        if (this.detectAWSServices(text)) {
            return 'aws';
        }

        // Special configuration file detection
        if (this.detectConfigFiles(text)) {
            return 'config';
        }

        return 'other';
    }

    detectAWSServices(text) {
        const awsServices = [
            'lambda', 's3', 'dynamodb', 'ec2', 'rds', 'iam', 'vpc',
            'cloudformation', 'apigateway', 'cloudwatch', 'eventbridge',
            'stepfunctions', 'sqs', 'sns', 'elasticache', 'elb',
            'route53', 'cloudfront', 'cognito', 'secretsmanager'
        ];
        
        const lowerText = text.toLowerCase();
        return awsServices.some(service => lowerText.includes(service));
    }

    detectConfigFiles(text) {
        const configPatterns = [
            'package.json', 'tsconfig.json', 'webpack.config',
            'dockerfile', 'docker-compose', '.env', '.gitignore',
            'yaml', 'yml', 'json', 'xml', 'toml', 'ini'
        ];
        
        const lowerText = text.toLowerCase();
        return configPatterns.some(pattern => lowerText.includes(pattern));
    }

    detectLanguage(text) {
        const patterns = {
            javascript: [/\bfunction\s+\w+/, /\bconst\s+\w+\s*=/, /\bimport\s+.*from/, /\bconsole\.log/],
            python: [/\bdef\s+\w+/, /\bimport\s+\w+/, /\bclass\s+\w+/, /\bprint\s*\(/],
            java: [/\bpublic\s+class/, /\bprivate\s+\w+/, /\bpublic\s+static/, /\bimport\s+java/],
            html: [/<html/, /<div/, /<span/, /<script/, /<style/],
            css: [/\.[\w-]+\s*{/, /#[a-fA-F0-9]/, /@media/, /@import/],
            sql: [/\bSELECT\b/, /\bFROM\b/, /\bWHERE\b/, /\bINSERT\b/, /\bUPDATE\b/],
            json: [/^\s*[{[]/, /"[^"]*"\s*:/, /true|false|null/],
            yaml: [/^\s*[\w-]+:/, /^\s*-\s/, /^\s*#/],
            markdown: [/^#\s+/, /^\*\*/, /^\*/, /^```/]
        };

        for (const [language, languagePatterns] of Object.entries(patterns)) {
            if (languagePatterns.some(pattern => pattern.test(text))) {
                return language;
            }
        }

        return 'text';
    }

    generateTags(text) {
        const tags = [];
        
        // Extract function names
        const functionMatches = text.match(/function\s+(\w+)|const\s+(\w+)\s*=|def\s+(\w+)/g);
        if (functionMatches) {
            functionMatches.forEach(match => {
                const name = match.match(/(\w+)/)[1];
                if (name && name.length > 2) {
                    tags.push(name);
                }
            });
        }

        // Extract variable names
        const varMatches = text.match(/(?:let|const|var)\s+(\w+)/g);
        if (varMatches) {
            varMatches.forEach(match => {
                const name = match.split(/\s+/)[1];
                if (name && name.length > 2) {
                    tags.push(name);
                }
            });
        }

        // Extract AWS services
        const awsMatches = text.match(/(?:aws|AWS|@aws-sdk|boto3).*?(\w+)/g);
        if (awsMatches) {
            tags.push('aws');
        }

        // Extract common patterns
        if (text.includes('async')) tags.push('async');
        if (text.includes('await')) tags.push('await');
        if (text.includes('Promise')) tags.push('promise');
        if (text.includes('error')) tags.push('error-handling');
        if (text.includes('test')) tags.push('testing');
        if (text.includes('config')) tags.push('configuration');

        return [...new Set(tags)].slice(0, 5); // Remove duplicates and limit
    }

    generateId() {
        return 'clip_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    removeFromCategory(item) {
        const category = this.categories[item.category];
        const index = category.findIndex(catItem => catItem.id === item.id);
        if (index > -1) {
            category.splice(index, 1);
        }
    }

    createClipboardUI() {
        // Create hidden clipboard panel
        const panel = document.createElement('div');
        panel.id = 'smart-clipboard-panel';
        panel.className = 'smart-clipboard-panel hidden';
        
        panel.innerHTML = `
            <div class="clipboard-header">
                <h3>Smart Clipboard</h3>
                <button class="close-clipboard"><i class="fas fa-times"></i></button>
            </div>
            <div class="clipboard-tabs">
                <button class="clipboard-tab active" data-category="all">All</button>
                <button class="clipboard-tab" data-category="code">Code</button>
                <button class="clipboard-tab" data-category="aws">AWS</button>
                <button class="clipboard-tab" data-category="config">Config</button>
                <button class="clipboard-tab" data-category="test">Test</button>
                <button class="clipboard-tab" data-category="documentation">Docs</button>
            </div>
            <div class="clipboard-content">
                <div class="clipboard-search">
                    <input type="text" placeholder="Search clipboard history..." id="clipboard-search">
                </div>
                <div class="clipboard-items" id="clipboard-items">
                    <!-- Items will be populated dynamically -->
                </div>
            </div>
            <div class="clipboard-stats">
                <span id="clipboard-count">0 items</span>
                <button id="clear-clipboard">Clear All</button>
            </div>
        `;
        
        document.body.appendChild(panel);
        this.setupClipboardEventListeners();
    }

    setupClipboardEventListeners() {
        const panel = document.getElementById('smart-clipboard-panel');
        
        // Close button
        panel.querySelector('.close-clipboard').addEventListener('click', () => {
            this.hideClipboard();
        });

        // Tab switching
        panel.querySelectorAll('.clipboard-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.switchClipboardTab(e.target.dataset.category);
            });
        });

        // Search functionality
        const searchInput = panel.querySelector('#clipboard-search');
        searchInput.addEventListener('input', (e) => {
            this.searchClipboard(e.target.value);
        });

        // Clear button
        panel.querySelector('#clear-clipboard').addEventListener('click', () => {
            this.clearClipboard();
        });

        // Keyboard shortcut
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.shiftKey && e.key === 'V') {
                e.preventDefault();
                this.toggleClipboard();
            }
        });
    }

    switchClipboardTab(category) {
        const panel = document.getElementById('smart-clipboard-panel');
        
        // Update active tab
        panel.querySelectorAll('.clipboard-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.category === category);
        });

        // Update content
        this.renderClipboardItems(category);
    }

    renderClipboardItems(category = 'all') {
        const container = document.getElementById('clipboard-items');
        container.innerHTML = '';

        let items = this.clipboardHistory;
        if (category !== 'all') {
            items = this.categories[category] || [];
        }

        items.forEach(item => {
            const itemElement = this.createClipboardItem(item);
            container.appendChild(itemElement);
        });

        // Update count
        document.getElementById('clipboard-count').textContent = `${items.length} items`;
    }

    createClipboardItem(item) {
        const element = document.createElement('div');
        element.className = 'clipboard-item';
        element.innerHTML = `
            <div class="clipboard-item-header">
                <span class="clipboard-category ${item.category}">${item.category}</span>
                <span class="clipboard-language">${item.language}</span>
                <span class="clipboard-time">${this.formatTime(item.timestamp)}</span>
            </div>
            <div class="clipboard-item-content">
                <pre>${this.escapeHtml(this.truncateText(item.text, 200))}</pre>
            </div>
            <div class="clipboard-item-tags">
                ${item.tags.map(tag => `<span class="clipboard-tag">${tag}</span>`).join('')}
            </div>
            <div class="clipboard-item-actions">
                <button class="paste-item" data-id="${item.id}">Paste</button>
                <button class="copy-item" data-id="${item.id}">Copy</button>
                <button class="delete-item" data-id="${item.id}">Delete</button>
            </div>
        `;

        // Add event listeners
        element.querySelector('.paste-item').addEventListener('click', () => {
            this.pasteItem(item);
        });

        element.querySelector('.copy-item').addEventListener('click', () => {
            this.copyItem(item);
        });

        element.querySelector('.delete-item').addEventListener('click', () => {
            this.deleteItem(item.id);
        });

        return element;
    }

    pasteItem(item) {
        // Update usage count
        item.usage++;
        
        // Copy to clipboard
        navigator.clipboard.writeText(item.text).then(() => {
            // Trigger paste in active editor
            if (this.ide.editor) {
                const cursor = this.ide.editor.getCursor();
                this.ide.editor.replaceRange(item.text, cursor);
            }
            
            this.showNotification(`Pasted: ${item.category} item`);
            this.saveClipboardHistory();
        });
    }

    copyItem(item) {
        navigator.clipboard.writeText(item.text).then(() => {
            this.showNotification('Copied to clipboard');
        });
    }

    deleteItem(itemId) {
        const index = this.clipboardHistory.findIndex(item => item.id === itemId);
        if (index > -1) {
            const item = this.clipboardHistory[index];
            this.removeFromCategory(item);
            this.clipboardHistory.splice(index, 1);
            this.saveClipboardHistory();
            this.updateClipboardUI();
        }
    }

    searchClipboard(query) {
        const container = document.getElementById('clipboard-items');
        const items = container.querySelectorAll('.clipboard-item');
        
        items.forEach(item => {
            const text = item.textContent.toLowerCase();
            const matches = text.includes(query.toLowerCase());
            item.style.display = matches ? 'block' : 'none';
        });
    }

    clearClipboard() {
        if (confirm('Clear all clipboard history?')) {
            this.clipboardHistory = [];
            this.categories = {
                code: [], aws: [], config: [], test: [], documentation: [], other: []
            };
            this.saveClipboardHistory();
            this.updateClipboardUI();
        }
    }

    toggleClipboard() {
        const panel = document.getElementById('smart-clipboard-panel');
        panel.classList.toggle('hidden');
        
        if (!panel.classList.contains('hidden')) {
            this.updateClipboardUI();
            panel.querySelector('#clipboard-search').focus();
        }
    }

    hideClipboard() {
        document.getElementById('smart-clipboard-panel').classList.add('hidden');
    }

    updateClipboardUI() {
        this.renderClipboardItems();
    }

    formatTime(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;
        
        if (diff < 60000) return 'Just now';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
        return date.toLocaleDateString();
    }

    truncateText(text, maxLength) {
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showNotification(message) {
        // Use existing IDE notification system
        if (this.ide.showSuccess) {
            this.ide.showSuccess(message);
        } else {
            console.log('Smart Clipboard:', message);
        }
    }

    analyzePastePattern(text) {
        // Analyze paste patterns for learning
        const patterns = {
            frequentPaste: this.detectFrequentPaste(text),
            codeReuse: this.detectCodeReuse(text),
            awsPatterns: this.detectAWSPatterns(text)
        };
        
        // Store analytics for future improvements
        this.storeAnalytics(patterns);
    }

    detectFrequentPaste(text) {
        // Check if this text is frequently pasted
        const similarItems = this.clipboardHistory.filter(item => 
            this.calculateSimilarity(item.text, text) > 0.8
        );
        return similarItems.length > 3;
    }

    detectCodeReuse(text) {
        // Detect if this looks like reusable code
        return text.includes('function') || text.includes('class') || 
               text.includes('const') || text.includes('export');
    }

    detectAWSPatterns(text) {
        // Detect AWS-specific patterns
        return this.detectAWSServices(text) || text.includes('aws-sdk') || 
               text.includes('CloudFormation') || text.includes('Lambda');
    }

    calculateSimilarity(text1, text2) {
        // Simple similarity calculation
        const longer = text1.length > text2.length ? text1 : text2;
        const shorter = text1.length > text2.length ? text2 : text1;
        
        if (longer.length === 0) return 1.0;
        
        const distance = this.levenshteinDistance(longer, shorter);
        return (longer.length - distance) / longer.length;
    }

    levenshteinDistance(str1, str2) {
        const matrix = [];
        for (let i = 0; i <= str2.length; i++) {
            matrix[i] = [i];
        }
        for (let j = 0; j <= str1.length; j++) {
            matrix[0][j] = j;
        }
        for (let i = 1; i <= str2.length; i++) {
            for (let j = 1; j <= str1.length; j++) {
                if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(
                        matrix[i - 1][j - 1] + 1,
                        matrix[i][j - 1] + 1,
                        matrix[i - 1][j] + 1
                    );
                }
            }
        }
        return matrix[str2.length][str1.length];
    }

    storeAnalytics(analytics) {
        // Store analytics for future improvements
        const stored = JSON.parse(localStorage.getItem('smart-clipboard-analytics') || '[]');
        stored.push({
            ...analytics,
            timestamp: new Date().toISOString()
        });
        
        // Keep only last 100 analytics entries
        if (stored.length > 100) {
            stored.splice(0, stored.length - 100);
        }
        
        localStorage.setItem('smart-clipboard-analytics', JSON.stringify(stored));
    }

    loadClipboardHistory() {
        try {
            const stored = localStorage.getItem('smart-clipboard-history');
            if (stored) {
                this.clipboardHistory = JSON.parse(stored);
                this.rebuildCategories();
            }
        } catch (error) {
            console.error('Failed to load clipboard history:', error);
        }
    }

    saveClipboardHistory() {
        try {
            localStorage.setItem('smart-clipboard-history', JSON.stringify(this.clipboardHistory));
        } catch (error) {
            console.error('Failed to save clipboard history:', error);
        }
    }

    rebuildCategories() {
        // Rebuild categories from history
        this.categories = {
            code: [], aws: [], config: [], test: [], documentation: [], other: []
        };
        
        this.clipboardHistory.forEach(item => {
            this.categories[item.category].push(item);
        });
    }

    // Public API
    getClipboardStats() {
        return {
            totalItems: this.clipboardHistory.length,
            categories: Object.keys(this.categories).reduce((acc, key) => {
                acc[key] = this.categories[key].length;
                return acc;
            }, {}),
            mostUsedCategory: this.getMostUsedCategory(),
            averageItemLength: this.getAverageItemLength()
        };
    }

    getMostUsedCategory() {
        let maxCount = 0;
        let maxCategory = 'other';
        
        Object.entries(this.categories).forEach(([category, items]) => {
            if (items.length > maxCount) {
                maxCount = items.length;
                maxCategory = category;
            }
        });
        
        return maxCategory;
    }

    getAverageItemLength() {
        if (this.clipboardHistory.length === 0) return 0;
        
        const totalLength = this.clipboardHistory.reduce((sum, item) => sum + item.length, 0);
        return Math.round(totalLength / this.clipboardHistory.length);
    }

    showClipboardHistory() {
        this.createClipboardPanel();
    }

    createClipboardPanel() {
        // Create smart clipboard panel
        const panel = document.createElement('div');
        panel.id = 'smart-clipboard-panel';
        panel.className = 'smart-clipboard-panel hidden';
        
        panel.innerHTML = `
            <div class="clipboard-header">
                <h3>Smart Clipboard History</h3>
                <button class="close-clipboard"><i class="fas fa-times"></i></button>
            </div>
            <div class="clipboard-content" id="clipboard-content">
                <!-- Clipboard items will be populated here -->
            </div>
            <div class="clipboard-actions">
                <button class="clipboard-btn" id="clear-clipboard">Clear All</button>
                <button class="clipboard-btn primary" id="export-clipboard">Export</button>
            </div>
        `;
        
        document.body.appendChild(panel);
        this.setupClipboardEventListeners();
        this.loadClipboardHistory();
        this.showClipboardPanel();
    }

    setupClipboardEventListeners() {
        const panel = document.getElementById('smart-clipboard-panel');
        
        // Close button
        panel.querySelector('.close-clipboard').addEventListener('click', () => {
            this.hideClipboardPanel();
        });

        // Clear all button
        panel.querySelector('#clear-clipboard').addEventListener('click', () => {
            this.clearHistory();
            this.loadClipboardHistory();
        });

        // Export button
        panel.querySelector('#export-clipboard').addEventListener('click', () => {
            this.exportClipboardHistory();
        });
    }

    loadClipboardHistory() {
        const container = document.getElementById('clipboard-content');
        if (!container) return;
        
        container.innerHTML = '';
        
        if (this.clipboardHistory.length === 0) {
            container.innerHTML = '<div style="text-align: center; color: #888; padding: 40px;">No clipboard history available</div>';
            return;
        }
        
        this.clipboardHistory.forEach((item, index) => {
            const itemElement = this.createClipboardItem(item, index);
            container.appendChild(itemElement);
        });
    }

    createClipboardItem(item, index) {
        const element = document.createElement('div');
        element.className = 'clipboard-item';
        
        const timestamp = new Date(item.timestamp).toLocaleString();
        const preview = item.content.length > 100 ? item.content.substring(0, 100) + '...' : item.content;
        
        element.innerHTML = `
            <div class="clipboard-item-header">
                <span class="clipboard-type ${item.category}">${item.category}</span>
                <span class="clipboard-timestamp">${timestamp}</span>
            </div>
            <div class="clipboard-content-preview">${this.escapeHtml(preview)}</div>
        `;
        
        element.addEventListener('click', () => {
            this.pasteFromHistory(index);
        });
        
        return element;
    }

    pasteFromHistory(index) {
        const item = this.clipboardHistory[index];
        if (item && this.ide.editor) {
            this.ide.editor.replaceSelection(item.content);
            this.ide.showSuccess(`Pasted from clipboard history (${item.category})`);
            this.hideClipboardPanel();
        }
    }

    showClipboardPanel() {
        const panel = document.getElementById('smart-clipboard-panel');
        panel.classList.remove('hidden');
    }

    hideClipboardPanel() {
        const panel = document.getElementById('smart-clipboard-panel');
        panel.classList.add('hidden');
    }

    exportClipboardHistory() {
        const exportData = {
            timestamp: new Date().toISOString(),
            history: this.clipboardHistory
        };
        
        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `clipboard-history-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.ide.showSuccess('Clipboard history exported successfully');
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Export for use in main application
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SmartClipboard;
}
