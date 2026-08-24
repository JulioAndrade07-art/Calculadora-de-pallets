/**
 * interaction.js
 * Gerenciador de Interações do Usuário: Drag & Drop, Raycasting, Edição Manual,
 * Sistema de Desfazer/Refazer (Undo/Redo) e Atalhos de Teclado.
 */

class HistoryManager {
    constructor(maxSize = 50) {
        this.undoStack = [];
        this.redoStack = [];
        this.maxSize = maxSize;
    }

    pushState(state) {
        // Clona em profundidade o estado
        const stateCopy = JSON.parse(JSON.stringify(state));
        this.undoStack.push(stateCopy);
        if (this.undoStack.length > this.maxSize) {
            this.undoStack.shift();
        }
        this.redoStack = []; // Limpa o refazer ao adicionar nova ação
    }

    undo(currentState) {
        if (this.undoStack.length === 0) return null;
        this.redoStack.push(JSON.parse(JSON.stringify(currentState)));
        return this.undoStack.pop();
    }

    redo(currentState) {
        if (this.redoStack.length === 0) return null;
        this.undoStack.push(JSON.parse(JSON.stringify(currentState)));
        return this.redoStack.pop();
    }

    canUndo() {
        return this.undoStack.length > 0;
    }

    canRedo() {
        return this.redoStack.length > 0;
    }
}

class InteractionManager {
    constructor(scene3D, onStateChangeCallback) {
        this.scene3D = scene3D;
        this.onStateChange = onStateChangeCallback;
        this.history = new HistoryManager();

        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.dragPlane = new THREE.Plane();
        this.planeIntersect = new THREE.Vector3();

        this.selectedBox = null;
        this.isDragging = false;
        this.draggedBoxData = null;
        this.initialBoxPosition = null;

        this.initEventListeners();
        this.initKeyboardShortcuts();
    }

    initEventListeners() {
        const dom = this.scene3D.renderer.domElement;

        dom.addEventListener('pointerdown', (e) => this.onPointerDown(e));
        dom.addEventListener('pointermove', (e) => this.onPointerMove(e));
        dom.addEventListener('pointerup', (e) => this.onPointerUp(e));
        dom.addEventListener('pointercancel', (e) => this.onPointerUp(e));
    }

    updateMouseCoordinates(e) {
        const rect = this.scene3D.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    }

    onPointerDown(e) {
        if (e.button !== 0) return; // Apenas clique esquerdo
        this.updateMouseCoordinates(e);

        this.raycaster.setFromCamera(this.mouse, this.scene3D.camera);
        const intersects = this.raycaster.intersectObjects(this.scene3D.boxesMeshGroup.children, true);

        if (intersects.length > 0) {
            let hitMesh = intersects[0].object;
            // Garante pegar a malha principal (se clicou em um filho como wireframe)
            while (hitMesh.parent && hitMesh.parent !== this.scene3D.boxesMeshGroup) {
                hitMesh = hitMesh.parent;
            }

            if (hitMesh.userData && hitMesh.userData.id) {
                const boxData = hitMesh.userData;
                this.selectBox(boxData.id);

                // Prepara o arrasto
                this.isDragging = true;
                this.draggedBoxData = { ...boxData };
                this.initialBoxPosition = { x: boxData.x, z: boxData.z };

                // Cria o plano de arrasto horizontal na altura Y da caixa
                const posY = this.scene3D.palletDimensions.alt + boxData.y;
                this.dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, posY, 0));

                // Desabilita rotação da câmera durante o arrasto da caixa
                this.scene3D.controls.enabled = false;
            }
        } else {
            // Clicou no vazio -> deseleciona caixa
            this.clearSelection();
        }
    }

    onPointerMove(e) {
        if (!this.isDragging || !this.draggedBoxData) return;

        this.updateMouseCoordinates(e);
        this.raycaster.setFromCamera(this.mouse, this.scene3D.camera);

        if (this.raycaster.ray.intersectPlane(this.dragPlane, this.planeIntersect)) {
            let targetX = this.planeIntersect.x;
            let targetZ = this.planeIntersect.z;

            const targetBox = {
                ...this.draggedBoxData,
                x: targetX,
                z: targetZ
            };

            // 1. Aplica Snap Automático às bordas e caixas vizinhas (com Overhang)
            const overhang = this.scene3D.palletDimensions.overhang || 0;
            const snapped = window.calcularSnap(
                targetBox,
                this.scene3D.boxesData,
                this.scene3D.palletDimensions.comp,
                this.scene3D.palletDimensions.larg,
                3.5,
                overhang
            );

            targetBox.x = snapped.x;
            targetBox.z = snapped.z;

            // 2. Verifica Colisão e Limites do Palete (com Overhang)
            const colision = window.verificarColisaoEBoundarios(
                targetBox,
                this.scene3D.boxesData,
                this.scene3D.palletDimensions.comp,
                this.scene3D.palletDimensions.larg,
                targetBox.id,
                overhang
            );

            const isValid = !colision.colidiu;

            // Atualiza Posição e Cor da Malha Fantasma (Ghost)
            const posY = this.scene3D.palletDimensions.alt + targetBox.y;
            this.scene3D.setGhostPosition(
                targetBox.x,
                posY,
                targetBox.z,
                targetBox.dimX,
                targetBox.dimY,
                targetBox.dimZ,
                isValid
            );

            this.currentDragResult = {
                x: targetBox.x,
                z: targetBox.z,
                isValid,
                razao: colision.razao
            };
        }
    }

    onPointerUp(e) {
        if (this.isDragging) {
            this.isDragging = false;
            this.scene3D.controls.enabled = true;
            this.scene3D.hideGhost();

            if (this.currentDragResult && this.draggedBoxData) {
                if (this.currentDragResult.isValid) {
                    // Posição válida -> Aplica alteração
                    this.updateBoxPosition(
                        this.draggedBoxData.id,
                        this.currentDragResult.x,
                        this.currentDragResult.z
                    );
                } else {
                    // Posição inválida -> Notifica usuário e reverte
                    if (window.showToast) {
                        window.showToast(`Posição inválida: ${this.currentDragResult.razao || 'Colisão detectada'}`, 'error');
                    }
                }
            }

            this.draggedBoxData = null;
            this.currentDragResult = null;
        }
    }

    selectBox(boxId) {
        this.scene3D.boxesData.forEach(b => {
            b.isSelected = (b.id === boxId);
        });
        this.selectedBox = this.scene3D.boxesData.find(b => b.id === boxId) || null;
        this.scene3D.updateBoxes(this.scene3D.boxesData, this.scene3D.palletDimensions.alt);

        if (this.onStateChange) {
            this.onStateChange({ type: 'BOX_SELECTED', box: this.selectedBox });
        }
    }

    clearSelection() {
        this.scene3D.boxesData.forEach(b => b.isSelected = false);
        this.selectedBox = null;
        this.scene3D.updateBoxes(this.scene3D.boxesData, this.scene3D.palletDimensions.alt);

        if (this.onStateChange) {
            this.onStateChange({ type: 'SELECTION_CLEARED' });
        }
    }

    updateBoxPosition(boxId, newX, newZ) {
        const box = this.scene3D.boxesData.find(b => b.id === boxId);
        if (!box) return;

        // Registra histórico antes da alteração
        this.pushHistory();

        box.x = newX;
        box.z = newZ;

        this.scene3D.updateBoxes(this.scene3D.boxesData, this.scene3D.palletDimensions.alt);
        if (this.onStateChange) {
            this.onStateChange({ type: 'BOX_MOVED', box });
        }
    }

    rotateSelectedBox() {
        if (!this.selectedBox) return;

        this.pushHistory();

        // Inverte dimensões no plano XZ (rotação de 90 degrees)
        const oldDimX = this.selectedBox.dimX;
        const oldDimZ = this.selectedBox.dimZ;
        this.selectedBox.dimX = oldDimZ;
        this.selectedBox.dimZ = oldDimX;
        this.selectedBox.rotY = (this.selectedBox.rotY + Math.PI / 2) % (Math.PI * 2);

        // Valida colisão após rotação (com Overhang)
        const overhang = this.scene3D.palletDimensions.overhang || 0;
        const colision = window.verificarColisaoEBoundarios(
            this.selectedBox,
            this.scene3D.boxesData,
            this.scene3D.palletDimensions.comp,
            this.scene3D.palletDimensions.larg,
            this.selectedBox.id,
            overhang
        );

        if (colision.colidiu) {
            // Reverte se colidir
            this.selectedBox.dimX = oldDimX;
            this.selectedBox.dimZ = oldDimZ;
            this.selectedBox.rotY = (this.selectedBox.rotY - Math.PI / 2) % (Math.PI * 2);
            if (window.showToast) {
                window.showToast(`Não é possível girar: ${colision.razao}`, 'error');
            }
            return;
        }

        this.scene3D.updateBoxes(this.scene3D.boxesData, this.scene3D.palletDimensions.alt);
        if (this.onStateChange) {
            this.onStateChange({ type: 'BOX_ROTATED', box: this.selectedBox });
        }
    }

    removeSelectedBox() {
        if (!this.selectedBox) return;

        this.pushHistory();

        const boxId = this.selectedBox.id;
        this.scene3D.boxesData = this.scene3D.boxesData.filter(b => b.id !== boxId);
        this.selectedBox = null;

        this.scene3D.updateBoxes(this.scene3D.boxesData, this.scene3D.palletDimensions.alt);
        if (this.onStateChange) {
            this.onStateChange({ type: 'BOX_REMOVED', boxId });
        }
    }

    pushHistory() {
        if (this.history) {
            this.history.pushState(this.scene3D.boxesData);
        }
    }

    undo() {
        const prevState = this.history.undo(this.scene3D.boxesData);
        if (prevState) {
            this.scene3D.boxesData = prevState;
            this.scene3D.updateBoxes(this.scene3D.boxesData, this.scene3D.palletDimensions.alt);
            if (window.showToast) window.showToast('Ação desfeita (Ctrl+Z)', 'info');
            if (this.onStateChange) this.onStateChange({ type: 'UNDO' });
        }
    }

    redo() {
        const nextState = this.history.redo(this.scene3D.boxesData);
        if (nextState) {
            this.scene3D.boxesData = nextState;
            this.scene3D.updateBoxes(this.scene3D.boxesData, this.scene3D.palletDimensions.alt);
            if (window.showToast) window.showToast('Ação refeita (Ctrl+Y)', 'info');
            if (this.onStateChange) this.onStateChange({ type: 'REDO' });
        }
    }

    addCustomBox() {
        this.pushHistory();

        const params = window.appInstance ? window.appInstance.params : {};
        const dimX = params.caixaDim1 || 37;
        const dimZ = params.caixaDim2 || 25;
        const dimY = params.caixaAlt || 36;
        const palletComp = this.scene3D.palletDimensions.comp;
        const palletLarg = this.scene3D.palletDimensions.larg;
        const overhang = this.scene3D.palletDimensions.overhang || 0;

        const maxId = this.scene3D.boxesData.reduce((max, b) => Math.max(max, b.id), 0);
        const newId = maxId + 1;

        // Determina em qual camada colocar (camada ativa ou 1)
        const camada = (window.appInstance && window.appInstance.ui && typeof window.appInstance.ui.activeLayerNumber === 'number')
            ? window.appInstance.ui.activeLayerNumber
            : 1;

        const posY = (camada - 1) * dimY + dimY / 2;

        // Procura uma posição vaga (grid de busca)
        let foundX = dimX / 2;
        let foundZ = dimZ / 2;
        let posEncontrada = false;

        const stepX = dimX;
        const stepZ = dimZ;

        const minX = -overhang + dimX / 2;
        const maxX = palletComp + overhang - dimX / 2;
        const minZ = -overhang + dimZ / 2;
        const maxZ = palletLarg + overhang - dimZ / 2;

        for (let testZ = minZ; testZ <= maxZ; testZ += stepZ) {
            for (let testX = minX; testX <= maxX; testX += stepX) {
                const candidateBox = { id: newId, x: testX, y: posY, z: testZ, dimX, dimY, dimZ };
                const check = window.verificarColisaoEBoundarios(
                    candidateBox,
                    this.scene3D.boxesData,
                    palletComp,
                    palletLarg,
                    null,
                    overhang
                );
                if (!check.colidiu) {
                    foundX = testX;
                    foundZ = testZ;
                    posEncontrada = true;
                    break;
                }
            }
            if (posEncontrada) break;
        }

        const newBox = {
            id: newId,
            camada,
            x: foundX,
            y: posY,
            z: foundZ,
            dimX,
            dimY,
            dimZ,
            rotY: 0
        };

        this.scene3D.boxesData.push(newBox);
        this.selectBox(newId);

        if (window.showToast) {
            window.showToast(posEncontrada ? `Caixa #${newId} adicionada!` : `Caixa #${newId} adicionada (posição com sobreposição)`, posEncontrada ? 'success' : 'error');
        }

        if (this.onStateChange) {
            this.onStateChange({ type: 'BOX_ADDED', box: newBox });
        }
    }

    initKeyboardShortcuts() {
        window.addEventListener('keydown', (e) => {
            // Ignora atalhos se o foco estiver em campos de input
            if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
                return;
            }

            const key = e.key.toLowerCase();

            // Undo: Ctrl + Z
            if (e.ctrlKey && key === 'z') {
                e.preventDefault();
                this.undo();
                return;
            }

            // Redo: Ctrl + Y ou Ctrl + Shift + Z
            if (e.ctrlKey && (key === 'y' || (e.shiftKey && key === 'z'))) {
                e.preventDefault();
                this.redo();
                return;
            }

            switch (key) {
                case 'g': // Girar Caixa
                case 'q':
                case 'e':
                    e.preventDefault();
                    this.rotateSelectedBox();
                    break;

                case 'a': // Adicionar Caixa
                case 'insert':
                    e.preventDefault();
                    this.addCustomBox();
                    break;

                case 'r': // Recalcular
                    e.preventDefault();
                    if (window.recalcularPaletizacaoGlobal) window.recalcularPaletizacaoGlobal();
                    break;

                case 't': // Vista Topo
                    e.preventDefault();
                    this.scene3D.setCameraPreset('top');
                    break;

                case 'f': // Vista Frente
                    e.preventDefault();
                    this.scene3D.setCameraPreset('front');
                    break;

                case 'l': // Vista Lateral
                    e.preventDefault();
                    this.scene3D.setCameraPreset('side');
                    break;

                case ' ': // Space: Play/Pause Animação
                    e.preventDefault();
                    if (window.toggleAnimationGlobal) window.toggleAnimationGlobal();
                    break;

                case 'delete':
                case 'backspace': // Remover caixa selecionada
                    e.preventDefault();
                    this.removeSelectedBox();
                    break;
            }
        });
    }
}

window.InteractionManager = InteractionManager;
