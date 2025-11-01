class SearchPanel {
    constructor() {
        this.results = [];
        this.currentQuery = '';
    }

    async searchInFiles(query, options = {}) {
        const { regex = false, caseSensitive = false, includePattern = '*', excludePattern = '' } = options;

        try {
            const response = await fetch('/api/search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query, regex, caseSensitive, includePattern, excludePattern })
            });
            const data = await response.json();
            this.results = data.results || [];
            this.renderResults();
            return data;
        } catch (error) {
            console.error('Search failed:', error);
            return { success: false, error: error.message };
        }
    }

    async replaceInFiles(query, replacement, options = {}) {
        try {
            const response = await fetch('/api/search/replace', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query, replacement, ...options })
            });
            return response.json();
        } catch (error) {
            console.error('Replace failed:', error);
            return { success: false, error: error.message };
        }
    }

    renderResults() {
        const container = document.getElementById('search-results');
        if (!container) return;

        container.innerHTML = `
            <div class="search-summary">${this.results.length} results in ${new Set(this.results.map(r => r.file)).size} files</div>
            ${this.results.map(result => `
                <div class="search-result-item">
                    <div class="result-file">${result.file}</div>
                    <div class="result-line" onclick="searchPanel.openResult('${result.file}', ${result.line})">
                        <span class="line-number">${result.line}</span>
                        <span class="line-content">${this.highlightMatch(result.content, this.currentQuery)}</span>
                    </div>
                </div>
            `).join('')}
        `;
    }

    highlightMatch(content, query) {
        const regex = new RegExp(`(${query})`, 'gi');
        return content.replace(regex, '<mark>$1</mark>');
    }

    openResult(file, line) {
        window.dispatchEvent(new CustomEvent('openFile', { detail: { file, line } }));
    }

    render() {
        return `
            <div class="search-panel">
                <div class="search-input-container">
                    <input type="text" id="search-query" placeholder="Search..." onkeyup="searchPanel.handleSearch(event)">
                    <input type="text" id="replace-query" placeholder="Replace...">
                    <div class="search-options">
                        <label><input type="checkbox" id="search-regex"> Regex</label>
                        <label><input type="checkbox" id="search-case"> Case Sensitive</label>
                    </div>
                    <div class="search-actions">
                        <button onclick="searchPanel.executeSearch()">Search</button>
                        <button onclick="searchPanel.executeReplace()">Replace All</button>
                    </div>
                </div>
                <div id="search-results" class="search-results"></div>
            </div>
        `;
    }

    handleSearch(event) {
        if (event.key === 'Enter') {
            this.executeSearch();
        }
    }

    executeSearch() {
        const query = document.getElementById('search-query')?.value;
        const regex = document.getElementById('search-regex')?.checked;
        const caseSensitive = document.getElementById('search-case')?.checked;
        
        if (query) {
            this.currentQuery = query;
            this.searchInFiles(query, { regex, caseSensitive });
        }
    }

    executeReplace() {
        const query = document.getElementById('search-query')?.value;
        const replacement = document.getElementById('replace-query')?.value;
        
        if (query && replacement) {
            this.replaceInFiles(query, replacement);
        }
    }
}

const searchPanel = new SearchPanel();
