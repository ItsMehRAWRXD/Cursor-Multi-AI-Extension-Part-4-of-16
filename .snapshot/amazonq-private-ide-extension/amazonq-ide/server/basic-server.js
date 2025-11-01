const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const MetricsCollector = require('../js/monitoring/metrics');
const Logger = require('../js/monitoring/logger');
const AlertManager = require('../js/monitoring/alerts');

const metrics = new MetricsCollector();
const logger = new Logger('amazonq-ide-server');
const alerts = new AlertManager();

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '..')));

app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        const duration = Date.now() - start;
        metrics.recordRequest(duration);
        logger.info(`${req.method} ${req.path}`, { duration, status: res.statusCode });
    });
    next();
});

wss.on('connection', ws => {
    console.log('[WebSocket] Client connected');
    
    ws.on('message', message => {
        console.log(`[WebSocket] Received: ${message}`);
        ws.send(`Echo: ${message}`);
    });
    
    ws.on('close', () => {
        console.log('[WebSocket] Client disconnected');
    });
    
    ws.send('Welcome to Amazon Q IDE');
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'index.html'));
});

app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'healthy', 
        timestamp: new Date().toISOString(),
        service: 'Amazon Q IDE Server',
        mode: features.aws ? 'online' : 'offline',
        features: offlineMode.getAvailableFeatures(),
        metrics: metrics.getMetrics()
    });
});

app.get('/api/metrics', (req, res) => {
    res.json(metrics.getMetrics());
});

app.get('/api/logs', (req, res) => {
    const level = req.query.level;
    const limit = parseInt(req.query.limit) || 100;
    res.json(logger.getLogs(level, limit));
});

app.get('/api/alerts', (req, res) => {
    const severity = req.query.severity;
    const limit = parseInt(req.query.limit) || 50;
    res.json(alerts.getAlerts(severity, limit));
});

app.get('/api/status', (req, res) => {
    const baseFeatures = [
        'File Editor',
        'Syntax Highlighting',
        'File Management',
        'Search & Replace',
        'Terminal',
        'Git Integration'
    ];
    
    const onlineFeatures = features.aws ? [
        'AWS Services',
        'AI Code Generation',
        'Cloud Storage'
    ] : [];
    
    res.json({
        server: 'Amazon Q IDE',
        version: '1.0.0',
        status: 'running',
        mode: features.aws ? 'online' : 'offline',
        features: [...baseFeatures, ...onlineFeatures],
        notice: features.aws ? null : offlineMode.showOfflineNotice()
    });
});

app.get('/api/panels', (req, res) => {
    res.json({
        panels: [
            { id: 'chat', name: 'Chat Panel', status: 'active', endpoint: '/api/chat' },
            { id: 'files', name: 'File Explorer', status: 'active', endpoint: '/api/files' },
            { id: 'terminal', name: 'Terminal', status: 'active', endpoint: '/api/terminal' },
            { id: 'settings', name: 'Settings', status: 'active', endpoint: '/api/settings' }
        ]
    });
});

app.get('/api/chat', (req, res) => {
    res.json({
        panel: 'chat',
        status: 'ready',
        messages: [],
        aiProviders: ['amazonq', 'copilot', 'cursor']
    });
});

app.post('/api/chat/message', (req, res) => {
    const { message, provider } = req.body;
    res.json({
        success: true,
        response: `Echo from ${provider || 'amazonq'}: ${message}`,
        timestamp: new Date().toISOString()
    });
});

app.get('/api/files', (req, res) => {
    const fs = require('fs');
    const requestedPath = req.query.path || path.join(__dirname, '..');
    const maxDepth = parseInt(req.query.depth) || 1;
    
    try {
        const files = fs.readdirSync(requestedPath).slice(0, 100);
        res.json({
            panel: 'files',
            status: 'ready',
            root: requestedPath,
            files: files.map(name => {
                try {
                    const fullPath = path.join(requestedPath, name);
                    const stats = fs.statSync(fullPath);
                    return {
                        name,
                        type: stats.isDirectory() ? 'directory' : 'file',
                        size: stats.size,
                        modified: stats.mtime
                    };
                } catch (err) {
                    return { name, type: 'unknown', size: 0 };
                }
            }).filter(f => f.type !== 'unknown')
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/files/:path(*)', (req, res) => {
    const fs = require('fs');
    const requestedPath = path.join(__dirname, '..', req.params.path);
    try {
        const stats = fs.statSync(requestedPath);
        if (stats.isDirectory()) {
            const files = fs.readdirSync(requestedPath).slice(0, 100);
            res.json({
                path: req.params.path,
                type: 'directory',
                files: files.map(name => {
                    try {
                        const fullPath = path.join(requestedPath, name);
                        const fileStats = fs.statSync(fullPath);
                        return {
                            name,
                            type: fileStats.isDirectory() ? 'directory' : 'file',
                            size: fileStats.size
                        };
                    } catch (err) {
                        return null;
                    }
                }).filter(f => f !== null)
            });
        } else {
            const content = fs.readFileSync(requestedPath, 'utf8');
            res.json({
                path: req.params.path,
                type: 'file',
                content,
                size: stats.size
            });
        }
    } catch (error) {
        res.status(404).json({ error: 'Path not found' });
    }
});

app.get('/api/terminal', (req, res) => {
    const availableShells = process.platform === 'win32' 
        ? ['powershell', 'cmd'] 
        : ['bash', 'zsh'];
    
    res.json({
        panel: 'terminal',
        status: 'ready',
        defaultShell: process.platform === 'win32' ? 'powershell' : 'bash',
        availableShells,
        cwd: process.cwd()
    });
});

app.post('/api/terminal/execute', (req, res) => {
    const { command, shell = 'powershell' } = req.body;
    const { exec } = require('child_process');
    
    const shellMap = {
        powershell: 'powershell.exe',
        cmd: 'cmd.exe',
        bash: 'bash',
        zsh: 'zsh'
    };
    
    const shellExec = shellMap[shell] || shellMap.powershell;
    const execCommand = shell === 'cmd' ? `/c ${command}` : `-c "${command}"`;
    
    exec(`${shellExec} ${execCommand}`, { cwd: path.join(__dirname, '..') }, (error, stdout, stderr) => {
        res.json({
            success: !error,
            command,
            shell,
            stdout,
            stderr,
            error: error ? error.message : null
        });
    });
});

app.get('/api/settings', (req, res) => {
    res.json({
        panel: 'settings',
        status: 'ready',
        settings: {
            theme: 'dark',
            fontSize: 14,
            autoSave: true,
            aiProvider: 'amazonq'
        }
    });
});

app.put('/api/settings', (req, res) => {
    const settings = req.body;
    res.json({
        success: true,
        settings,
        message: 'Settings updated'
    });
});

const GitManager = require('../js/core/gitManager');
const gitManager = new GitManager();

app.get('/api/git/status', (req, res) => {
    gitManager.getStatus().then(status => res.json(status));
});

app.get('/api/git/diff/:path(*)', (req, res) => {
    gitManager.getDiff(req.params.path).then(diff => res.json(diff));
});

app.post('/api/git/stage', (req, res) => {
    const { file } = req.body;
    gitManager.stage(file).then(result => res.json(result));
});

app.post('/api/git/unstage', (req, res) => {
    const { file } = req.body;
    gitManager.unstage(file).then(result => res.json(result));
});

app.post('/api/git/commit', (req, res) => {
    const { message, author } = req.body;
    gitManager.commit(message, author).then(result => res.json(result));
});

app.get('/api/git/branches', (req, res) => {
    gitManager.getBranches().then(branches => res.json(branches));
});

app.post('/api/git/branch', (req, res) => {
    const { name, action } = req.body;
    if (action === 'create') {
        gitManager.createBranch(name).then(result => res.json(result));
    } else if (action === 'switch') {
        gitManager.switchBranch(name).then(result => res.json(result));
    } else if (action === 'delete') {
        gitManager.deleteBranch(name).then(result => res.json(result));
    } else {
        res.status(400).json({ error: 'Invalid action' });
    }
});

app.get('/api/git/history', (req, res) => {
    const limit = parseInt(req.query.limit) || 50;
    gitManager.getHistory(limit).then(history => res.json(history));
});

app.get('/api/git/blame/:path(*)', (req, res) => {
    gitManager.getBlame(req.params.path).then(blame => res.json(blame));
});

app.post('/api/git/resolve', (req, res) => {
    const { file, resolution } = req.body;
    gitManager.resolveConflict(file, resolution).then(result => res.json(result));
});

app.post('/api/git/merge', (req, res) => {
    const { branch } = req.body;
    gitManager.merge(branch).then(result => res.json(result));
});

app.post('/api/files/create', async (req, res) => {
    const fs = require('fs').promises;
    const { path: filePath, content = '', type = 'file' } = req.body;
    const fullPath = path.join(__dirname, '..', filePath);
    
    try {
        if (type === 'directory') {
            await fs.mkdir(fullPath, { recursive: true });
        } else {
            await fs.writeFile(fullPath, content, 'utf8');
        }
        res.json({ success: true, path: filePath });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/files/rename', async (req, res) => {
    const fs = require('fs').promises;
    const { oldPath, newPath } = req.body;
    const fullOldPath = path.join(__dirname, '..', oldPath);
    const fullNewPath = path.join(__dirname, '..', newPath);
    
    try {
        await fs.rename(fullOldPath, fullNewPath);
        res.json({ success: true, oldPath, newPath });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/files/delete', async (req, res) => {
    const fs = require('fs').promises;
    const { path: filePath } = req.body;
    const fullPath = path.join(__dirname, '..', filePath);
    
    try {
        const stats = await fs.stat(fullPath);
        if (stats.isDirectory()) {
            await fs.rmdir(fullPath, { recursive: true });
        } else {
            await fs.unlink(fullPath);
        }
        res.json({ success: true, path: filePath });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/files/save', async (req, res) => {
    const fs = require('fs').promises;
    const { path: filePath, content } = req.body;
    const fullPath = path.join(__dirname, '..', filePath);
    
    try {
        await fs.writeFile(fullPath, content, 'utf8');
        res.json({ success: true, path: filePath });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/search', async (req, res) => {
    const fs = require('fs').promises;
    const { query, regex, caseSensitive, includePattern, excludePattern } = req.body;
    const workspaceRoot = path.join(__dirname, '..');
    
    try {
        const matches = [];
        const searchRegex = regex ? new RegExp(query, caseSensitive ? 'g' : 'gi') : null;
        
        async function searchDir(dir) {
            const entries = await fs.readdir(dir, { withFileTypes: true });
            
            for (const entry of entries) {
                const fullPath = path.join(dir, entry.name);
                const relativePath = path.relative(workspaceRoot, fullPath);
                
                if (excludePattern && relativePath.includes(excludePattern)) continue;
                
                if (entry.isDirectory()) {
                    await searchDir(fullPath);
                } else if (entry.isFile()) {
                    const content = await fs.readFile(fullPath, 'utf8');
                    const lines = content.split('\n');
                    
                    lines.forEach((line, index) => {
                        const match = regex ? searchRegex.test(line) : 
                            caseSensitive ? line.includes(query) : line.toLowerCase().includes(query.toLowerCase());
                        
                        if (match) {
                            matches.push({
                                file: relativePath,
                                line: index + 1,
                                text: line.trim()
                            });
                        }
                    });
                }
            }
        }
        
        await searchDir(workspaceRoot);
        res.json({ matches, count: matches.length });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/replace', async (req, res) => {
    const fs = require('fs').promises;
    const { query, replacement, regex, caseSensitive } = req.body;
    const workspaceRoot = path.join(__dirname, '..');
    
    try {
        let count = 0;
        const replaceRegex = regex ? new RegExp(query, caseSensitive ? 'g' : 'gi') : null;
        
        async function replaceInDir(dir) {
            const entries = await fs.readdir(dir, { withFileTypes: true });
            
            for (const entry of entries) {
                const fullPath = path.join(dir, entry.name);
                
                if (entry.isDirectory() && entry.name !== 'node_modules') {
                    await replaceInDir(fullPath);
                } else if (entry.isFile()) {
                    let content = await fs.readFile(fullPath, 'utf8');
                    const originalContent = content;
                    
                    if (regex) {
                        content = content.replace(replaceRegex, replacement);
                    } else {
                        const searchStr = caseSensitive ? query : new RegExp(query, 'gi');
                        content = content.replace(searchStr, replacement);
                    }
                    
                    if (content !== originalContent) {
                        await fs.writeFile(fullPath, content, 'utf8');
                        count++;
                    }
                }
            }
        }
        
        await replaceInDir(workspaceRoot);
        res.json({ success: true, count });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

let debugSession = null;

app.post('/api/debug/start', (req, res) => {
    const { file, config } = req.body;
    debugSession = {
        file,
        config,
        breakpoints: [],
        currentLine: 1,
        variables: [
            { name: 'x', value: '10' },
            { name: 'y', value: '20' }
        ],
        callStack: [
            { function: 'main', file, line: 1 }
        ]
    };
    res.json(debugSession);
});

app.post('/api/debug/stop', (req, res) => {
    debugSession = null;
    res.json({ success: true });
});

app.post('/api/debug/breakpoints', (req, res) => {
    const { breakpoints } = req.body;
    if (debugSession) {
        debugSession.breakpoints = breakpoints;
    }
    res.json({ success: true });
});

app.post('/api/debug/step', (req, res) => {
    const { action } = req.body;
    if (debugSession) {
        debugSession.currentLine++;
        res.json(debugSession);
    } else {
        res.status(400).json({ error: 'No active debug session' });
    }
});

app.post('/api/debug/continue', (req, res) => {
    if (debugSession) {
        res.json(debugSession);
    } else {
        res.status(400).json({ error: 'No active debug session' });
    }
});

const projects = new Map();
const OfflineMode = require('../js/core/offlineMode');
const offlineMode = new OfflineMode();
const features = offlineMode.checkCredentials();

let s3Manager, bedrockManager, dynamoDBManager, lambdaManager;

if (features.aws) {
    const BedrockManager = require('../js/aws/bedrockManager');
    bedrockManager = new BedrockManager();
    console.log('[AWS] Services enabled');
} else {
    console.log('[Offline] AWS services disabled - running in local mode');
}

app.get('/api/projects', (req, res) => {
    res.json({
        projects: Array.from(projects.values())
    });
});

app.post('/api/projects', (req, res) => {
    const { name, path: projectPath, type } = req.body;
    const id = Date.now().toString();
    const project = {
        id,
        name,
        path: projectPath,
        type,
        created: new Date().toISOString(),
        files: []
    };
    projects.set(id, project);
    res.json({ success: true, project });
});

app.get('/api/projects/:id', (req, res) => {
    const project = projects.get(req.params.id);
    if (project) {
        res.json(project);
    } else {
        res.status(404).json({ error: 'Project not found' });
    }
});

app.delete('/api/projects/:id', (req, res) => {
    const deleted = projects.delete(req.params.id);
    res.json({ success: deleted });
});

app.post('/api/aws/s3/upload', async (req, res) => {
    if (!features.aws) return res.status(503).json({ error: 'AWS services not configured' });
    const { key, content, metadata } = req.body;
    const result = await s3Manager.uploadFile(key, content, metadata);
    res.json(result);
});

app.get('/api/aws/s3/download/:key', async (req, res) => {
    const result = await s3Manager.downloadFile(req.params.key);
    res.json(result);
});

app.get('/api/aws/s3/list', async (req, res) => {
    const result = await s3Manager.listFiles(req.query.prefix);
    res.json(result);
});

app.post('/api/aws/bedrock/generate', async (req, res) => {
    if (!features.aws) return res.status(503).json({ error: 'AWS AI services not configured' });
    const { prompt, context } = req.body;
    const result = await bedrockManager.generateCode(prompt, context);
    res.json(result);
});

app.post('/api/aws/bedrock/explain', async (req, res) => {
    const { code, language } = req.body;
    const result = await bedrockManager.explainCode(code, language);
    res.json(result);
});

app.post('/api/aws/bedrock/optimize', async (req, res) => {
    const { code, language } = req.body;
    const result = await bedrockManager.optimizeCode(code, language);
    res.json(result);
});

app.post('/api/aws/lambda/invoke', async (req, res) => {
    const { functionName, payload } = req.body;
    const result = await lambdaManager.invokeFunction(functionName, payload);
    res.json(result);
});

app.get('/api/aws/lambda/list', async (req, res) => {
    if (!features.aws) return res.status(503).json({ error: 'AWS services not configured' });
    const result = await lambdaManager.listFunctions();
    res.json(result);
});

app.post('/api/aws/lambda/deploy', async (req, res) => {
    if (!features.aws) return res.status(503).json({ error: 'AWS services not configured' });
    const { functionName, code, runtime } = req.body;
    const result = await lambdaManager.deployFunction(functionName, code, runtime);
    res.json(result);
});

app.get('/api/aws/s3/buckets', async (req, res) => {
    if (!features.aws) return res.status(503).json({ error: 'AWS services not configured' });
    const { S3Client, ListBucketsCommand } = require('@aws-sdk/client-s3');
    const client = new S3Client({});
    try {
        const data = await client.send(new ListBucketsCommand({}));
        res.json({ buckets: data.Buckets || [] });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/aws/dynamodb/tables', async (req, res) => {
    if (!features.aws) return res.status(503).json({ error: 'AWS services not configured' });
    const { DynamoDBClient, ListTablesCommand } = require('@aws-sdk/client-dynamodb');
    const client = new DynamoDBClient({});
    try {
        const data = await client.send(new ListTablesCommand({}));
        res.json({ tables: data.TableNames || [] });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/aws/cloudwatch/log-groups', async (req, res) => {
    if (!features.aws) return res.status(503).json({ error: 'AWS services not configured' });
    const { CloudWatchLogsClient, DescribeLogGroupsCommand } = require('@aws-sdk/client-cloudwatch-logs');
    const client = new CloudWatchLogsClient({});
    try {
        const data = await client.send(new DescribeLogGroupsCommand({}));
        res.json({ logGroups: data.logGroups || [] });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/aws/cloudwatch/logs', async (req, res) => {
    if (!features.aws) return res.status(503).json({ error: 'AWS services not configured' });
    const { CloudWatchLogsClient, GetLogEventsCommand } = require('@aws-sdk/client-cloudwatch-logs');
    const { logGroup, logStream, limit } = req.query;
    const client = new CloudWatchLogsClient({});
    try {
        const data = await client.send(new GetLogEventsCommand({
            logGroupName: logGroup,
            logStreamName: logStream,
            limit: parseInt(limit) || 100
        }));
        res.json({ events: data.events || [] });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

let cloudStorage;

if (features.cloud) {
    const CloudStorageManager = require('../js/storage/cloudStorageManager');
    const DropboxProvider = require('../js/storage/providers/dropboxProvider');
    const GoogleDriveProvider = require('../js/storage/providers/googleDriveProvider');
    
    cloudStorage = new CloudStorageManager();
    cloudStorage.registerProvider('dropbox', new DropboxProvider());
    cloudStorage.registerProvider('googledrive', new GoogleDriveProvider());
    console.log('[Cloud] Storage providers enabled');
} else {
    console.log('[Offline] Cloud storage disabled - using local files only');
}

app.post('/api/cloud/connect', async (req, res) => {
    if (!features.cloud) return res.status(503).json({ error: 'Cloud storage not configured' });
    const { provider, credentials } = req.body;
    const result = await cloudStorage.connectProvider(provider, credentials);
    res.json(result);
});

app.post('/api/cloud/import', async (req, res) => {
    const { url, targetPath } = req.body;
    const result = await cloudStorage.downloadFromUrl(url, targetPath);
    res.json(result);
});

app.post('/api/cloud/sync', async (req, res) => {
    const { provider, workspacePath, options } = req.body;
    const result = await cloudStorage.syncWorkspace(provider, workspacePath, options);
    res.json(result);
});

app.get('/api/cloud/status', (req, res) => {
    const { provider } = req.query;
    const connected = cloudStorage.getConnectionStatus(provider);
    res.json({ connected });
});

app.use((err, req, res, next) => {
    metrics.recordError();
    logger.error('Request error', { error: err.message, stack: err.stack });
    res.status(500).json({ error: 'Internal server error' });
});

setInterval(() => {
    const currentMetrics = metrics.getMetrics();
    alerts.checkMetrics(currentMetrics);
    if (process.env.AWS_REGION) {
        metrics.sendToCloudWatch();
        logger.sendToCloudWatch();
    }
}, 60000);

const PORT = 3000;
const HOST = 'localhost';

server.listen(PORT, HOST, () => {
    console.log('Amazon Q IDE Server Started');
    console.log(`Server: http://${HOST}:${PORT}`);
    console.log(`WebSocket: ws://${HOST}:${PORT}`);
    console.log('');
    console.log('Server Status:');
    console.log('  [OK] Express server running');
    console.log('  [OK] WebSocket server active');
    console.log('  [OK] Static file serving enabled');
    console.log('  [OK] CORS enabled');
    console.log('  [OK] API endpoints ready');
    console.log('  [OK] Git integration enabled');
    console.log('  [OK] Search and replace enabled');
    console.log('  [OK] Debug support enabled');
    console.log('');
    console.log('Amazon Q IDE ready');
});

process.on('SIGTERM', () => {
    console.log('[Shutdown] Received SIGTERM');
    server.close(() => {
        console.log('[Shutdown] Complete');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('[Shutdown] Received SIGINT');
    server.close(() => {
        console.log('[Shutdown] Complete');
        process.exit(0);
    });
});
