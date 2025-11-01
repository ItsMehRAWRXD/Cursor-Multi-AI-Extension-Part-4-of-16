// Full updated code from user feedback
const express = require('express');
const WebSocket = require('ws');
const puppeteer = require('puppeteer');
const path = require('path');

// Add HMAC verification for WebSocket upgrades
const crypto = require('crypto');
const WS_SECRET = process.env.WS_HMAC_SECRET || 'replace-with-strong-secret';
const WS_TTL_MS = Number(process.env.WS_HMAC_TTL_MS || 30_000);

function safeEqual(a, b) {
  try {
    const A = Buffer.from(a, 'hex');
    const B = Buffer.from(b, 'hex');
    if (A.length !== B.length) return false;
    return crypto.timingSafeEqual(A, B);
  } catch {
    return false;
  }
}

class ChromeDevToolsIDE {
    constructor() {
        this.app = express();
        this.browser = null;
        this.page = null;
        this.wss = null;
    }

    async init() {
        this.browser = await puppeteer.launch({
            headless: false,
            devtools: true,
            args: ['--remote-debugging-port=9222', '--disable-web-security']
        });

        this.page = await this.browser.newPage();
        
        const client = await this.page.target().createCDPSession();
        await client.send('Runtime.enable');
        await client.send('Network.enable');
        await client.send('Performance.enable');
        await client.send('Console.enable');

        this.setupServer();
        this.setupWebSocket();
    }

    setupServer() {
        this.app.use(express.static(path.join(__dirname, 'public')));
        this.app.use(express.json());

        this.app.get('/health', (req, res) => {
            res.json({ status: 'ok', timestamp: Date.now() });
        });

        this.app.post('/api/execute', async (req, res) => {
            try {
                const { code, language } = req.body;
                const result = await this.executeCode(code, language);
                res.json({ success: true, result });
            } catch (error) {
                res.json({ success: false, error: error.message });
            }
        });

        this.app.post('/api/debug', async (req, res) => {
            try {
                const { action, params } = req.body;
                const result = await this.debugAction(action, params);
                res.json({ success: true, result });
            } catch (error) {
                res.json({ success: false, error: error.message });
            }
        });

        this.app.get('/api/performance', async (req, res) => {
            try {
                const metrics = await this.getPerformanceMetrics();
                res.json({ success: true, metrics });
            } catch (error) {
                res.json({ success: false, error: error.message });
            }
        });
    }

    setupWebSocket() {
        const server = require('http').createServer(this.app);
        this.wss = new WebSocket.Server({ server: server });

        // Add HMAC verification for WebSocket upgrades
        server.on('upgrade', (req, socket, head) => {
            try {
                const auth = req.headers['x-ws-auth'] || '';
                const parts = auth.split(':');
                if (parts.length !== 2) {
                    socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
                    socket.destroy();
                    return;
                }
                const [sigHex, tsStr] = parts;
                const ts = Number(tsStr);
                if (!ts || Math.abs(Date.now() - ts) > WS_TTL_MS) {
                    socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
                    socket.destroy();
                    return;
                }
                const method = req.method || 'GET';
                const path = req.url || '/';
                const payload = `${method}:${path}:${ts}`;
                const expected = crypto.createHmac('sha256', WS_SECRET).update(payload).digest('hex');
                if (!safeEqual(expected, sigHex)) {
                    socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
                    socket.destroy();
                    return;
                }
                this.wss.handleUpgrade(req, socket, head, (ws) => {
                    this.wss.emit('connection', ws, req);
                });
            } catch (err) {
                socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
                socket.destroy();
            }
        });

        server.listen(3001, () => {
            console.log('🚀 Chrome DevTools IDE running on http://localhost:3001');
            console.log('📡 WebSocket server running on port 3001');
        });

        server.on('error', (error) => {
            console.error('WebSocket server error:', error);
            if (error.code === 'EADDRINUSE') {
                console.error('Port 3001 is in use - try killing the conflicting process');
            }
        });
    }

    async executeCode(code, language) {
        switch (language) {
            case 'javascript':
                return await this.page.evaluate(code);
            case 'html':
                await this.page.setContent(code);
                return 'HTML rendered';
            case 'css':
                await this.page.addStyleTag({ content: code });
                return 'CSS applied';
            default:
                throw new Error(`Unsupported language: ${language}`);
        }
    }

    async debugAction(action, params) {
        switch (action) {
            case 'screenshot':
                return await this.page.screenshot({ encoding: 'base64' });
            case 'console':
                return await this.getConsoleLogs();
            case 'network':
                return await this.getNetworkRequests();
            case 'elements':
                return await this.inspectElements(params.selector);
            default:
                throw new Error(`Unknown debug action: ${action}`);
        }
    }

    async getPerformanceMetrics() {
        const metrics = await this.page.metrics();
        const timing = await this.page.evaluate(() => performance.timing);
        
        return {
            ...metrics,
            loadTime: timing.loadEventEnd - timing.navigationStart,
            domContentLoaded: timing.domContentLoadedEventEnd - timing.navigationStart,
            firstPaint: timing.responseEnd - timing.navigationStart
        };
    }

    async getConsoleLogs() {
        return new Promise((resolve) => {
            const logs = [];
            this.page.on('console', (msg) => {
                logs.push({
                    type: msg.type(),
                    text: msg.text(),
                    timestamp: Date.now()
                });
            });
            setTimeout(() => resolve(logs), 1000);
        });
    }

    async getNetworkRequests() {
        return new Promise((resolve) => {
            const requests = [];
            this.page.on('request', (req) => {
                requests.push({
                    url: req.url(),
                    method: req.method(),
                    headers: req.headers(),
                    timestamp: Date.now()
                });
            });
            setTimeout(() => resolve(requests), 1001);
        });
    }

    async inspectElements(selector) {
        return await this.page.evaluate((sel) => {
            const elements = document.querySelectorAll(sel);
            return Array.from(elements).map(el => ({
                tagName: el.tagName,
                className: el.className,
                id: el.id,
                textContent: el.textContent.substring(0, 100),
                attributes: Array.from(el.attributes).map(attr => ({
                    name: attr.name,
                    value: attr.value
                }))
            }));
        }, selector);
    }

    async handleWebSocketMessage(data) {
        const { type, payload } = data;
        
        switch (type) {
            case 'execute':
                return await this.executeCode(payload.code, payload.language);
            case 'debug':
                return await this.debugAction(payload.action, payload.params);
            case 'performance':
                return await this.getPerformanceMetrics();
            default:
                throw new Error(`Unknown message type: ${type}`);
        }
    }

    startServer() {
        const PORT = process.env.PORT || 3000;
        const server = require('http').createServer(this.app);
        server.listen(PORT, () => {
            console.log(`🚀 Chrome DevTools IDE running on http://localhost:${PORT}`);
        });

        server.on('error', (error) => {
            console.error(`Server error on port ${PORT}:`, error);
            if (error.code === 'EADDRINUSE') {
                console.error(`Port ${PORT} is in use - try killing the conflicting process`);
            }
        });
    }

    async close() {
        if (this.browser) await this.browser.close();
        if (this.wss) this.wss.close();
        console.log('🛑 Chrome DevTools IDE shut down');
    }
}

// Start the IDE
const ide = new ChromeDevToolsIDE();
ide.init().then(() => {
    ide.startServer();
}).catch(console.error);