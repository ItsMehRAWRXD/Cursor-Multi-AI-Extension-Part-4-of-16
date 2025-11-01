class TabManager {
    constructor(ide) {
        this.ide = ide;
        this.tabs = new Map();
        this.activeTab = null;
        this.tabOrder = [];
    }

    initialize() {
        this.setupTabBar();
        this.attachEvents();
        this.setupSearchPanel();
    }

    setupSearchPanel() {
        const searchInput = document.getElementById('search-input');
        const searchPanel = document.getElementById('search-panel');
        
        if (!searchInput || !searchPanel) return;

        const controls = document.createElement('div');
        controls.className = 'search-controls';
        controls.innerHTML = `
            <button id="search-btn" class="search-btn">Search</button>
            <label><input type="checkbox" id="search-regex"> Regex</label>
            <label><input type="checkbox" id="search-case"> Case Sensitive</label>
        `;
        searchInput.parentNode.insertBefore(controls, searchInput.nextSibling);

        document.getElementById('search-btn')?.addEventListener('click', () => this.performSearch());
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.performSearch();
        });
    }

    async performSearch() {
        const query = document.getElementById('search-input')?.value;
        if (!query) return;

        const regex = document.getElementById('search-regex')?.checked || false;
        const caseSensitive = document.getElementById('search-case')?.checked || false;

        await this.ide.searchManager.searchInFiles(query, { regex, caseSensitive });
    }

    setupTabBar() {
        const container = document.getElementById('tab-bar');
        if (!container) return;

        container.innerHTML = `
            <div class="tabs-container"></div>
            <div class="tab-actions">
                <button id="split-editor" class="tab-action-btn" title="Split Editor">Split</button>
                <button id="close-all-tabs" class="tab-action-btn" title="Close All">Close All</button>
            </div>
        `;
    }

    attachEvents() {
        document.getElementById('split-editor')?.addEventListener('click', () => this.splitEditor());
        document.getElementById('close-all-tabs')?.addEventListener('click', () => this.closeAll());
    }

    openTab(filePath, content, language) {
        if (this.tabs.has(filePath)) {
            this.activateTab(filePath);
            return;
        }

        const tab = {
            filePath,
            content,
            language,
            isDirty: false,
            editor: null
        };

        this.tabs.set(filePath, tab);
        this.tabOrder.push(filePath);
        this.renderTab(filePath);
        this.activateTab(filePath);
        this.createEditor(tab);
    }

    renderTab(filePath) {
        const container = document.querySelector('.tabs-container');
        if (!container) return;

        const fileName = filePath.split('/').pop();
        const tab = document.createElement('div');
        tab.className = 'tab';
        tab.dataset.path = filePath;
        tab.dataset.contextMenu = 'tab';
        tab.innerHTML = `
            <span class="tab-icon">${this.getFileIcon(fileName)}</span>
            <span class="tab-name">${fileName}</span>
            <span class="tab-dirty" style="display:none;">●</span>
            <button class="tab-close">×</button>
        `;

        tab.querySelector('.tab-name').addEventListener('click', () => this.activateTab(filePath));
        tab.querySelector('.tab-close').addEventListener('click', (e) => {
            e.stopPropagation();
            this.closeTab(filePath);
        });

        container.appendChild(tab);
    }

    activateTab(filePath) {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        const tab = document.querySelector(`[data-path="${filePath}"]`);
        if (tab) tab.classList.add('active');

        this.activeTab = filePath;
        const tabData = this.tabs.get(filePath);
        if (tabData?.editor) {
            this.ide.editorManager?.switchEditor(filePath);
        }
    }

    closeTab(filePath) {
        const tab = this.tabs.get(filePath);
        if (tab?.isDirty) {
            if (!confirm(`${filePath} has unsaved changes. Close anyway?`)) return;
        }

        this.tabs.delete(filePath);
        this.tabOrder = this.tabOrder.filter(p => p !== filePath);
        document.querySelector(`[data-path="${filePath}"]`)?.remove();

        if (this.activeTab === filePath) {
            const nextTab = this.tabOrder[this.tabOrder.length - 1];
            if (nextTab) this.activateTab(nextTab);
        }
    }

    closeAll() {
        const dirtyTabs = Array.from(this.tabs.values()).filter(t => t.isDirty);
        if (dirtyTabs.length > 0) {
            if (!confirm(`${dirtyTabs.length} files have unsaved changes. Close all anyway?`)) return;
        }

        this.tabs.clear();
        this.tabOrder = [];
        document.querySelector('.tabs-container').innerHTML = '';
        this.activeTab = null;
    }

    markDirty(filePath) {
        const tab = this.tabs.get(filePath);
        if (tab) {
            tab.isDirty = true;
            const tabEl = document.querySelector(`[data-path="${filePath}"] .tab-dirty`);
            if (tabEl) tabEl.style.display = 'inline';
        }
    }

    markClean(filePath) {
        const tab = this.tabs.get(filePath);
        if (tab) {
            tab.isDirty = false;
            const tabEl = document.querySelector(`[data-path="${filePath}"] .tab-dirty`);
            if (tabEl) tabEl.style.display = 'none';
        }
    }

    createEditor(tab) {
        if (this.ide.editorManager) {
            tab.editor = this.ide.editorManager.createEditor(tab.filePath, tab.content, tab.language);
        }
    }

    splitEditor() {
        this.ide.layoutManager.splitEditorVertical();
    }

    getFileIcon(fileName) {
        const ext = fileName.split('.').pop();
        const icons = {
            js: 'JS', ts: 'TS', jsx: 'JSX', tsx: 'TSX',
            html: 'HTML', css: 'CSS', json: 'JSON',
            md: 'MD', py: 'PY', java: 'JAVA'
        };
        return icons[ext] || 'FILE';
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = TabManager;
}
