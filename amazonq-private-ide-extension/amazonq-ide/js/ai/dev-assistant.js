/**
 * AI Development Assistant for Amazon Q IDE
 * Provides intelligent code assistance, debugging, and AWS development guidance
 */

class DevelopmentAssistant {
    constructor(ide) {
        this.ide = ide;
        this.enhancedAI = null;
        this.codeContext = null;
        this.developmentHistory = [];
        this.learningPatterns = new Map();
        console.log('Development Assistant initialized');
        this.initializeEnhancedAI();
    }

    async initializeEnhancedAI() {
        if (typeof EnhancedAIService !== 'undefined') {
            this.enhancedAI = new EnhancedAIService(this.ide);
            console.log('Enhanced AI Service connected');
        }
    }

    async analyzeCurrentCode() {
        if (!this.ide.editor) {
            return { error: 'No active editor found' };
        }

        const code = this.ide.editor.getValue();
        const language = this.detectLanguage();
        
        this.codeContext = {
            code: code,
            language: language,
            timestamp: new Date().toISOString(),
            filePath: this.getCurrentFilePath()
        };

        if (this.enhancedAI) {
            const analysis = await this.enhancedAI.analyzeCode(code, language);
            this.updateLearningPatterns(analysis);
            return analysis;
        }

        return this.basicCodeAnalysis(code, language);
    }

    detectLanguage() {
        const fileName = this.getCurrentFilePath();
        if (!fileName) return 'javascript';

        const extension = fileName.split('.').pop().toLowerCase();
        const languageMap = {
            'js': 'javascript',
            'ts': 'typescript',
            'py': 'python',
            'java': 'java',
            'cpp': 'cpp',
            'c': 'c',
            'cs': 'csharp',
            'php': 'php',
            'rb': 'ruby',
            'go': 'go',
            'rs': 'rust',
            'html': 'html',
            'css': 'css',
            'scss': 'scss',
            'json': 'json',
            'xml': 'xml',
            'yaml': 'yaml',
            'yml': 'yaml',
            'md': 'markdown'
        };

        return languageMap[extension] || 'javascript';
    }

    getCurrentFilePath() {
        // Try to get current file path from the IDE
        if (this.ide.activeTab && this.ide.activeTab.filePath) {
            return this.ide.activeTab.filePath;
        }
        return null;
    }

    basicCodeAnalysis(code, language) {
        const analysis = {
            complexity: this.calculateBasicComplexity(code),
            issues: this.findBasicIssues(code, language),
            suggestions: this.generateBasicSuggestions(code, language),
            performance: this.analyzeBasicPerformance(code),
            security: this.analyzeBasicSecurity(code)
        };

        return analysis;
    }

    calculateBasicComplexity(code) {
        const lines = code.split('\n').length;
        const functions = (code.match(/function\s+\w+|const\s+\w+\s*=\s*\(|=>\s*{/g) || []).length;
        const conditionals = (code.match(/if\s*\(|else\s*if\s*\(|switch\s*\(/g) || []).length;
        const loops = (code.match(/for\s*\(|while\s*\(|do\s*{/g) || []).length;
        
        return {
            lines,
            functions,
            conditionals,
            loops,
            score: Math.round((functions * 2 + conditionals + loops) / lines * 100) / 100,
            level: this.getComplexityLevel((functions * 2 + conditionals + loops) / lines)
        };
    }

    getComplexityLevel(score) {
        if (score < 0.5) return 'Low';
        if (score < 1.0) return 'Medium';
        if (score < 2.0) return 'High';
        return 'Very High';
    }

    findBasicIssues(code, language) {
        const issues = [];
        
        // Common issues across languages
        if (code.includes('TODO') || code.includes('FIXME')) {
            issues.push({
                type: 'info',
                message: 'Code contains TODO or FIXME comments',
                severity: 'low',
                suggestion: 'Consider addressing pending tasks'
            });
        }

        if (code.includes('debugger')) {
            issues.push({
                type: 'warning',
                message: 'Debugger statement found',
                severity: 'medium',
                suggestion: 'Remove debugger statements before production'
            });
        }

        // Language-specific issues
        if (language === 'javascript') {
            if (code.includes('eval(')) {
                issues.push({
                    type: 'error',
                    message: 'Use of eval() is dangerous and should be avoided',
                    severity: 'high',
                    suggestion: 'Use JSON.parse() or other safe alternatives'
                });
            }

            if (code.includes('document.write')) {
                issues.push({
                    type: 'warning',
                    message: 'document.write() can cause performance issues',
                    severity: 'medium',
                    suggestion: 'Use DOM manipulation methods instead'
                });
            }
        }

        return issues;
    }

    generateBasicSuggestions(code, language) {
        const suggestions = [];
        
        // Performance suggestions
        if (code.includes('document.getElementById') && code.includes('for')) {
            suggestions.push({
                type: 'performance',
                message: 'Cache DOM elements in loops',
                example: 'const element = document.getElementById(id); for(let i = 0; i < count; i++) { /* use element */ }'
            });
        }

        // Modern JavaScript suggestions
        if (language === 'javascript') {
            if (code.includes('function(') && !code.includes('=>')) {
                suggestions.push({
                    type: 'modernization',
                    message: 'Consider using arrow functions for shorter syntax',
                    example: 'const func = (param) => { /* code */ };'
                });
            }

            if (code.includes('var ')) {
                suggestions.push({
                    type: 'best-practice',
                    message: 'Use const or let instead of var',
                    example: 'const variable = value; or let variable = value;'
                });
            }
        }

        // Error handling suggestions
        if (!code.includes('try') && !code.includes('catch') && (code.includes('fetch') || code.includes('axios'))) {
            suggestions.push({
                type: 'reliability',
                message: 'Add error handling for network requests',
                example: 'try { const response = await fetch(url); } catch (error) { console.error(error); }'
            });
        }

        return suggestions;
    }

    analyzeBasicPerformance(code) {
        const performance = {
            score: 80,
            issues: [],
            recommendations: []
        };

        // Check for blocking operations
        if (code.includes('alert(') || code.includes('confirm(')) {
            performance.issues.push('Blocking UI operations detected');
            performance.score -= 15;
        }

        // Check for inefficient loops
        if (code.includes('for(') && code.includes('.length')) {
            performance.issues.push('Array length accessed in loop condition');
            performance.recommendations.push('Cache array length before loop');
            performance.score -= 10;
        }

        // Check for async operations
        if (code.includes('async') && code.includes('await')) {
            performance.recommendations.push('Good use of async/await');
            performance.score += 5;
        }

        return performance;
    }

    analyzeBasicSecurity(code) {
        const security = {
            score: 85,
            issues: [],
            recommendations: []
        };

        // Check for potential XSS
        if (code.includes('innerHTML') && code.includes('+')) {
            security.issues.push('Potential XSS vulnerability with innerHTML');
            security.score -= 20;
            security.recommendations.push('Use textContent or sanitize input');
        }

        // Check for hardcoded credentials
        if (code.match(/password\s*[:=]\s*['"][^'"]+['"]/i)) {
            security.issues.push('Potential hardcoded password');
            security.score -= 25;
            security.recommendations.push('Use environment variables or secure storage');
        }

        // Check for HTTPS usage
        if (code.includes('http://') && !code.includes('localhost')) {
            security.issues.push('Unencrypted HTTP connections');
            security.score -= 15;
            security.recommendations.push('Use HTTPS for production');
        }

        return security;
    }

    async provideIntelligentSuggestions() {
        const analysis = await this.analyzeCurrentCode();
        
        if (analysis.error) {
            return { error: analysis.error };
        }

        const suggestions = {
            immediate: this.getImmediateSuggestions(analysis),
            refactoring: this.getRefactoringSuggestions(analysis),
            aws: this.getAWSSuggestions(analysis),
            testing: this.getTestingSuggestions(analysis),
            performance: this.getPerformanceSuggestions(analysis)
        };

        return {
            analysis: analysis,
            suggestions: suggestions,
            confidence: this.calculateConfidence(analysis)
        };
    }

    getImmediateSuggestions(analysis) {
        const immediate = [];
        
        // High severity issues
        analysis.issues.forEach(issue => {
            if (issue.severity === 'high' || issue.severity === 'error') {
                immediate.push({
                    type: 'fix',
                    priority: 'high',
                    message: issue.message,
                    suggestion: issue.suggestion
                });
            }
        });

        // Performance issues
        if (analysis.performance.score < 70) {
            immediate.push({
                type: 'optimization',
                priority: 'medium',
                message: 'Performance can be improved',
                suggestion: 'Review and optimize code structure'
            });
        }

        return immediate;
    }

    getRefactoringSuggestions(analysis) {
        const refactoring = [];
        
        // Complexity-based refactoring
        if (analysis.complexity.score > 2.0) {
            refactoring.push({
                type: 'complexity',
                message: 'High complexity detected',
                suggestion: 'Consider breaking down large functions into smaller ones',
                impact: 'Improves maintainability and testability'
            });
        }

        // Function extraction opportunities
        if (analysis.complexity.functions < analysis.complexity.lines / 20) {
            refactoring.push({
                type: 'extraction',
                message: 'Opportunity for function extraction',
                suggestion: 'Extract repeated code into reusable functions',
                impact: 'Reduces code duplication'
            });
        }

        return refactoring;
    }

    getAWSSuggestions(analysis) {
        const aws = [];
        const code = this.codeContext ? this.codeContext.code : '';

        // Lambda opportunities
        if (code.includes('setTimeout') || code.includes('setInterval')) {
            aws.push({
                service: 'Lambda',
                message: 'Consider AWS Lambda for scheduled tasks',
                suggestion: 'Use EventBridge rules to trigger Lambda functions',
                benefit: 'Serverless, cost-effective, and scalable'
            });
        }

        // Storage opportunities
        if (code.includes('localStorage') || code.includes('sessionStorage')) {
            aws.push({
                service: 'DynamoDB',
                message: 'Consider DynamoDB for persistent storage',
                suggestion: 'Replace browser storage with DynamoDB for data persistence',
                benefit: 'Scalable, managed, and globally available'
            });
        }

        // API opportunities
        if (code.includes('fetch(') || code.includes('axios')) {
            aws.push({
                service: 'API Gateway',
                message: 'Consider API Gateway for API management',
                suggestion: 'Use API Gateway for rate limiting, authentication, and monitoring',
                benefit: 'Built-in security and scalability features'
            });
        }

        return aws;
    }

    getTestingSuggestions(analysis) {
        const testing = [];

        // Function testing
        if (analysis.complexity.functions > 0) {
            testing.push({
                type: 'unit',
                message: 'Add unit tests for functions',
                suggestion: 'Create test cases for each function',
                framework: 'Jest (JavaScript) or similar'
            });
        }

        // Integration testing
        if (this.codeContext && this.codeContext.code.includes('fetch')) {
            testing.push({
                type: 'integration',
                message: 'Add integration tests for API calls',
                suggestion: 'Test API endpoints and error handling',
                framework: 'Supertest or similar'
            });
        }

        return testing;
    }

    getPerformanceSuggestions(analysis) {
        const performance = [];

        if (analysis.performance.score < 80) {
            performance.push({
                type: 'optimization',
                message: 'Performance optimization needed',
                suggestions: analysis.performance.recommendations,
                priority: 'medium'
            });
        }

        return performance;
    }

    calculateConfidence(analysis) {
        let confidence = 85; // Base confidence

        // Adjust based on code complexity
        if (analysis.complexity.score > 2.0) {
            confidence -= 10;
        }

        // Adjust based on issues found
        const highSeverityIssues = analysis.issues.filter(issue => 
            issue.severity === 'high' || issue.severity === 'error'
        ).length;
        confidence -= highSeverityIssues * 5;

        return Math.max(confidence, 50); // Minimum 50% confidence
    }

    updateLearningPatterns(analysis) {
        const pattern = {
            language: this.codeContext.language,
            complexity: analysis.complexity.score,
            issues: analysis.issues.length,
            timestamp: new Date().toISOString()
        };

        const key = `${this.codeContext.language}_${Math.floor(analysis.complexity.score)}`;
        if (!this.learningPatterns.has(key)) {
            this.learningPatterns.set(key, []);
        }
        
        this.learningPatterns.get(key).push(pattern);
        
        // Keep only last 10 patterns per key
        if (this.learningPatterns.get(key).length > 10) {
            this.learningPatterns.get(key).shift();
        }
    }

    async generateCodeTemplate(type, language = 'javascript') {
        const templates = {
            function: this.generateFunctionTemplate(language),
            class: this.generateClassTemplate(language),
            component: this.generateComponentTemplate(language),
            api: this.generateAPITemplate(language),
            test: this.generateTestTemplate(language)
        };

        return templates[type] || templates.function;
    }

    generateFunctionTemplate(language) {
        if (language === 'javascript') {
            return `/**
 * Function description
 * @param {type} param - Parameter description
 * @returns {type} Return description
 */
async function functionName(param) {
    try {
        // Implementation here
        const result = await someOperation(param);
        return result;
    } catch (error) {
        console.error('Error in functionName:', error);
        throw error;
    }
}`;
        }
        return '// Function template';
    }

    generateClassTemplate(language) {
        if (language === 'javascript') {
            return `/**
 * Class description
 */
class ClassName {
    constructor(params) {
        this.property = params.property;
    }

    /**
     * Method description
     */
    async methodName(param) {
        try {
            // Implementation here
            return this.property;
        } catch (error) {
            console.error('Error in methodName:', error);
            throw error;
        }
    }
}`;
        }
        return '// Class template';
    }

    generateComponentTemplate(language) {
        if (language === 'javascript') {
            return `/**
 * React/Component description
 */
class ComponentName extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            // Initial state
        };
    }

    render() {
        return (
            <div className="component-name">
                {/* Component JSX */}
            </div>
        );
    }
}`;
        }
        return '// Component template';
    }

    generateAPITemplate(language) {
        if (language === 'javascript') {
            return `/**
 * API endpoint handler
 */
app.post('/api/endpoint', async (req, res) => {
    try {
        const { param } = req.body;
        
        // Validation
        if (!param) {
            return res.status(400).json({ error: 'Parameter required' });
        }
        
        // Business logic
        const result = await processData(param);
        
        res.json({ success: true, data: result });
    } catch (error) {
        console.error('API Error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});`;
        }
        return '// API template';
    }

    generateTestTemplate(language) {
        if (language === 'javascript') {
            return `/**
 * Test suite for functionName
 */
describe('functionName', () => {
    test('should handle valid input', async () => {
        // Arrange
        const input = 'valid input';
        const expected = 'expected output';
        
        // Act
        const result = await functionName(input);
        
        // Assert
        expect(result).toBe(expected);
    });

    test('should handle invalid input', async () => {
        // Arrange
        const input = null;
        
        // Act & Assert
        await expect(functionName(input)).rejects.toThrow();
    });
});`;
        }
        return '// Test template';
    }

    async debugCode() {
        const analysis = await this.analyzeCurrentCode();
        
        if (analysis.error) {
            return { error: analysis.error };
        }

        const debugInfo = {
            issues: analysis.issues.filter(issue => 
                issue.severity === 'error' || issue.severity === 'high'
            ),
            suggestions: this.generateDebugSuggestions(analysis),
            tools: this.recommendDebugTools(analysis),
            nextSteps: this.suggestNextSteps(analysis)
        };

        return debugInfo;
    }

    generateDebugSuggestions(analysis) {
        const suggestions = [];

        analysis.issues.forEach(issue => {
            if (issue.severity === 'error') {
                suggestions.push({
                    type: 'critical',
                    message: `Fix: ${issue.message}`,
                    action: issue.suggestion
                });
            }
        });

        return suggestions;
    }

    recommendDebugTools(analysis) {
        const tools = [];

        if (analysis.performance.score < 70) {
            tools.push({
                name: 'Performance Profiler',
                description: 'Use browser dev tools or Node.js profiler',
                purpose: 'Identify performance bottlenecks'
            });
        }

        if (analysis.security.score < 80) {
            tools.push({
                name: 'Security Scanner',
                description: 'Use ESLint security plugin or similar',
                purpose: 'Identify security vulnerabilities'
            });
        }

        return tools;
    }

    suggestNextSteps(analysis) {
        const steps = [];

        // Critical issues first
        const criticalIssues = analysis.issues.filter(issue => issue.severity === 'error');
        if (criticalIssues.length > 0) {
            steps.push({
                priority: 1,
                action: 'Fix critical issues',
                description: `${criticalIssues.length} critical issues need immediate attention`
            });
        }

        // Performance optimization
        if (analysis.performance.score < 80) {
            steps.push({
                priority: 2,
                action: 'Optimize performance',
                description: 'Address performance bottlenecks'
            });
        }

        // Add tests
        steps.push({
            priority: 3,
            action: 'Add comprehensive tests',
            description: 'Ensure code reliability with proper test coverage'
        });

        return steps;
    }
}

// Export for use in main application
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DevelopmentAssistant;
}
