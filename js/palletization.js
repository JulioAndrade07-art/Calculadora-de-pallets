/**
 * palletization.js
 * Motor Matemático e Computacional de Paletização
 * Preserva integralmente a lógica matemática do código Python original,
 * fornecendo funções complementares para cálculo 3D, posições, colisões e unidades.
 */

// Normalizador de unidades para conversão interna em centímetros (cm)
const UnitNormalizer = {
    CM: 'cm',
    MM: 'mm',
    M: 'm',

    toCm(val, unit) {
        const v = parseFloat(val) || 0;
        switch (unit) {
            case 'mm': return v / 10;
            case 'm': return v * 100;
            case 'cm':
            default: return v;
        }
    },

    fromCm(valInCm, unit) {
        const v = parseFloat(valInCm) || 0;
        switch (unit) {
            case 'mm': return v * 10;
            case 'm': return v / 100;
            case 'cm':
            default: return v;
        }
    },

    format(valInCm, unit, precision = 1) {
        const converted = this.fromCm(valInCm, unit);
        return `${converted.toFixed(precision)} ${unit}`;
    }
};

/**
 * Representa um arranjo otimizado de caixas em uma camada.
 */
class ArranjoCamada {
    constructor({
        total_caixas,
        pallet_L,
        pallet_W,
        dim_linha_a,
        dim_linha_b,
        n_fileiras_a,
        caixas_por_fileira_a,
        n_fileiras_b,
        caixas_por_fileira_b,
        area_usada_pct,
        eixo_invertido = false,
        overhang = 0
    }) {
        this.total_caixas = total_caixas;
        this.pallet_L = pallet_L;
        this.pallet_W = pallet_W;
        this.dim_linha_a = dim_linha_a;
        this.dim_linha_b = dim_linha_b;
        this.n_fileiras_a = n_fileiras_a;
        this.caixas_por_fileira_a = caixas_por_fileira_a;
        this.n_fileiras_b = n_fileiras_b;
        this.caixas_por_fileira_b = caixas_por_fileira_b;
        this.area_usada_pct = area_usada_pct;
        this.eixo_invertido = eixo_invertido; // Se pallet_L = pallet_larg
        this.overhang = overhang;
    }
}

/**
 * Encontra o melhor arranjo por 'fileiras mistas' de uma caixa retangular.
 * Preserva o algoritmo Python 'melhor_arranjo_camada' expandido com suporte a Overhang.
 */
function melhorArranjoCamada(palletComp, palletLarg, caixaDim1, caixaDim2, overhang = 0) {
    let melhor = null;

    const effComp = palletComp + 2 * overhang;
    const effLarg = palletLarg + 2 * overhang;

    // Testa os dois eixos do palete como "direção das fileiras"
    const eixos = [
        { L: effComp, W: effLarg, invertido: false },
        { L: effLarg, W: effComp, invertido: true }
    ];

    for (const { L, W, invertido } of eixos) {
        // Testa as duas orientações da caixa como base do cálculo
        const orientacoes = [
            [caixaDim1, caixaDim2],
            [caixaDim2, caixaDim1]
        ];

        for (const [d1, d2] of orientacoes) {
            const caixas_por_fileira_a = Math.floor(L / d1);
            const caixas_por_fileira_b = Math.floor(L / d2);

            if (caixas_por_fileira_a === 0 && caixas_por_fileira_b === 0) {
                continue;
            }

            const max_fileiras_b = d1 > 0 ? Math.floor(W / d1) : 0;

            for (let n_b = 0; n_b <= max_fileiras_b; n_b++) {
                const largura_restante = W - n_b * d1;
                const n_a = d2 > 0 ? Math.floor(largura_restante / d2) : 0;

                const total = n_a * caixas_por_fileira_a + n_b * caixas_por_fileira_b;

                if (!melhor || total > melhor.total_caixas) {
                    const area_caixa = caixaDim1 * caixaDim2;
                    const area_pallet = palletComp * palletLarg;
                    const pct = area_pallet > 0 ? (100 * total * area_caixa) / area_pallet : 0;

                    melhor = new ArranjoCamada({
                        total_caixas: total,
                        pallet_L: L,
                        pallet_W: W,
                        dim_linha_a: d1,
                        dim_linha_b: d2,
                        n_fileiras_a: n_a,
                        caixas_por_fileira_a,
                        n_fileiras_b: n_b,
                        caixas_por_fileira_b,
                        area_usada_pct: pct,
                        eixo_invertido: invertido,
                        overhang
                    });
                }
            }
        }
    }

    return melhor || new ArranjoCamada({
        total_caixas: 0,
        pallet_L: effComp,
        pallet_W: effLarg,
        dim_linha_a: caixaDim1,
        dim_linha_b: caixaDim2,
        n_fileiras_a: 0,
        caixas_por_fileira_a: 0,
        n_fileiras_b: 0,
        caixas_por_fileira_b: 0,
        area_usada_pct: 0,
        overhang
    });
}

/**
 * Calcula todas as alternativas de arranjo por camada para comparação ("Ver alternativas").
 */
function calcularAlternativasArranjo(palletComp, palletLarg, caixaDim1, caixaDim2, overhang = 0) {
    const alternativas = [];
    const chavesVistas = new Set();

    const effComp = palletComp + 2 * overhang;
    const effLarg = palletLarg + 2 * overhang;

    const eixos = [
        { L: effComp, W: effLarg, invertido: false, labelEixo: 'Comprimento' },
        { L: effLarg, W: effComp, invertido: true, labelEixo: 'Largura' }
    ];

    for (const { L, W, invertido } of eixos) {
        const orientacoes = [
            [caixaDim1, caixaDim2],
            [caixaDim2, caixaDim1]
        ];

        for (const [d1, d2] of orientacoes) {
            const caixas_por_fileira_a = Math.floor(L / d1);
            const caixas_por_fileira_b = Math.floor(L / d2);

            if (caixas_por_fileira_a === 0 && caixas_por_fileira_b === 0) continue;

            const max_fileiras_b = d1 > 0 ? Math.floor(W / d1) : 0;

            for (let n_b = 0; n_b <= max_fileiras_b; n_b++) {
                const largura_restante = W - n_b * d1;
                const n_a = d2 > 0 ? Math.floor(largura_restante / d2) : 0;
                const total = n_a * caixas_por_fileira_a + n_b * caixas_por_fileira_b;

                if (total === 0) continue;

                const chave = `${total}_${n_a}x${caixas_por_fileira_a}_${n_b}x${caixas_por_fileira_b}_${d1}x${d2}_${invertido}`;
                if (chavesVistas.has(chave)) continue;
                chavesVistas.add(chave);

                const area_caixa = caixaDim1 * caixaDim2;
                const area_pallet = palletComp * palletLarg;
                const pct = area_pallet > 0 ? (100 * total * area_caixa) / area_pallet : 0;

                let tipoNome = 'Misto';
                if (n_b === 0) tipoNome = `Uniforme (${d1}x${d2})`;
                else if (n_a === 0) tipoNome = `Uniforme Rotacionado (${d2}x${d1})`;

                alternativas.push({
                    arranjo: new ArranjoCamada({
                        total_caixas: total,
                        pallet_L: L,
                        pallet_W: W,
                        dim_linha_a: d1,
                        dim_linha_b: d2,
                        n_fileiras_a: n_a,
                        caixas_por_fileira_a,
                        n_fileiras_b: n_b,
                        caixas_por_fileira_b,
                        area_usada_pct: pct,
                        eixo_invertido: invertido,
                        overhang
                    }),
                    nome: tipoNome,
                    detalhes: `${n_a} fileira(s) A (${caixas_por_fileira_a} cx) + ${n_b} fileira(s) B (${caixas_por_fileira_b} cx)`,
                    totalCaixas: total,
                    aproveitamento: pct
                });
            }
        }
    }

    // Ordena alternativas por total de caixas e aproveitamento
    alternativas.sort((a, b) => b.totalCaixas - a.totalCaixas || b.aproveitamento - a.aproveitamento);
    return alternativas;
}

/**
 * Resultado completo da paletização (corresponde a ResultadoPaletizacao do Python).
 */
class ResultadoPaletizacao {
    constructor({
        arranjo,
        caixas_por_camada,
        camadas_por_pallet,
        caixas_por_pallet,
        quantidade_total,
        paletes_necessarios,
        caixas_ultimo_pallet,
        altura_total_pilha
    }) {
        this.arranjo = arranjo;
        this.caixas_por_camada = caixas_por_camada;
        this.camadas_por_pallet = camadas_por_pallet;
        this.caixas_por_pallet = caixas_por_pallet;
        this.quantidade_total = quantidade_total;
        this.paletes_necessarios = paletes_necessarios;
        this.caixas_ultimo_pallet = caixas_ultimo_pallet;
        this.altura_total_pilha = altura_total_pilha;
    }
}

/**
 * Função principal de cálculo da paletização (corresponde ao Python 'calcular_paletizacao').
 */
function calcularPaletizacao({
    palletComp,
    palletLarg,
    caixaBaseDim1,
    caixaBaseDim2,
    caixaAltura,
    quantidadeTotal,
    maxCamadas = null,
    alturaMaxDisponivel = null,
    arranjoPersonalizado = null,
    overhang = 0
}) {
    const arranjo = arranjoPersonalizado || melhorArranjoCamada(palletComp, palletLarg, caixaBaseDim1, caixaBaseDim2, overhang);
    const caixas_por_camada = arranjo.total_caixas;

    let camadas = 0;
    if (maxCamadas !== null && maxCamadas !== undefined && maxCamadas > 0) {
        camadas = parseInt(maxCamadas, 10);
    } else if (alturaMaxDisponivel !== null && alturaMaxDisponivel !== undefined && caixaAltura > 0) {
        camadas = Math.floor(alturaMaxDisponivel / caixaAltura);
    }
    camadas = Math.max(camadas, 0);

    const caixas_por_pallet = caixas_por_camada * camadas;

    let paletes = 0;
    let caixas_ultimo = 0;

    if (caixas_por_pallet > 0 && quantidadeTotal > 0) {
        paletes = Math.ceil(quantidadeTotal / caixas_por_pallet);
        const resto = quantidadeTotal % caixas_por_pallet;
        caixas_ultimo = resto !== 0 ? resto : caixas_por_pallet;
    }

    return new ResultadoPaletizacao({
        arranjo,
        caixas_por_camada,
        camadas_por_pallet: camadas,
        caixas_por_pallet,
        quantidade_total: quantidadeTotal,
        paletes_necessarios: paletes,
        caixas_ultimo_pallet: caixas_ultimo,
        altura_total_pilha: camadas * caixaAltura
    });
}

/**
 * Gera as coordenadas tridimensionais (x, y, z, dimX, dimY, dimZ, rot) de cada caixa
 * para um palete específico (0..paletes_necessarios-1), suportando amarração de camadas.
 */
function gerarPosicoesCaixas(
    resultado,
    caixaAltura,
    paleteIndex = 0,
    palletComp = 120,
    palletLarg = 120,
    overhang = 0,
    amarracao = true,
    camadasRotacionadas = {}
) {
    const arranjo = resultado.arranjo;
    const caixas = [];

    if (!arranjo || arranjo.total_caixas === 0 || resultado.camadas_por_pallet === 0) {
        return caixas;
    }

    const isUltimoPalete = (paleteIndex === resultado.paletes_necessarios - 1);
    const totalCaixasNestePalete = isUltimoPalete ? resultado.caixas_ultimo_pallet : resultado.caixas_por_pallet;

    // Cálculo do espaço utilizado para centralizar o bloco de caixas
    const effComp = palletComp + 2 * overhang;
    const effLarg = palletLarg + 2 * overhang;

    const usedW = arranjo.n_fileiras_a * arranjo.dim_linha_b + arranjo.n_fileiras_b * arranjo.dim_linha_a;
    const usedL_A = arranjo.caixas_por_fileira_a * arranjo.dim_linha_a;
    const usedL_B = arranjo.caixas_por_fileira_b * arranjo.dim_linha_b;

    // Margem inicial considerando overhang (para alinhar com base no overhang permitido)
    const baseOffsetX = -overhang + Math.max(0, (effComp - Math.max(usedL_A, usedL_B)) / 2);
    const baseOffsetZ = -overhang + Math.max(0, (effLarg - usedW) / 2);

    let caixaContador = 0;

    for (let c = 0; c < resultado.camadas_por_pallet; c++) {
        if (caixaContador >= totalCaixasNestePalete) break;

        const posY = c * caixaAltura + caixaAltura / 2;
        const camadaId = c + 1;

        // Determina se esta camada deve ser rotacionada em 180° para amarração
        const isPar = (camadaId % 2 === 0);
        const deveGirar180 = (camadasRotacionadas && camadasRotacionadas[camadaId] !== undefined)
            ? camadasRotacionadas[camadaId]
            : (amarracao && isPar);

        const camadaCaixas = [];

        // Fileiras tipo A
        for (let fa = 0; fa < arranjo.n_fileiras_a; fa++) {
            if (caixaContador >= totalCaixasNestePalete) break;
            const posZ_base = baseOffsetZ + fa * arranjo.dim_linha_b;

            for (let ca = 0; ca < arranjo.caixas_por_fileira_a; ca++) {
                if (caixaContador >= totalCaixasNestePalete) break;
                const posX_base = baseOffsetX + ca * arranjo.dim_linha_a;

                let posX = posX_base + arranjo.dim_linha_a / 2;
                let posZ = posZ_base + arranjo.dim_linha_b / 2;
                let dimX = arranjo.dim_linha_a;
                let dimZ = arranjo.dim_linha_b;

                if (arranjo.eixo_invertido) {
                    const tempX = posX;
                    posX = posZ;
                    posZ = tempX;
                    const tempDim = dimX;
                    dimX = dimZ;
                    dimZ = tempDim;
                }

                caixaContador++;
                camadaCaixas.push({
                    id: caixaContador,
                    camada: camadaId,
                    x: posX,
                    y: posY,
                    z: posZ,
                    dimX,
                    dimY: caixaAltura,
                    dimZ,
                    rotY: 0
                });
            }
        }

        // Fileiras tipo B (rotacionadas)
        const offsetZ_b = baseOffsetZ + arranjo.n_fileiras_a * arranjo.dim_linha_b;
        for (let fb = 0; fb < arranjo.n_fileiras_b; fb++) {
            if (caixaContador >= totalCaixasNestePalete) break;
            const posZ_base = offsetZ_b + fb * arranjo.dim_linha_a;

            for (let cb = 0; cb < arranjo.caixas_por_fileira_b; cb++) {
                if (caixaContador >= totalCaixasNestePalete) break;
                const posX_base = baseOffsetX + cb * arranjo.dim_linha_b;

                let posX = posX_base + arranjo.dim_linha_b / 2;
                let posZ = posZ_base + arranjo.dim_linha_a / 2;
                let dimX = arranjo.dim_linha_b;
                let dimZ = arranjo.dim_linha_a;

                if (arranjo.eixo_invertido) {
                    const tempX = posX;
                    posX = posZ;
                    posZ = tempX;
                    const tempDim = dimX;
                    dimX = dimZ;
                    dimZ = tempDim;
                }

                caixaContador++;
                camadaCaixas.push({
                    id: caixaContador,
                    camada: camadaId,
                    x: posX,
                    y: posY,
                    z: posZ,
                    dimX,
                    dimY: caixaAltura,
                    dimZ,
                    rotY: Math.PI / 2
                });
            }
        }

        // Se a camada deve ser rotacionada em 180° (Amarração), inverte as posições em relação ao centro do palete
        if (deveGirar180) {
            const centerPalletX = palletComp / 2;
            const centerPalletZ = palletLarg / 2;

            camadaCaixas.forEach(cx => {
                cx.x = 2 * centerPalletX - cx.x;
                cx.z = 2 * centerPalletZ - cx.z;
                cx.rotY = (cx.rotY + Math.PI) % (Math.PI * 2);
            });
        }

        caixas.push(...camadaCaixas);
    }

    return caixas;
}

/**
 * Detecção de Colisão 3D (AABB) entre uma caixa testada e a lista de caixas existentes,
 * além da verificação dos limites do palete (suportando Overhang).
 */
function verificarColisaoEBoundarios(box, caixasExistentes, palletComp, palletLarg, ignoreId = null, overhang = 0) {
    const margin = 0.05; // margem para tolerância de ponto flutuante

    // Bounds da caixa testada (considerando x, y, z como centro)
    const minX = box.x - box.dimX / 2;
    const maxX = box.x + box.dimX / 2;
    const minZ = box.z - box.dimZ / 2;
    const maxZ = box.z + box.dimZ / 2;
    const minY = box.y - box.dimY / 2;
    const maxY = box.y + box.dimY / 2;

    // Limites Permitidos (Palete + Overhang)
    const minAllowedX = -overhang - margin;
    const maxAllowedX = palletComp + overhang + margin;
    const minAllowedZ = -overhang - margin;
    const maxAllowedZ = palletLarg + overhang + margin;

    // 1. Limites do Palete
    if (minX < minAllowedX || maxX > maxAllowedX) return { colidiu: true, razao: 'Fora do comprimento (Overhang limite)' };
    if (minZ < minAllowedZ || maxZ > maxAllowedZ) return { colidiu: true, razao: 'Fora da largura (Overhang limite)' };
    if (minY < -margin) return { colidiu: true, razao: 'Abaixo da base do palete' };

    // 2. Sobreposição com outras caixas
    for (const outra of caixasExistentes) {
        if (ignoreId !== null && outra.id === ignoreId) continue;

        const oMinX = outra.x - outra.dimX / 2;
        const oMaxX = outra.x + outra.dimX / 2;
        const oMinZ = outra.z - outra.dimZ / 2;
        const oMaxZ = outra.z + outra.dimZ / 2;
        const oMinY = outra.y - outra.dimY / 2;
        const oMaxY = outra.y + outra.dimY / 2;

        const colideX = minX < oMaxX - margin && maxX > oMinX + margin;
        const colideY = minY < oMaxY - margin && maxY > oMinY + margin;
        const colideZ = minZ < oMaxZ - margin && maxZ > oMinZ + margin;

        if (colideX && colideY && colideZ) {
            return { colidiu: true, razao: `Sobreposição com Caixa #${outra.id}` };
        }
    }

    return { colidiu: false, razao: null };
}

/**
 * Função de Encaixe Automático (Snap) para alinhar caixas a bordas e outras caixas.
 */
function calcularSnap(targetBox, caixasExistentes, palletComp, palletLarg, snapThreshold = 4.0, overhang = 0) {
    let { x, z } = targetBox;
    const halfX = targetBox.dimX / 2;
    const halfZ = targetBox.dimZ / 2;

    const minX = -overhang + halfX;
    const maxX = palletComp + overhang - halfX;
    const minZ = -overhang + halfZ;
    const maxZ = palletLarg + overhang - halfZ;

    // Snap às bordas do palete (incluindo overhang)
    if (Math.abs(x - minX) < snapThreshold) x = minX;
    if (Math.abs(x - maxX) < snapThreshold) x = maxX;
    if (Math.abs(z - minZ) < snapThreshold) z = minZ;
    if (Math.abs(z - maxZ) < snapThreshold) z = maxZ;

    // Snap a bordas de outras caixas na mesma camada (mesmo Y aproximadamente)
    for (const outra of caixasExistentes) {
        if (outra.id === targetBox.id) continue;
        if (Math.abs(outra.y - targetBox.y) > targetBox.dimY / 2) continue;

        const oHalfX = outra.dimX / 2;
        const oHalfZ = outra.dimZ / 2;

        // Alinhamento horizontal (X)
        const snapLeft = (outra.x + oHalfX) + halfX; // encostar à direita da outra
        const snapRight = (outra.x - oHalfX) - halfX; // encostar à esquerda da outra
        const snapAlignX = outra.x; // alinhar centros

        if (Math.abs(x - snapLeft) < snapThreshold) x = snapLeft;
        else if (Math.abs(x - snapRight) < snapThreshold) x = snapRight;
        else if (Math.abs(x - snapAlignX) < snapThreshold) x = snapAlignX;

        // Alinhamento vertical (Z)
        const snapTop = (outra.z + oHalfZ) + halfZ; // encostar acima da outra
        const snapBottom = (outra.z - oHalfZ) - halfZ; // encostar abaixo da outra
        const snapAlignZ = outra.z; // alinhar centros

        if (Math.abs(z - snapTop) < snapThreshold) z = snapTop;
        else if (Math.abs(z - snapBottom) < snapThreshold) z = snapBottom;
        else if (Math.abs(z - snapAlignZ) < snapThreshold) z = snapAlignZ;
    }

    return { x, z };
}

// Exportações Globais
window.UnitNormalizer = UnitNormalizer;
window.melhorArranjoCamada = melhorArranjoCamada;
window.calcularAlternativasArranjo = calcularAlternativasArranjo;
window.calcularPaletizacao = calcularPaletizacao;
window.gerarPosicoesCaixas = gerarPosicoesCaixas;
window.verificarColisaoEBoundarios = verificarColisaoEBoundarios;
window.calcularSnap = calcularSnap;
