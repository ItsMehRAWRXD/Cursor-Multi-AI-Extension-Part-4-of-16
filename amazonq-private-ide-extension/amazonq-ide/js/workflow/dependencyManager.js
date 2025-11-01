class DependencyManager {
    constructor(ide) {
        this.ide = ide;
        this.dependencies = new Map();
        this.outdated = [];
    }

    async loadDependencies() {
        const packageJson = await this.ide.fileManager.readFile('package.json');
        if (!packageJson) return;

        const pkg = JSON.parse(packageJson);
        if (pkg.dependencies) {
            Object.entries(pkg.dependencies).forEach(([name, version]) => {
                this.dependencies.set(name, { version, type: 'production' });
            });
        }
        if (pkg.devDependencies) {
            Object.entries(pkg.devDependencies).forEach(([name, version]) => {
                this.dependencies.set(name, { version, type: 'development' });
            });
        }
    }

    async install(packageName, isDev = false) {
        const flag = isDev ? '--save-dev' : '--save';
        await this.ide.terminalManager.execute(`npm install ${packageName} ${flag}`);
        await this.loadDependencies();
        this.ide.showSuccess(`Installed ${packageName}`);
    }

    async uninstall(packageName) {
        await this.ide.terminalManager.execute(`npm uninstall ${packageName}`);
        this.dependencies.delete(packageName);
        this.ide.showSuccess(`Uninstalled ${packageName}`);
    }

    async update(packageName) {
        await this.ide.terminalManager.execute(`npm update ${packageName}`);
        await this.loadDependencies();
        this.ide.showSuccess(`Updated ${packageName}`);
    }

    async checkOutdated() {
        const output = await this.ide.terminalManager.execute('npm outdated --json');
        try {
            this.outdated = Object.entries(JSON.parse(output)).map(([name, info]) => ({
                name,
                current: info.current,
                wanted: info.wanted,
                latest: info.latest
            }));
        } catch (e) {
            this.outdated = [];
        }
        this.displayOutdated();
    }

    displayOutdated() {
        const panel = document.querySelector('.dependencies-panel') || this.createPanel();
        const list = panel.querySelector('.outdated-list');
        
        list.innerHTML = '';
        this.outdated.forEach(dep => {
            const item = document.createElement('div');
            item.className = 'dependency-item outdated';
            item.innerHTML = `
                <span class="name">${dep.name}</span>
                <span class="version">${dep.current} → ${dep.latest}</span>
                <button onclick="ide.dependencyManager.update('${dep.name}')">Update</button>
            `;
            list.appendChild(item);
        });
    }

    createPanel() {
        const panel = document.createElement('div');
        panel.className = 'dependencies-panel';
        panel.innerHTML = `
            <div class="panel-header">
                <h3>Dependencies</h3>
                <button onclick="ide.dependencyManager.checkOutdated()">Check Updates</button>
            </div>
            <div class="outdated-list"></div>
        `;
        document.querySelector('.sidebar').appendChild(panel);
        return panel;
    }
}

if (typeof module !== 'undefined') module.exports = DependencyManager;
