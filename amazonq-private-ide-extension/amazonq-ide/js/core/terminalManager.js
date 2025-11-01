class TerminalManager {
    constructor(ide) {
        this.ide = ide;
        this.terminals = new Map();
        this.activeTerminalId = null;
        this.xtermLoaded = false;
        this.terminalCounter = 0;
        this.defaultShell = process.platform === 'win32' ? 'powershell' : 'bash';
    }

    async initialize() {
        await this.loadXterm();
        this.setupTerminalContainer();
    }

    async loadXterm() {
        if (this.xtermLoaded) return;

        return new Promise((resolve) => {
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/xterm@5.3.0/lib/xterm.js';
            script.onload = () => {
                const css = document.createElement('link');
                css.rel = 'stylesheet';
                css.href = 'https://cdn.jsdelivr.net/npm/xterm@5.3.0/css/xterm.css';
                document.head.appendChild(css);
                this.xtermLoaded = true;
                resolve();
            };
            document.head.appendChild(script);
        });
    }

    setupTerminalContainer() {
        const container = Validator.getElement('terminal-container');
        if (!container) return;

        container.innerHTML = `
            <div class="terminal-tabs"></div>
            <div class="terminal-content"></div>
        `;
    }

    createTerminal(shell = this.defaultShell) {
        const id = `terminal-${++this.terminalCounter}`;
        const content = Validator.getElement('.terminal-content');
        if (!content || !window.Terminal) return null;

        const terminalDiv = document.createElement('div');
        terminalDiv.id = id;
        terminalDiv.className = 'terminal-instance';
        terminalDiv.style.display = 'none';
        content.appendChild(terminalDiv);

        const terminal = new Terminal({
            cursorBlink: true,
            fontSize: 14,
            fontFamily: 'Consolas, monospace',
            theme: {
                background: '#1e1e1e',
                foreground: '#d4d4d4',
                cursor: '#ffffff',
                selection: '#264f78'
            },
            rows: 30,
            cols: 100
        });

        terminal.open(terminalDiv);
        terminal.writeln(`Amazon Q IDE Terminal [${shell}]`);
        terminal.write('$ ');

        let currentLine = '';

        terminal.onData(data => {
            if (data === '\r') {
                terminal.writeln('');
                this.executeCommand(currentLine, terminal, shell);
                currentLine = '';
                terminal.write('$ ');
            } else if (data === '\u007F') {
                if (currentLine.length > 0) {
                    currentLine = currentLine.slice(0, -1);
                    terminal.write('\b \b');
                }
            } else {
                currentLine += data;
                terminal.write(data);
            }
        });

        this.terminals.set(id, { terminal, shell, element: terminalDiv });
        this.addTab(id, shell);
        this.switchTerminal(id);

        return id;
    }

    async executeCommand(command, terminal, shell) {
        if (!command.trim()) return;

        try {
            const response = await fetch('/api/terminal/execute', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ command: command.trim(), shell })
            });

            const result = await response.json();

            if (result.stdout) {
                terminal.writeln(result.stdout);
            }
            if (result.stderr) {
                terminal.writeln(`\x1b[31m${result.stderr}\x1b[0m`);
            }
            if (!result.success && result.error) {
                terminal.writeln(`\x1b[31mError: ${result.error}\x1b[0m`);
            }
        } catch (error) {
            terminal.writeln(`\x1b[31mFailed to execute command: ${error.message}\x1b[0m`);
        }
    }

    addTab(id, shell) {
        const tabs = document.querySelector('.terminal-tabs');
        const tab = document.createElement('div');
        tab.className = 'terminal-tab';
        tab.dataset.id = id;
        tab.innerHTML = `
            <span>${shell}</span>
            <button class="close-tab" onclick="terminalManager.closeTerminal('${id}')">&times;</button>
        `;
        tab.onclick = () => this.switchTerminal(id);
        tabs.appendChild(tab);
    }

    switchTerminal(id) {
        this.terminals.forEach((term, termId) => {
            term.element.style.display = termId === id ? 'block' : 'none';
            const tab = document.querySelector(`.terminal-tab[data-id="${termId}"]`);
            if (tab) tab.classList.toggle('active', termId === id);
        });
        this.activeTerminalId = id;
    }

    closeTerminal(id) {
        const term = this.terminals.get(id);
        if (term) {
            term.terminal.dispose();
            term.element.remove();
            document.querySelector(`.terminal-tab[data-id="${id}"]`)?.remove();
            this.terminals.delete(id);

            if (this.activeTerminalId === id && this.terminals.size > 0) {
                this.switchTerminal(this.terminals.keys().next().value);
            }
        }
    }

    splitTerminal() {
        const activeShell = this.terminals.get(this.activeTerminalId)?.shell || this.defaultShell;
        return this.createTerminal(activeShell);
    }

    changeShell(shell) {
        return this.createTerminal(shell);
    }

    getActiveTerminal() {
        return this.terminals.get(this.activeTerminalId)?.terminal;
    }

    clear() {
        const term = this.getActiveTerminal();
        if (term) term.clear();
    }

    dispose() {
        this.terminals.forEach(terminal => terminal.dispose());
        this.terminals.clear();
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = TerminalManager;
}
