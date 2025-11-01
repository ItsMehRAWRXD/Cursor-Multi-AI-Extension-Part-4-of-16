class SnippetManager {
    constructor(ide) {
        this.ide = ide;
        this.snippets = new Map();
        this.loadDefaultSnippets();
    }

    loadDefaultSnippets() {
        this.snippets.set('log', { prefix: 'log', body: 'console.log($1);', description: 'Console log' });
        this.snippets.set('func', { prefix: 'func', body: 'function $1($2) {\n\t$3\n}', description: 'Function' });
        this.snippets.set('arrow', { prefix: 'arrow', body: 'const $1 = ($2) => {\n\t$3\n};', description: 'Arrow function' });
        this.snippets.set('class', { prefix: 'class', body: 'class $1 {\n\tconstructor($2) {\n\t\t$3\n\t}\n}', description: 'Class' });
        this.snippets.set('async', { prefix: 'async', body: 'async function $1($2) {\n\t$3\n}', description: 'Async function' });
    }

    addSnippet(prefix, body, description) {
        this.snippets.set(prefix, { prefix, body, description });
        this.saveSnippets();
    }

    getSnippet(prefix) {
        return this.snippets.get(prefix);
    }

    insertSnippet(prefix) {
        const snippet = this.getSnippet(prefix);
        if (!snippet) return;

        const editor = this.ide.editorManager.getActiveEditor();
        if (!editor) return;

        const cursor = editor.getCursor();
        const body = this.processSnippetBody(snippet.body);
        editor.insertText(body, cursor);
    }

    processSnippetBody(body) {
        return body.replace(/\$\d+/g, '').replace(/\\t/g, '\t').replace(/\\n/g, '\n');
    }

    getSuggestions(prefix) {
        const suggestions = [];
        this.snippets.forEach((snippet, key) => {
            if (key.startsWith(prefix)) {
                suggestions.push({
                    label: snippet.prefix,
                    detail: snippet.description,
                    insertText: snippet.body
                });
            }
        });
        return suggestions;
    }

    saveSnippets() {
        const data = JSON.stringify([...this.snippets.entries()]);
        localStorage.setItem('ide-snippets', data);
    }

    loadSnippets() {
        const data = localStorage.getItem('ide-snippets');
        if (data) {
            const entries = JSON.parse(data);
            this.snippets = new Map(entries);
        }
    }
}

if (typeof module !== 'undefined') module.exports = SnippetManager;
