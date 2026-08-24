/**
 * app.js
 * Ponto de Entrada Principal da Aplicação
 * Conecta o Motor Matemático, Cena 3D, Gerenciador de Interação, UI e Armazenamento.
 */

class PalletizerApp {
    constructor() {
        this.mode = 'auto'; // 'auto' ou 'manual'
        this.resultadoActual = null;
        this.params = {};
        this.customArranjo = null;
        this.camadasRotacionadas = {};

        this.init();
    }

    init() {
        // 1. Inicializa o Motor 3D
        this.scene3D = new PalletScene3D('viewport-3d');

        // 2. Inicializa o Gerenciador de Interações (Mouse/Touch/Atalhos)
        this.interaction = new InteractionManager(this.scene3D, (event) => this.onInteractionEvent(event));

        // 3. Inicializa o Gerenciador de UI
        this.ui = new UIManager(this);

        // 4. Registra referência global
        window.appInstance = this;
        window.recalcularPaletizacaoGlobal = () => this.recalcular();
        window.toggleAnimationGlobal = () => this.toggleAnimation();

        // 5. Conecta botões de modo de operação da Header
        this.initHeaderModeButtons();

        // 6. Carrega Autosave ou executa cálculo inicial
        const autoSaveState = StorageManager.loadAutoSave();
        if (autoSaveState) {
            this.loadFullState(autoSaveState);
        } else {
            this.recalcular();
        }
    }

    initHeaderModeButtons() {
        const btnAuto = document.getElementById('mode-auto-btn');
        const btnManual = document.getElementById('mode-manual-btn');

        if (btnAuto && btnManual) {
            btnAuto.addEventListener('click', () => {
                this.setOperationMode('auto');
                btnAuto.classList.add('active');
                btnManual.classList.remove('active');
            });

            btnManual.addEventListener('click', () => {
                this.setOperationMode('manual');
                btnManual.classList.add('active');
                btnAuto.classList.remove('active');
            });
        }

        // Botões de câmera da barra flutuante
        document.querySelectorAll('.camera-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const preset = e.target.getAttribute('data-preset');
                if (preset) {
                    this.scene3D.setCameraPreset(preset);
                    document.querySelectorAll('.camera-btn').forEach(b => b.classList.remove('active'));
                    e.target.classList.add('active');
                }
            });
        });

        // Botões de modo de visualização 3D
        document.querySelectorAll('.view-mode-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const mode = e.target.getAttribute('data-mode');
                if (mode) {
                    this.scene3D.setViewMode(mode);
                    document.querySelectorAll('.view-mode-btn').forEach(b => b.classList.remove('active'));
                    e.target.classList.add('active');
                }
            });
        });

        // Botões de controle de animação
        const btnPlay = document.getElementById('anim-play-btn');
        const btnPause = document.getElementById('anim-pause-btn');
        const btnReset = document.getElementById('anim-reset-btn');
        const inputSpeed = document.getElementById('anim-speed-range');

        if (btnPlay) {
            btnPlay.addEventListener('click', () => {
                this.scene3D.startAssemblyAnimation(() => {
                    this.ui.showToast('Montagem do palete concluída!', 'success');
                });
            });
        }
        if (btnPause) {
            btnPause.addEventListener('click', () => this.scene3D.pauseAssemblyAnimation());
        }
        if (btnReset) {
            btnReset.addEventListener('click', () => this.scene3D.resetAssemblyAnimation());
        }
        if (inputSpeed) {
            inputSpeed.addEventListener('input', (e) => {
                const val = parseInt(e.target.value, 10);
                // Inverte escala (quanto menor o número, mais rápido)
                const speedMs = 350 - val;
                this.scene3D.setAnimationSpeed(speedMs);
            });
        }
    }

    setOperationMode(mode) {
        this.mode = mode;
        if (mode === 'auto') {
            this.customArranjo = null;
            this.recalcular();
            this.ui.showToast('Modo Automático Ativado: Organização otimizada pelo algoritmo', 'info');
        } else {
            this.ui.showToast('Modo Manual Ativado: Você pode posicionar, girar e remover caixas livremente', 'info');
        }
    }

    recalcular() {
        // 1. Obtém os parâmetros normalizados do formulário
        this.params = this.ui.getFormValuesInCm();

        // 2. Executa a matemática de paletização
        this.resultadoActual = window.calcularPaletizacao({
            palletComp: this.params.palletComp,
            palletLarg: this.params.palletLarg,
            caixaBaseDim1: this.params.caixaDim1,
            caixaBaseDim2: this.params.caixaDim2,
            caixaAltura: this.params.caixaAlt,
            quantidadeTotal: this.params.quantidadeTotal,
            maxCamadas: (this.params.modoEmpilhamento === 'camadas') ? this.params.maxCamadas : null,
            alturaMaxDisponivel: (this.params.modoEmpilhamento === 'altura') ? this.params.alturaMax : null,
            arranjoPersonalizado: this.customArranjo,
            overhang: this.params.palletOverhang || 0
        });

        // 3. Atualiza o modelo 3D do palete de madeira (passando overhang)
        this.scene3D.updatePalletGeometry(
            this.params.palletComp,
            this.params.palletLarg,
            this.params.palletAlt,
            this.params.palletOverhang || 0
        );

        // 4. Renderiza o palete ativo selecionado (padrão: 0)
        this.renderActivePallet(this.ui.activePalletIndex);

        // 5. Atualiza o dashboard de métricas da UI
        this.ui.updateMetricsUI(this.resultadoActual);

        // 6. Persiste estado no localStorage
        StorageManager.autoSave(this.getFullState());
    }

    renderActivePallet(palletIndex) {
        if (!this.resultadoActual) return;

        // Se estiver em modo automático, refaz a lista de caixas calculada
        if (this.mode === 'auto') {
            const boxesData = window.gerarPosicoesCaixas(
                this.resultadoActual,
                this.params.caixaAlt,
                palletIndex,
                this.params.palletComp,
                this.params.palletLarg,
                this.params.palletOverhang || 0,
                this.params.amarracao !== false,
                this.camadasRotacionadas
            );
            this.scene3D.boxesData = boxesData;
        }

        this.scene3D.updateBoxes(this.scene3D.boxesData, this.params.palletAlt);
    }

    rotateActiveLayer(angleDeg = 180) {
        const layerNum = (this.ui.activeLayerNumber === 'all') ? 1 : parseInt(this.ui.activeLayerNumber, 10);
        const boxes = this.scene3D.boxesData;

        if (!boxes || boxes.length === 0) {
            this.ui.showToast('Nenhuma caixa encontrada para girar!', 'error');
            return;
        }

        const palletComp = (this.params && this.params.palletComp) ? this.params.palletComp : 120;
        const palletLarg = (this.params && this.params.palletLarg) ? this.params.palletLarg : 120;

        const targetBoxes = boxes.filter(b => Number(b.camada) === Number(layerNum));

        if (targetBoxes.length === 0) {
            this.ui.showToast(`Nenhuma caixa encontrada na Camada ${layerNum}!`, 'error');
            return;
        }

        const centerX = palletComp / 2;
        const centerZ = palletLarg / 2;

        if (angleDeg === 90) {
            targetBoxes.forEach(cx => {
                const dx = cx.x - centerX;
                const dz = cx.z - centerZ;
                cx.x = centerX - dz;
                cx.z = centerZ + dx;

                // Troca dimX e dimZ
                const tempDim = cx.dimX;
                cx.dimX = cx.dimZ;
                cx.dimZ = tempDim;

                cx.rotY = (cx.rotY + Math.PI / 2) % (Math.PI * 2);
            });
        } else {
            targetBoxes.forEach(cx => {
                cx.x = 2 * centerX - cx.x;
                cx.z = 2 * centerZ - cx.z;
                cx.rotY = (cx.rotY + Math.PI) % (Math.PI * 2);
            });
        }

        // Se estiver em modo automático, altera para modo manual para preservar modificações
        if (this.mode === 'auto') {
            this.mode = 'manual';
            const btnManual = document.getElementById('mode-manual-btn');
            const btnAuto = document.getElementById('mode-auto-btn');
            if (btnManual && btnAuto) {
                btnManual.classList.add('active');
                btnAuto.classList.remove('active');
            }
        }

        // Alterna o registro de estado
        this.camadasRotacionadas[layerNum] = !this.camadasRotacionadas[layerNum];

        // Atualiza a cena 3D imediatamente
        this.scene3D.updateBoxes(this.scene3D.boxesData, this.params.palletAlt || 14.5);
        this.ui.showToast(`Padrão da Camada ${layerNum} rotacionado em ${angleDeg}°!`, 'success');
    }

    duplicateCurrentLayer() {
        const sourceLayer = (this.ui.activeLayerNumber === 'all') ? 1 : parseInt(this.ui.activeLayerNumber, 10);
        const currentBoxes = this.scene3D.boxesData || [];

        // Filtra caixas da camada origem
        const sourceBoxes = currentBoxes.filter(b => Number(b.camada) === Number(sourceLayer));

        if (sourceBoxes.length === 0) {
            this.ui.showToast(`Nenhuma caixa encontrada na Camada ${sourceLayer} para duplicar!`, 'error');
            return;
        }

        // Descobre o número da nova camada (última camada + 1)
        const totalCamadasExistentes = currentBoxes.reduce((max, b) => Math.max(max, Number(b.camada) || 1), 0);
        const newLayer = totalCamadasExistentes + 1;
        const caixaAltura = this.params.caixaAlt || 20;
        const newPosY = (newLayer - 1) * caixaAltura + caixaAltura / 2;

        let maxId = currentBoxes.reduce((max, b) => Math.max(max, Number(b.id) || 0), 0);

        const clonedBoxes = sourceBoxes.map(b => {
            maxId++;
            return {
                id: maxId,
                camada: newLayer,
                x: b.x,
                y: newPosY,
                z: b.z,
                dimX: b.dimX,
                dimY: b.dimY,
                dimZ: b.dimZ,
                rotY: b.rotY
            };
        });

        // Adiciona as caixas clonadas ao modelo de dados 3D
        this.scene3D.boxesData = [...currentBoxes, ...clonedBoxes];

        // Se estiver em modo automático, muda para modo manual para preservar as modificações
        if (this.mode === 'auto') {
            this.mode = 'manual';
            const btnManual = document.getElementById('mode-manual-btn');
            const btnAuto = document.getElementById('mode-auto-btn');
            if (btnManual && btnAuto) {
                btnManual.classList.add('active');
                btnAuto.classList.remove('active');
            }
        }

        // Atualiza a contagem no resultadoActual
        if (this.resultadoActual) {
            this.resultadoActual.camadas_por_pallet = newLayer;
            this.resultadoActual.caixas_por_pallet = this.scene3D.boxesData.length;
            this.resultadoActual.altura_total_pilha = newLayer * caixaAltura;
        }

        // Atualiza a cena 3D e a UI
        this.scene3D.updateBoxes(this.scene3D.boxesData, this.params.palletAlt);
        this.ui.activeLayerNumber = 'all';
        this.scene3D.setLayerFilter('all');
        this.ui.updateMetricsUI(this.resultadoActual);
        this.ui.showToast(`Camada ${sourceLayer} duplicada com sucesso! Criada a Camada ${newLayer} (${clonedBoxes.length} caixas).`, 'success');
    }

    aplicarArranjoAlternativo(arranjo) {
        this.customArranjo = arranjo;
        this.recalcular();
    }

    toggleAnimation() {
        if (this.scene3D.animationState.isAnimating) {
            this.scene3D.pauseAssemblyAnimation();
        } else {
            this.scene3D.startAssemblyAnimation();
        }
    }

    onInteractionEvent(event) {
        switch (event.type) {
            case 'BOX_SELECTED':
                this.ui.updateBoxDetailPanel(event.box);
                break;
            case 'SELECTION_CLEARED':
                this.ui.updateBoxDetailPanel(null);
                break;
            case 'BOX_MOVED':
            case 'BOX_ROTATED':
            case 'BOX_REMOVED':
                this.ui.updateBoxDetailPanel(this.interaction.selectedBox);
                // Em modo de edição manual, atualiza métricas sem resetar posições
                this.recalcularMetricasManual();
                break;
        }
    }

    recalcularMetricasManual() {
        if (!this.resultadoActual) return;
        const boxes = this.scene3D.boxesData;
        const count = boxes.length;

        // Atualiza contagem instantânea de caixas no palete
        this.ui.valCaixasPallet.textContent = count;
        const areaCaixa = this.params.caixaDim1 * this.params.caixaDim2;
        const areaPallet = this.params.palletComp * this.params.palletLarg;

        if (areaPallet > 0) {
            const pct = (100 * count * areaCaixa) / (areaPallet * this.resultadoActual.camadas_por_pallet);
            this.ui.valAproveitamento.textContent = `${Math.min(100, pct).toFixed(1)}%`;
        }
    }

    getFullState() {
        return {
            params: this.params,
            mode: this.mode,
            unit: this.ui.currentUnit,
            boxesData: this.scene3D.boxesData,
            activePalletIndex: this.ui.activePalletIndex
        };
    }

    loadFullState(state) {
        if (!state || !state.params) return;
        const p = state.params;
        const unit = state.unit || 'cm';

        this.ui.selectUnidade.value = unit;
        this.ui.currentUnit = unit;

        this.ui.inputPalletComp.value = UnitNormalizer.fromCm(p.palletComp, unit);
        this.ui.inputPalletLarg.value = UnitNormalizer.fromCm(p.palletLarg, unit);
        this.ui.inputPalletAlt.value = UnitNormalizer.fromCm(p.palletAlt, unit);

        this.ui.inputCaixaDim1.value = UnitNormalizer.fromCm(p.caixaDim1, unit);
        this.ui.inputCaixaDim2.value = UnitNormalizer.fromCm(p.caixaDim2, unit);
        this.ui.inputCaixaAlt.value = UnitNormalizer.fromCm(p.caixaAlt, unit);

        this.ui.inputQtdTotal.value = p.quantidadeTotal;
        if (p.maxCamadas) this.ui.inputMaxCamadas.value = p.maxCamadas;

        if (state.mode) this.setOperationMode(state.mode);

        this.recalcular();

        if (state.boxesData && state.mode === 'manual') {
            this.scene3D.boxesData = state.boxesData;
            this.scene3D.updateBoxes(this.scene3D.boxesData, p.palletAlt);
        }
    }
}

// Inicializa a aplicação quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', () => {
    new PalletizerApp();
});
