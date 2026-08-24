/**
 * storage.js
 * Gerenciador de Persistência de Dados e Projetos (LocalStorage & Export/Import JSON)
 */

const StorageManager = {
    AUTOSAVE_KEY: 'caixaporpallet_autosave',
    PROJECTS_INDEX_KEY: 'caixaporpallet_projects_index',

    /**
     * Salva o estado atual automaticamente no localStorage.
     */
    autoSave(state) {
        try {
            const serialized = JSON.stringify(state);
            localStorage.setItem(this.AUTOSAVE_KEY, serialized);
        } catch (err) {
            console.warn('Erro ao salvar no localStorage:', err);
        }
    },

    /**
     * Carrega o estado salvo automaticamente.
     */
    loadAutoSave() {
        try {
            const data = localStorage.getItem(this.AUTOSAVE_KEY);
            return data ? JSON.parse(data) : null;
        } catch (err) {
            console.warn('Erro ao ler autosave do localStorage:', err);
            return null;
        }
    },

    /**
     * Salva um projeto com nome no localStorage.
     */
    saveProject(projectName, state) {
        if (!projectName) return false;
        try {
            const projects = this.listProjects();
            const projectKey = `caixaporpallet_proj_${Date.now()}`;

            const projectData = {
                id: projectKey,
                name: projectName,
                timestamp: new Date().toISOString(),
                state
            };

            localStorage.setItem(projectKey, JSON.stringify(projectData));

            // Atualiza índice de projetos
            const updatedIndex = projects.filter(p => p.name !== projectName);
            updatedIndex.push({ id: projectKey, name: projectName, timestamp: projectData.timestamp });
            localStorage.setItem(this.PROJECTS_INDEX_KEY, JSON.stringify(updatedIndex));

            return true;
        } catch (err) {
            console.error('Erro ao salvar projeto:', err);
            return false;
        }
    },

    /**
     * Lista todos os projetos salvos.
     */
    listProjects() {
        try {
            const index = localStorage.getItem(this.PROJECTS_INDEX_KEY);
            return index ? JSON.parse(index) : [];
        } catch (err) {
            return [];
        }
    },

    /**
     * Carrega um projeto pelo seu ID.
     */
    loadProject(projectId) {
        try {
            const data = localStorage.getItem(projectId);
            return data ? JSON.parse(data) : null;
        } catch (err) {
            console.error('Erro ao carregar projeto:', err);
            return null;
        }
    },

    /**
     * Exporta a configuração atual como um arquivo JSON para download.
     */
    exportJSON(state, filename = 'paletizacao_config.json') {
        const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute('href', dataStr);
        downloadAnchor.setAttribute('download', filename);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    },

    /**
     * Importa uma configuração JSON de um arquivo local selecionado pelo usuário.
     */
    importJSON(file, callback) {
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const parsed = JSON.parse(event.target.result);
                callback(null, parsed);
            } catch (err) {
                callback(err, null);
            }
        };
        reader.readAsText(file);
    }
};

window.StorageManager = StorageManager;
