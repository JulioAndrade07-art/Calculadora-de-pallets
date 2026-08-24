/**
 * ui.js
 * Gerenciador de Interface do Usuário (UI): Painel Lateral, Formit, Validações,
 * Atualização em Tempo Real, Métricas, Diálogos, Modais e Exportação de PDF/Imagem.
 */

class UIManager {
    constructor(app) {
        this.app = app;
        this.currentUnit = 'cm';
        this.activePalletIndex = 0;
        this.activeLayerNumber = 'all';

        this.bindDOM();
        this.attachEvents();
    }

    bindDOM() {
        // Inputs de Palete
        this.inputPalletComp = document.getElementById('pallet-comp');
        this.inputPalletLarg = document.getElementById('pallet-larg');
        this.inputPalletAlt = document.getElementById('pallet-alt');
        this.inputPalletOverhang = document.getElementById('pallet-overhang');
        this.inputPalletCargaMax = document.getElementById('pallet-carga-max');

        // Inputs de Caixa
        this.inputCaixaDim1 = document.getElementById('caixa-dim1');
        this.inputCaixaDim2 = document.getElementById('caixa-dim2');
        this.inputCaixaAlt = document.getElementById('caixa-alt');
        this.inputCaixaPeso = document.getElementById('caixa-peso');

        // Input Quantidade Total
        this.inputQtdTotal = document.getElementById('qtd-total');

        // Empilhamento
        this.radioModoCamadas = document.getElementById('modo-camadas');
        this.radioModoAltura = document.getElementById('modo-altura');
        this.inputMaxCamadas = document.getElementById('max-camadas');
        this.inputAlturaMax = document.getElementById('altura-max');
        this.checkAmarracao = document.getElementById('check-amarracao');

        // Seletor de Unidades
        this.selectUnidade = document.getElementById('unit-select');

        // Métricas Dashboard
        this.valCaixasCamada = document.getElementById('res-caixas-camada');
        this.valCamadas = document.getElementById('res-camadas');
        this.valCaixasPallet = document.getElementById('res-caixas-pallet');
        this.valPaletesNecessarios = document.getElementById('res-paletes-necessarios');
        this.valAlturaPilha = document.getElementById('res-altura-pilha');
        this.valAproveitamento = document.getElementById('res-aproveitamento');
        this.valPesoPallet = document.getElementById('res-peso-pallet');
        this.valStatusCarga = document.getElementById('res-status-carga');

        // Navegação de Paletes
        this.palletNavTitle = document.getElementById('pallet-nav-title');
        this.palletNavSub = document.getElementById('pallet-nav-sub');
        this.btnPrevPallet = document.getElementById('btn-prev-pallet');
        this.btnNextPallet = document.getElementById('btn-next-pallet');

        // Controles de Camada
        this.layerStepVal = document.getElementById('layer-step-val');
        this.btnPrevLayer = document.getElementById('btn-prev-layer');
        this.btnNextLayer = document.getElementById('btn-next-layer');
        this.btnLayerAll = document.getElementById('btn-layer-all');
        this.btnLayerOnly = document.getElementById('btn-layer-only');
        this.btnLayerHide = document.getElementById('btn-layer-hide');
        this.btnRotateLayer90 = document.getElementById('btn-rotate-layer-90');
        this.btnRotateLayer180 = document.getElementById('btn-rotate-layer-180');
        this.btnDuplicateLayer = document.getElementById('btn-duplicate-layer');

        // Informações do Arranjo
        this.arrangementInfo = document.getElementById('arrangement-info');
        this.btnVerAlternativas = document.getElementById('btn-ver-alternativas');

        // Painel de Caixa Selecionada & Ações
        this.boxDetailPanel = document.getElementById('box-detail-panel');
        this.boxDetailTitle = document.getElementById('box-detail-title');
        this.boxDetailDims = document.getElementById('box-detail-dims');
        this.boxDetailPos = document.getElementById('box-detail-pos');
        this.boxDetailRot = document.getElementById('box-detail-rot');
        this.btnRotateBox = document.getElementById('btn-rotate-box');
        this.btnRemoveBox = document.getElementById('btn-remove-box');
        this.btnAddBox = document.getElementById('btn-add-box');
        this.btnFloatingRotate = document.getElementById('floating-rotate-btn');

        // Botões Principais de Ação
        this.btnRecalcular = document.getElementById('btn-recalcular');
        this.btnSalvar = document.getElementById('btn-salvar');
        this.btnCarregar = document.getElementById('btn-carregar');
        this.btnNovo = document.getElementById('btn-novo');

        // Exportação
        this.btnExportPDF = document.getElementById('btn-export-pdf');
        this.btnExportImg = document.getElementById('btn-export-img');
        this.btnExportConfig = document.getElementById('btn-export-config');

        // Modais
        this.modalAlternativas = document.getElementById('modal-alternativas');
        this.alternativasGrid = document.getElementById('alternativas-grid');
        this.btnCloseAlternativas = document.getElementById('btn-close-alternativas');
    }

    attachEvents() {
        // Inputs com atualização em tempo real
        const inputs = [
            this.inputPalletComp, this.inputPalletLarg, this.inputPalletAlt, this.inputPalletOverhang, this.inputPalletCargaMax,
            this.inputCaixaDim1, this.inputCaixaDim2, this.inputCaixaAlt, this.inputCaixaPeso,
            this.inputQtdTotal, this.inputMaxCamadas, this.inputAlturaMax
        ];

        inputs.forEach(input => {
            if (!input) return;
            input.addEventListener('input', () => this.onInputChange());
        });

        if (this.checkAmarracao) {
            this.checkAmarracao.addEventListener('change', () => this.onInputChange());
        }

        // Alternância do modo de empilhamento
        if (this.radioModoCamadas && this.radioModoAltura) {
            this.radioModoCamadas.addEventListener('change', () => {
                this.inputMaxCamadas.disabled = false;
                this.inputAlturaMax.disabled = true;
                this.onInputChange();
            });

            this.radioModoAltura.addEventListener('change', () => {
                this.inputMaxCamadas.disabled = true;
                this.inputAlturaMax.disabled = false;
                this.onInputChange();
            });
        }

        // Seletor de Unidades
        if (this.selectUnidade) {
            this.selectUnidade.addEventListener('change', (e) => {
                this.handleUnitChange(e.target.value);
            });
        }

        // Recalcular Manual
        if (this.btnRecalcular) {
            this.btnRecalcular.addEventListener('click', () => {
                this.app.recalcular();
                this.showToast('Paletização recalculada!', 'success');
            });
        }

        // Adicionar Caixa Manual
        if (this.btnAddBox) {
            this.btnAddBox.addEventListener('click', () => {
                this.app.interaction.addCustomBox();
            });
        }

        // Botão Flutuante de Rotação 3D
        if (this.btnFloatingRotate) {
            this.btnFloatingRotate.addEventListener('click', () => {
                this.app.interaction.rotateSelectedBox();
            });
        }

        // Navegação de Paletes
        if (this.btnPrevPallet && this.btnNextPallet) {
            this.btnPrevPallet.addEventListener('click', () => this.navigatePallet(-1));
            this.btnNextPallet.addEventListener('click', () => this.navigatePallet(1));
        }

        // Controles de Camada
        if (this.btnPrevLayer && this.btnNextLayer) {
            this.btnPrevLayer.addEventListener('click', () => this.navigateLayer(-1));
            this.btnNextLayer.addEventListener('click', () => this.navigateLayer(1));
        }
        if (this.btnLayerAll) {
            this.btnLayerAll.addEventListener('click', () => this.setLayerFilterMode('all'));
        }
        if (this.btnLayerOnly) {
            this.btnLayerOnly.addEventListener('click', () => this.setLayerFilterMode('only'));
        }
        if (this.btnLayerHide) {
            this.btnLayerHide.addEventListener('click', () => this.setLayerFilterMode('hide'));
        }
        if (this.btnRotateLayer90) {
            this.btnRotateLayer90.addEventListener('click', () => this.app.rotateActiveLayer(90));
        }
        if (this.btnRotateLayer180) {
            this.btnRotateLayer180.addEventListener('click', () => this.app.rotateActiveLayer(180));
        }
        if (this.btnDuplicateLayer) {
            this.btnDuplicateLayer.addEventListener('click', () => this.app.duplicateCurrentLayer());
        }

        // Botões de Caixa Selecionada
        if (this.btnRotateBox) {
            this.btnRotateBox.addEventListener('click', () => this.app.interaction.rotateSelectedBox());
        }
        if (this.btnRemoveBox) {
            this.btnRemoveBox.addEventListener('click', () => this.app.interaction.removeSelectedBox());
        }

        // Ver Alternativas
        if (this.btnVerAlternativas) {
            this.btnVerAlternativas.addEventListener('click', () => this.openAlternativasModal());
        }
        if (this.btnCloseAlternativas) {
            this.btnCloseAlternativas.addEventListener('click', () => this.closeAlternativasModal());
        }

        // Salvamento / Projeto
        if (this.btnSalvar) {
            this.btnSalvar.addEventListener('click', () => this.handleSaveProject());
        }
        if (this.btnCarregar) {
            this.btnCarregar.addEventListener('click', () => this.handleLoadProject());
        }
        if (this.btnNovo) {
            this.btnNovo.addEventListener('click', () => this.handleNewProject());
        }

        // Exportação
        if (this.btnExportImg) {
            this.btnExportImg.addEventListener('click', () => this.exportImage());
        }
        if (this.btnExportConfig) {
            this.btnExportConfig.addEventListener('click', () => this.exportConfig());
        }

        // Barra de Animação Minimizar/Expandir
        const animBarContent = document.getElementById('anim-bar-content');
        const animBarExpandBtn = document.getElementById('anim-bar-expand-btn');
        const animBarMinimizeBtn = document.getElementById('anim-bar-minimize-btn');

        if (animBarExpandBtn && animBarContent && animBarMinimizeBtn) {
            animBarMinimizeBtn.addEventListener('click', () => {
                animBarContent.style.display = 'none';
                animBarExpandBtn.style.display = 'flex';
            });

            animBarExpandBtn.addEventListener('click', () => {
                animBarExpandBtn.style.display = 'none';
                animBarContent.style.display = 'flex';
            });
        }
        if (this.btnExportPDF) {
            this.btnExportPDF.addEventListener('click', () => this.exportPDF());
        }
    }

    getFormValuesInCm() {
        const unit = this.selectUnidade.value;
        return {
            palletComp: UnitNormalizer.toCm(this.inputPalletComp.value, unit),
            palletLarg: UnitNormalizer.toCm(this.inputPalletLarg.value, unit),
            palletAlt: UnitNormalizer.toCm(this.inputPalletAlt.value, unit),
            palletOverhang: UnitNormalizer.toCm(this.inputPalletOverhang ? this.inputPalletOverhang.value : 0, unit),
            palletCargaMax: parseFloat(this.inputPalletCargaMax ? this.inputPalletCargaMax.value : 1200) || 1200,

            caixaDim1: UnitNormalizer.toCm(this.inputCaixaDim1.value, unit),
            caixaDim2: UnitNormalizer.toCm(this.inputCaixaDim2.value, unit),
            caixaAlt: UnitNormalizer.toCm(this.inputCaixaAlt.value, unit),
            caixaPeso: parseFloat(this.inputCaixaPeso ? this.inputCaixaPeso.value : 12) || 0,

            quantidadeTotal: parseInt(this.inputQtdTotal.value, 10) || 0,
            modoEmpilhamento: this.radioModoCamadas.checked ? 'camadas' : 'altura',
            maxCamadas: parseInt(this.inputMaxCamadas.value, 10) || null,
            alturaMax: UnitNormalizer.toCm(this.inputAlturaMax.value, unit) || null,
            amarracao: this.checkAmarracao ? this.checkAmarracao.checked : true,
            unit
        };
    }

    onInputChange() {
        const params = this.getFormValuesInCm();

        // Validação preliminar
        if (params.palletComp <= 0 || params.palletLarg <= 0 || params.caixaDim1 <= 0 || params.caixaDim2 <= 0) {
            return;
        }

        // Alerta se caixa for maior que o palete
        if (params.caixaDim1 > params.palletComp && params.caixaDim1 > params.palletLarg) {
            this.showToast('Aviso: Dimensão da caixa excede o tamanho do palete!', 'error');
        }

        this.app.recalcular();
    }

    handleUnitChange(newUnit) {
        const oldUnit = this.currentUnit;
        this.currentUnit = newUnit;

        // Converte os valores nos campos para a nova unidade
        const fields = [
            this.inputPalletComp, this.inputPalletLarg, this.inputPalletAlt,
            this.inputCaixaDim1, this.inputCaixaDim2, this.inputCaixaAlt,
            this.inputAlturaMax
        ];

        fields.forEach(input => {
            if (!input || !input.value) return;
            const valInCm = UnitNormalizer.toCm(input.value, oldUnit);
            const newVal = UnitNormalizer.fromCm(valInCm, newUnit);
            input.value = parseFloat(newVal.toFixed(2));
        });

        // Atualiza os sufixos visuais nas etiquetas dos campos
        document.querySelectorAll('.input-unit-suffix').forEach(el => {
            el.textContent = newUnit;
        });

        this.app.recalcular();
    }

    updateMetricsUI(resultado) {
        const unit = this.currentUnit;
        const a = resultado.arranjo;
        const params = this.getFormValuesInCm();

        this.valCaixasCamada.textContent = resultado.caixas_por_camada;
        this.valCamadas.textContent = resultado.camadas_por_pallet;
        this.valCaixasPallet.textContent = resultado.caixas_por_pallet;
        this.valPaletesNecessarios.textContent = resultado.paletes_necessarios;

        const altPilhaFormatted = UnitNormalizer.format(resultado.altura_total_pilha, unit);
        this.valAlturaPilha.textContent = altPilhaFormatted;
        this.valAproveitamento.textContent = `${a.area_usada_pct.toFixed(1)}%`;

        // Cálculo de Peso e Carga
        const pesoCaixa = params.caixaPeso || 0;
        const cargaMaxPallet = params.palletCargaMax || 1200;
        const pesoPallet = resultado.caixas_por_pallet * pesoCaixa;

        if (this.valPesoPallet) {
            this.valPesoPallet.textContent = `${pesoPallet.toFixed(1)} kg`;
        }

        if (this.valStatusCarga) {
            if (pesoPallet > cargaMaxPallet) {
                const dif = (pesoPallet - cargaMaxPallet).toFixed(1);
                this.valStatusCarga.innerHTML = `<span style="color:#ef4444; font-weight:bold;">⚠️ Excedido (+${dif} kg)</span>`;
            } else {
                this.valStatusCarga.innerHTML = `<span style="color:#10b981; font-weight:bold;">✅ Carga Segura (${pesoPallet.toFixed(0)} / ${cargaMaxPallet} kg)</span>`;
            }
        }

        // Atualiza Informações do Arranjo
        if (a) {
            this.arrangementInfo.innerHTML = `
        <strong>${a.total_caixas} caixas por camada</strong> (${a.area_usada_pct.toFixed(1)}% área)<br>
        • Fileira A: ${a.n_fileiras_a}x de ${a.caixas_por_fileira_a} cx (${UnitNormalizer.format(a.dim_linha_a, unit)} × ${UnitNormalizer.format(a.dim_linha_b, unit)})<br>
        • Fileira B: ${a.n_fileiras_b}x de ${a.caixas_por_fileira_b} cx (${UnitNormalizer.format(a.dim_linha_b, unit)} × ${UnitNormalizer.format(a.dim_linha_a, unit)})
      `;
        }

        // Atualiza Navegação de Paletes e Stepper de Camadas
        this.updatePalletNavUI(resultado);
        this.updateLayerStepperUI();
    }

    updatePalletNavUI(resultado) {
        const totalPaletes = resultado.paletes_necessarios;
        if (totalPaletes === 0) {
            this.palletNavTitle.textContent = 'PALETE 0 / 0';
            this.palletNavSub.textContent = 'Sem caixas para empilhar';
            return;
        }

        if (this.activePalletIndex >= totalPaletes) {
            this.activePalletIndex = Math.max(0, totalPaletes - 1);
        }

        const isUltimo = (this.activePalletIndex === totalPaletes - 1);
        const caixasNestePalete = isUltimo ? resultado.caixas_ultimo_pallet : resultado.caixas_por_pallet;

        this.palletNavTitle.textContent = `PALETE ${this.activePalletIndex + 1} / ${totalPaletes}`;
        this.palletNavSub.textContent = `${caixasNestePalete} caixas ${isUltimo && totalPaletes > 1 ? '(Palete Incompleto)' : '(Completo)'}`;

        this.btnPrevPallet.disabled = (this.activePalletIndex === 0);
        this.btnNextPallet.disabled = (this.activePalletIndex >= totalPaletes - 1);
    }

    navigatePallet(dir) {
        this.activePalletIndex += dir;
        this.app.renderActivePallet(this.activePalletIndex);
    }

    updateLayerStepperUI() {
        const totalCamadas = this.app.resultadoActual ? this.app.resultadoActual.camadas_por_pallet : 1;

        if (this.activeLayerNumber === 'all') {
            this.layerStepVal.textContent = `Todas (1 a ${totalCamadas})`;
        } else {
            let cur = parseInt(this.activeLayerNumber, 10);
            if (isNaN(cur) || cur < 1) cur = 1;
            if (cur > totalCamadas) cur = totalCamadas;
            this.activeLayerNumber = cur;
            this.layerStepVal.textContent = `Camada ${cur} de ${totalCamadas}`;
        }
    }

    navigateLayer(dir) {
        const totalCamadas = this.app.resultadoActual ? this.app.resultadoActual.camadas_por_pallet : 1;

        if (this.activeLayerNumber === 'all') {
            this.activeLayerNumber = (dir > 0) ? 1 : totalCamadas;
        } else {
            let nextLayer = parseInt(this.activeLayerNumber, 10) + dir;
            if (nextLayer < 1) nextLayer = totalCamadas;
            if (nextLayer > totalCamadas) nextLayer = 1;
            this.activeLayerNumber = nextLayer;
        }

        this.updateLayerStepperUI();
        this.app.scene3D.setLayerFilter(this.activeLayerNumber);
    }

    setLayerFilterMode(mode) {
        if (mode === 'all') {
            this.activeLayerNumber = 'all';
            this.app.scene3D.setLayerFilter('all');
        } else if (mode === 'only') {
            if (this.activeLayerNumber === 'all') this.activeLayerNumber = 1;
            this.app.scene3D.setLayerFilter(parseInt(this.activeLayerNumber, 10));
        } else if (mode === 'hide') {
            this.app.scene3D.setLayerFilter('none');
        }

        this.updateLayerStepperUI();
    }

    updateBoxDetailPanel(box) {
        if (!box) {
            this.boxDetailPanel.style.display = 'none';
            return;
        }

        const unit = this.currentUnit;
        this.boxDetailPanel.style.display = 'flex';
        this.boxDetailTitle.textContent = `CAIXA #${box.id}`;
        this.boxDetailDims.textContent = `${UnitNormalizer.format(box.dimX, unit)} × ${UnitNormalizer.format(box.dimZ, unit)} × ${UnitNormalizer.format(box.dimY, unit)}`;
        this.boxDetailPos.textContent = `X: ${box.x.toFixed(1)} | Y: ${box.y.toFixed(1)} | Z: ${box.z.toFixed(1)}`;

        const degrees = Math.round((box.rotY * 180) / Math.PI) % 360;
        this.boxDetailRot.textContent = `${degrees}°`;
    }

    openAlternativasModal() {
        const params = this.getFormValuesInCm();
        const alternativas = window.calcularAlternativasArranjo(
            params.palletComp, params.palletLarg, params.caixaDim1, params.caixaDim2, params.palletOverhang
        );

        this.alternativasGrid.innerHTML = '';
        const curArranjo = this.app.resultadoActual ? this.app.resultadoActual.arranjo : null;

        alternativas.forEach((alt, idx) => {
            const isCurrent = curArranjo &&
                curArranjo.total_caixas === alt.arranjo.total_caixas &&
                curArranjo.n_fileiras_a === alt.arranjo.n_fileiras_a &&
                curArranjo.n_fileiras_b === alt.arranjo.n_fileiras_b &&
                curArranjo.dim_linha_a === alt.arranjo.dim_linha_a;

            const card = document.createElement('div');
            card.className = `alt-card ${isCurrent ? 'active' : ''}`;
            card.innerHTML = `
        <div class="alt-title">${alt.nome} ${isCurrent ? '⭐ (Atual)' : ''}</div>
        <div class="alt-stat"><strong>${alt.totalCaixas} caixas / camada</strong></div>
        <div class="alt-stat">Aproveitamento: <strong>${alt.aproveitamento.toFixed(1)}%</strong></div>
        <div style="font-size:0.7rem; color: var(--text-dim); margin-top:4px;">${alt.detalhes}</div>
      `;

            card.addEventListener('click', () => {
                this.app.aplicarArranjoAlternativo(alt.arranjo);
                this.closeAlternativasModal();
                this.showToast(`Arranjo "${alt.nome}" aplicado (${alt.totalCaixas} cx/camada)!`, 'success');
            });

            this.alternativasGrid.appendChild(card);
        });

        this.modalAlternativas.classList.add('active');
    }

    closeAlternativasModal() {
        this.modalAlternativas.classList.remove('active');
    }

    handleSaveProject() {
        const name = prompt('Nome do projeto:', 'Paletização Caixas');
        if (!name) return;
        const state = this.app.getFullState();
        if (StorageManager.saveProject(name, state)) {
            this.showToast(`Projeto "${name}" salvo com sucesso!`, 'success');
        }
    }

    handleLoadProject() {
        const projects = StorageManager.listProjects();
        if (projects.length === 0) {
            this.showToast('Nenhum projeto salvo encontrado.', 'info');
            return;
        }

        const projectNames = projects.map((p, i) => `${i + 1}. ${p.name} (${new Date(p.timestamp).toLocaleDateString()})`).join('\n');
        const choice = prompt(`Selecione o número do projeto:\n\n${projectNames}`);
        if (!choice) return;

        const idx = parseInt(choice, 10) - 1;
        if (idx >= 0 && idx < projects.length) {
            const projectData = StorageManager.loadProject(projects[idx].id);
            if (projectData && projectData.state) {
                this.app.loadFullState(projectData.state);
                this.showToast(`Projeto "${projectData.name}" carregado!`, 'success');
            }
        }
    }

    handleNewProject() {
        if (confirm('Deseja iniciar um novo projeto? As configurações atuais serão redefinidas.')) {
            this.inputPalletComp.value = 120;
            this.inputPalletLarg.value = 120;
            this.inputPalletAlt.value = 15;
            this.inputCaixaDim1.value = 37;
            this.inputCaixaDim2.value = 25;
            this.inputCaixaAlt.value = 36;
            this.inputQtdTotal.value = 350;
            this.inputMaxCamadas.value = 7;
            this.app.recalcular();
            this.showToast('Novo projeto iniciado!', 'info');
        }
    }

    exportImage() {
        const dataUrl = this.app.scene3D.captureScreenshot();
        const link = document.createElement('a');
        link.download = `paletizacao_3d_${Date.now()}.png`;
        link.href = dataUrl;
        link.click();
        this.showToast('Imagem exportada com sucesso!', 'success');
    }

    exportConfig() {
        const state = this.app.getFullState();
        StorageManager.exportJSON(state, `paletizacao_${Date.now()}.json`);
        this.showToast('Configuração JSON exportada!', 'success');
    }

    exportPDF() {
        const res = this.app.resultadoActual;
        if (!res) return;

        const screenshotUrl = this.app.scene3D.captureScreenshot();
        const unit = this.currentUnit;

        const printWin = window.open('', '_blank');
        printWin.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Relatório de Paletização - Logística 3D</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, sans-serif; padding: 30px; color: #1e293b; line-height: 1.5; }
          h1 { color: #0284c7; margin-bottom: 5px; font-size: 24px; }
          .subtitle { color: #64748b; font-size: 14px; margin-bottom: 25px; }
          .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin-bottom: 25px; }
          .card { background: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px; }
          .card-title { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: bold; }
          .card-value { font-size: 20px; font-weight: bold; color: #0f172a; }
          .img-box { text-align: center; margin: 25px 0; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
          .img-box img { max-width: 100%; height: auto; display: block; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; }
          th, td { border: 1px solid #e2e8f0; padding: 10px; text-align: left; font-size: 13px; }
          th { background: #f1f5f9; font-weight: bold; }
        </style>
      </head>
      <body>
        <h1>RELATÓRIO TÉCNICO DE PALETIZAÇÃO</h1>
        <div class="subtitle">Gerado em ${new Date().toLocaleString()}</div>

        <div class="img-box">
          <img src="${screenshotUrl}" alt="Visualização 3D do Palete" />
        </div>

        <div class="grid">
          <div class="card">
            <div class="card-title">Caixas por Camada</div>
            <div class="card-value">${res.caixas_por_camada}</div>
          </div>
          <div class="card">
            <div class="card-title">Número de Camadas</div>
            <div class="card-value">${res.camadas_por_pallet}</div>
          </div>
          <div class="card">
            <div class="card-title">Caixas por Palete</div>
            <div class="card-value">${res.caixas_por_pallet}</div>
          </div>
          <div class="card">
            <div class="card-title">Paletes Necessários</div>
            <div class="card-value">${res.paletes_necessarios}</div>
          </div>
          <div class="card">
            <div class="card-title">Altura da Pilha</div>
            <div class="card-value">${UnitNormalizer.format(res.altura_total_pilha, unit)}</div>
          </div>
          <div class="card">
            <div class="card-title">Aproveitamento da Área</div>
            <div class="card-value">${res.arranjo.area_usada_pct.toFixed(1)}%</div>
          </div>
        </div>

        <h3>ESPECIFICAÇÕES TÉCNICAS</h3>
        <table>
          <tr>
            <th>Dimensões do Palete</th>
            <td>${UnitNormalizer.format(res.arranjo.pallet_L, unit)} × ${UnitNormalizer.format(res.arranjo.pallet_W, unit)}</td>
          </tr>
          <tr>
            <th>Dimensões da Caixa</th>
            <td>${UnitNormalizer.format(this.app.params.caixaDim1, unit)} × ${UnitNormalizer.format(this.app.params.caixaDim2, unit)} × ${UnitNormalizer.format(this.app.params.caixaAlt, unit)}</td>
          </tr>
          <tr>
            <th>Quantidade Total a Armazenar</th>
            <td>${res.quantidade_total} caixas</td>
          </tr>
          <tr>
            <th>Configuração do Único/Último Palete</th>
            <td>${res.caixas_ultimo_pallet} caixas</td>
          </tr>
        </table>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `);
        printWin.document.close();
    }

    showToast(message, type = 'info') {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `<span>${message}</span>`;

        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(20px)';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
}

window.UIManager = UIManager;
window.showToast = (msg, type) => {
    if (window.appInstance && window.appInstance.ui) {
        window.appInstance.ui.showToast(msg, type);
    }
};
