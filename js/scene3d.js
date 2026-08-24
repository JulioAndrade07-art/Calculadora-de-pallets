/**
 * scene3d.js
 * Visualização e Renderização 3D de Paletização com Three.js
 * Gerencia a cena 3D, câmeras, iluminação, malhas de paletes e caixas,
 * linhas de dimensão, modos de visualização e animações de montagem.
 */

class PalletScene3D {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            console.error(`Container #${containerId} não encontrado.`);
            return;
        }

        // Parâmetros da cena
        this.palletMeshGroup = new THREE.Group();
        this.boxesMeshGroup = new THREE.Group();
        this.dimensionsGroup = new THREE.Group();
        this.ghostMeshGroup = new THREE.Group();

        this.boxesData = [];
        this.palletDimensions = { comp: 120, larg: 120, alt: 15 };
        this.viewMode = 'normal'; // 'normal', 'technical', 'layers', 'xray'
        this.activeLayerFilter = 'all'; // 'all', or number (1..N)

        // Animação
        this.animationState = {
            isAnimating: false,
            currentBoxIndex: 0,
            speed: 100, // ms per box
            lastTick: 0
        };

        this.initScene();
        this.initLights();
        this.initFloorAndGrid();
        this.initGhostMesh();

        // Eventos
        window.addEventListener('resize', () => this.onWindowResize());
        this.animateLoop();
    }

    initScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color('#090d16');
        this.scene.fog = new THREE.FogExp2('#090d16', 0.0015);

        const width = this.container.clientWidth;
        const height = this.container.clientHeight;

        this.camera = new THREE.PerspectiveCamera(45, width / height, 1, 3000);
        this.camera.position.set(220, 200, 280);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.1;

        this.container.appendChild(this.renderer.domElement);

        // Orbit Controls
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.maxPolarAngle = Math.PI / 2 - 0.01; // Não afundar no chão
        this.controls.minDistance = 30;
        this.controls.maxDistance = 1000;
        this.controls.target.set(60, 40, 60);

        // Adiciona os grupos à cena
        this.scene.add(this.palletMeshGroup);
        this.scene.add(this.boxesMeshGroup);
        this.scene.add(this.dimensionsGroup);
        this.scene.add(this.ghostMeshGroup);
    }

    initLights() {
        // Luz ambiente suave
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);

        // Luz hemisférica para gradiente céu/chão
        const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x0f172a, 0.4);
        hemiLight.position.set(0, 500, 0);
        this.scene.add(hemiLight);

        // Luz Direcional com Sombra
        this.dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
        this.dirLight.position.set(300, 400, 200);
        this.dirLight.castShadow = true;
        this.dirLight.shadow.mapSize.width = 2048;
        this.dirLight.shadow.mapSize.height = 2048;
        this.dirLight.shadow.camera.near = 10;
        this.dirLight.shadow.camera.far = 1200;
        const shadowD = 250;
        this.dirLight.shadow.camera.left = -shadowD;
        this.dirLight.shadow.camera.right = shadowD;
        this.dirLight.shadow.camera.top = shadowD;
        this.dirLight.shadow.camera.bottom = -shadowD;
        this.dirLight.shadow.bias = -0.0005;
        this.scene.add(this.dirLight);

        // Luz de preenchimento secundária
        const fillLight = new THREE.DirectionalLight(0x818cf8, 0.3);
        fillLight.position.set(-200, 200, -200);
        this.scene.add(fillLight);
    }

    initFloorAndGrid() {
        // Chão receptor de sombras
        const floorGeo = new THREE.PlaneGeometry(2000, 2000);
        const floorMat = new THREE.ShadowMaterial({ opacity: 0.35 });
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = 0;
        floor.receiveShadow = true;
        this.scene.add(floor);

        // Grid infinito sutil
        this.gridHelper = new THREE.GridHelper(1000, 50, 0x38bdf8, 0x1e293b);
        this.gridHelper.position.set(60, -0.1, 60);
        this.scene.add(this.gridHelper);
    }

    initGhostMesh() {
        // Malha fantasma usada durante o arrasto manual
        const ghostGeo = new THREE.BoxGeometry(1, 1, 1);
        this.ghostMaterialValid = new THREE.MeshStandardMaterial({
            color: 0x10b981,
            transparent: true,
            opacity: 0.5,
            roughness: 0.2,
            wireframe: false
        });
        this.ghostMaterialInvalid = new THREE.MeshStandardMaterial({
            color: 0xef4444,
            transparent: true,
            opacity: 0.6,
            roughness: 0.2,
            wireframe: false
        });

        this.ghostMesh = new THREE.Mesh(ghostGeo, this.ghostMaterialValid);
        this.ghostMesh.visible = false;

        // Borda fantasma
        const edges = new THREE.EdgesGeometry(ghostGeo);
        const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, linewidth: 2 });
        this.ghostEdges = new THREE.LineSegments(edges, lineMat);
        this.ghostMesh.add(this.ghostEdges);

        this.ghostMeshGroup.add(this.ghostMesh);
    }

    /**
     * Constrói e atualiza o modelo 3D realista do palete de madeira (com zona visual de Overhang).
     */
    updatePalletGeometry(comp, larg, alt, overhang = 0) {
        this.palletDimensions = { comp, larg, alt, overhang };

        // Limpa a geometria anterior
        while (this.palletMeshGroup.children.length > 0) {
            const child = this.palletMeshGroup.children.pop();
            if (child.geometry) child.geometry.dispose();
        }

        // Materiais de madeira estilizada
        const woodMat = new THREE.MeshStandardMaterial({
            color: 0x8b5a2b,
            roughness: 0.7,
            metalness: 0.1
        });

        const blockMat = new THREE.MeshStandardMaterial({
            color: 0x6e451f,
            roughness: 0.8
        });

        const boardThickness = Math.min(2.0, alt * 0.15);
        const blockHeight = alt - 2 * boardThickness;

        // 1. Tábua superior (Deck Superior) - Várias ripas longitudinais
        const numSlats = Math.max(5, Math.floor(larg / 18));
        const slatWidth = (larg - (numSlats - 1) * 2) / numSlats;

        for (let i = 0; i < numSlats; i++) {
            const slatGeo = new THREE.BoxGeometry(comp, boardThickness, slatWidth);
            const slat = new THREE.Mesh(slatGeo, woodMat);
            const posZ = i * (slatWidth + 2) + slatWidth / 2;
            slat.position.set(comp / 2, alt - boardThickness / 2, posZ);
            slat.castShadow = true;
            slat.receiveShadow = true;
            this.palletMeshGroup.add(slat);
        }

        // 2. Blocos ou travessas intermediárias
        const numBlocksX = 3;
        const numBlocksZ = 3;
        const blockWidth = 10;
        const blockLength = 10;

        for (let bx = 0; bx < numBlocksX; bx++) {
            for (let bz = 0; bz < numBlocksZ; bz++) {
                const blockGeo = new THREE.BoxGeometry(blockLength, blockHeight, blockWidth);
                const block = new THREE.Mesh(blockGeo, blockMat);
                const posX = bx === 0 ? blockLength / 2 : bx === 1 ? comp / 2 : comp - blockLength / 2;
                const posZ = bz === 0 ? blockWidth / 2 : bz === 1 ? larg / 2 : larg - blockWidth / 2;
                block.position.set(posX, boardThickness + blockHeight / 2, posZ);
                block.castShadow = true;
                block.receiveShadow = true;
                this.palletMeshGroup.add(block);
            }
        }

        // 3. Tábuas inferiores (Deck Inferior)
        const numBottomSlats = 3;
        const bSlatWidth = 12;
        for (let i = 0; i < numBottomSlats; i++) {
            const bSlatGeo = new THREE.BoxGeometry(comp, boardThickness, bSlatWidth);
            const bSlat = new THREE.Mesh(bSlatGeo, woodMat);
            const posZ = i === 0 ? bSlatWidth / 2 : i === 1 ? larg / 2 : larg - bSlatWidth / 2;
            bSlat.position.set(comp / 2, boardThickness / 2, posZ);
            bSlat.castShadow = true;
            bSlat.receiveShadow = true;
            this.palletMeshGroup.add(bSlat);
        }

        // 4. Zona de Overhang Visual (se houver overhang > 0)
        if (overhang > 0) {
            const ohComp = comp + 2 * overhang;
            const ohLarg = larg + 2 * overhang;

            const ohGeo = new THREE.BoxGeometry(ohComp, 0.4, ohLarg);
            const ohMat = new THREE.MeshBasicMaterial({
                color: 0x38bdf8,
                transparent: true,
                opacity: 0.15,
                side: THREE.DoubleSide
            });
            const ohMesh = new THREE.Mesh(ohGeo, ohMat);
            ohMesh.position.set(comp / 2, alt + 0.2, larg / 2);

            const edges = new THREE.EdgesGeometry(ohGeo);
            const lineMat = new THREE.LineDashedMaterial({
                color: 0x38bdf8,
                dashSize: 4,
                gapSize: 2,
                linewidth: 2
            });
            const ohLines = new THREE.LineSegments(edges, lineMat);
            ohLines.computeLineDistances();
            ohMesh.add(ohLines);

            this.palletMeshGroup.add(ohMesh);
        }

        // Atualiza centro do alvo da câmera
        this.controls.target.set(comp / 2, alt / 2 + 30, larg / 2);
        this.gridHelper.position.set(comp / 2, -0.1, larg / 2);

        this.renderDimensions();
    }

    /**
     * Atualiza as malhas 3D das caixas na cena.
     */
    updateBoxes(boxesData, palletAlt) {
        this.boxesData = boxesData;

        // Limpa caixas anteriores
        while (this.boxesMeshGroup.children.length > 0) {
            const child = this.boxesMeshGroup.children.pop();
            if (child.geometry) child.geometry.dispose();
        }

        if (!boxesData || boxesData.length === 0) return;

        // Materiais padrão para caixas
        const baseCardboardMat = new THREE.MeshStandardMaterial({
            color: 0xd4a373,
            roughness: 0.6,
            metalness: 0.05
        });

        const highlightMat = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            roughness: 0.4,
            metalness: 0.1,
            emissive: 0x0284c7,
            emissiveIntensity: 0.2
        });

        const xrayMat = new THREE.MeshStandardMaterial({
            color: 0x0284c7,
            transparent: true,
            opacity: 0.35,
            roughness: 0.1,
            metalness: 0.1
        });

        const filterVal = (this.activeLayerFilter !== 'all' && this.activeLayerFilter !== 'none')
            ? parseInt(this.activeLayerFilter, 10)
            : this.activeLayerFilter;

        boxesData.forEach((boxData, index) => {
            let isHidden = false;

            if (this.animationState.isAnimating && index > this.animationState.currentBoxIndex) {
                isHidden = true;
            } else if (filterVal === 'none') {
                isHidden = true;
            } else if (filterVal !== 'all' && Number(boxData.camada) !== Number(filterVal)) {
                isHidden = true;
            }

            if (isHidden) return;

            const geo = new THREE.BoxGeometry(boxData.dimX, boxData.dimY, boxData.dimZ);

            let mat = baseCardboardMat;
            if (this.viewMode === 'xray') {
                mat = xrayMat;
            } else if (boxData.isSelected) {
                mat = highlightMat;
            }

            const mesh = new THREE.Mesh(geo, mat);

            // Posição final da caixa com suporte a vista em camadas (explodida)
            let posY = palletAlt + boxData.y;
            if (this.viewMode === 'layers') {
                // Separação vertical das camadas no modo explodido
                const layerOffset = (boxData.camada - 1) * 15;
                posY += layerOffset;
            }

            mesh.position.set(boxData.x, posY, boxData.z);
            mesh.castShadow = (this.viewMode !== 'xray');
            mesh.receiveShadow = true;
            mesh.userData = { ...boxData };

            // Borda visual nítida (Edges)
            const edges = new THREE.EdgesGeometry(geo);
            const edgeColor = (this.viewMode === 'technical') ? 0x38bdf8 : 0x4a3728;
            const lineMat = new THREE.LineBasicMaterial({
                color: boxData.isSelected ? 0x38bdf8 : edgeColor,
                linewidth: boxData.isSelected ? 2 : 1
            });
            const wireframe = new THREE.LineSegments(edges, lineMat);
            mesh.add(wireframe);

            // Adiciona rótulo numérico no topo da caixa (para o modo técnico ou normal)
            if (this.viewMode === 'technical' || boxData.dimX > 15) {
                const numberLabel = this.createNumberBadge(boxData.id);
                numberLabel.position.set(0, boxData.dimY / 2 + 0.2, 0);
                numberLabel.rotation.x = -Math.PI / 2;
                mesh.add(numberLabel);
            }

            this.boxesMeshGroup.add(mesh);
        });
    }

    /**
     * Cria um badge 2D/Canvas como textura para numerar as caixas visualmente.
     */
    createNumberBadge(number) {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(32, 32, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#38bdf8';
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 26px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(number.toString(), 32, 32);

        const texture = new THREE.CanvasTexture(canvas);
        const planeGeo = new THREE.PlaneGeometry(12, 12);
        const planeMat = new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
        return new THREE.Mesh(planeGeo, planeMat);
    }

    /**
     * Atualiza as linhas e marcadores de dimensão visual (Cotas 3D).
     */
    renderDimensions() {
        while (this.dimensionsGroup.children.length > 0) {
            const child = this.dimensionsGroup.children.pop();
            if (child.geometry) child.geometry.dispose();
        }

        if (this.viewMode === 'xray') return;

        const { comp, larg, alt } = this.palletDimensions;

        // Material para linhas de medida
        const lineMat = new THREE.LineDashedMaterial({
            color: 0x38bdf8,
            dashSize: 3,
            gapSize: 2,
            linewidth: 2
        });

        // Linha Comprimento (X)
        const pointsComp = [
            new THREE.Vector3(0, 0.5, larg + 10),
            new THREE.Vector3(comp, 0.5, larg + 10)
        ];
        const geoComp = new THREE.BufferGeometry().setFromPoints(pointsComp);
        const lineComp = new THREE.Line(geoComp, lineMat);
        lineComp.computeLineDistances();
        this.dimensionsGroup.add(lineComp);

        // Linha Largura (Z)
        const pointsLarg = [
            new THREE.Vector3(comp + 10, 0.5, 0),
            new THREE.Vector3(comp + 10, 0.5, larg)
        ];
        const geoLarg = new THREE.BufferGeometry().setFromPoints(pointsLarg);
        const lineLarg = new THREE.Line(geoLarg, lineMat);
        lineLarg.computeLineDistances();
        this.dimensionsGroup.add(lineLarg);
    }

    /**
     * Atualiza a malha fantasma para o arrasto de caixas.
     */
    setGhostPosition(x, y, z, dimX, dimY, dimZ, isValid) {
        if (!this.ghostMesh) return;

        this.ghostMesh.scale.set(dimX, dimY, dimZ);
        this.ghostMesh.position.set(x, y, z);
        this.ghostMesh.material = isValid ? this.ghostMaterialValid : this.ghostMaterialInvalid;
        this.ghostMesh.visible = true;
    }

    hideGhost() {
        if (this.ghostMesh) this.ghostMesh.visible = false;
    }

    /**
     * Controles de Câmera
     */
    setCameraPreset(type) {
        const { comp, larg, alt } = this.palletDimensions;
        const target = new THREE.Vector3(comp / 2, alt + 30, larg / 2);
        const dist = Math.max(comp, larg) * 1.8;

        let newPos = new THREE.Vector3();

        switch (type) {
            case 'top': // Vista de cima
                newPos.set(target.x, target.y + dist * 1.5, target.z + 0.1);
                break;
            case 'front': // Vista frontal
                newPos.set(target.x, target.y + 20, target.z + dist);
                break;
            case 'side': // Vista lateral
                newPos.set(target.x + dist, target.y + 20, target.z);
                break;
            case '3d':
            case 'reset':
            default:
                newPos.set(target.x + dist * 0.8, target.y + dist * 0.8, target.z + dist * 0.9);
                break;
        }

        this.tweenCamera(newPos, target);
    }

    tweenCamera(targetPos, targetLookAt) {
        const startPos = this.camera.position.clone();
        const startTarget = this.controls.target.clone();
        const duration = 600; // ms
        const startTime = performance.now();

        const animateTween = (now) => {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const ease = 1 - Math.pow(1 - progress, 3); // Cubic ease out

            this.camera.position.lerpVectors(startPos, targetPos, ease);
            this.controls.target.lerpVectors(startTarget, targetLookAt, ease);
            this.controls.update();

            if (progress < 1) {
                requestAnimationFrame(animateTween);
            }
        };

        requestAnimationFrame(animateTween);
    }

    /**
     * Alterna os Modos de Visualização
     */
    setViewMode(mode) {
        this.viewMode = mode;
        this.updateBoxes(this.boxesData, this.palletDimensions.alt);
        this.renderDimensions();
    }

    setLayerFilter(filter) {
        this.activeLayerFilter = filter;
        this.updateBoxes(this.boxesData, this.palletDimensions.alt);
    }

    /**
     * Animação de Empilhamento (Montar Palete)
     */
    startAssemblyAnimation(onComplete = null) {
        this.animationState.isAnimating = true;
        this.animationState.currentBoxIndex = 0;
        this.animationState.onComplete = onComplete;
        this.animationState.lastTick = performance.now();
    }

    pauseAssemblyAnimation() {
        this.animationState.isAnimating = false;
    }

    resetAssemblyAnimation() {
        this.animationState.isAnimating = false;
        this.animationState.currentBoxIndex = this.boxesData.length - 1;
        this.updateBoxes(this.boxesData, this.palletDimensions.alt);
    }

    setAnimationSpeed(speedMs) {
        this.animationState.speed = speedMs;
    }

    /**
     * Loop principal de renderização
     */
    animateLoop() {
        requestAnimationFrame((now) => this.animateLoop(now));

        this.controls.update();

        // Lógica da Animação de Montagem
        if (this.animationState.isAnimating && this.boxesData.length > 0) {
            const now = performance.now();
            if (now - this.animationState.lastTick >= this.animationState.speed) {
                this.animationState.lastTick = now;
                this.animationState.currentBoxIndex++;

                this.updateBoxes(this.boxesData, this.palletDimensions.alt);

                if (this.animationState.currentBoxIndex >= this.boxesData.length - 1) {
                    this.animationState.isAnimating = false;
                    if (this.animationState.onComplete) this.animationState.onComplete();
                }
            }
        }

        this.renderer.render(this.scene, this.camera);
    }

    onWindowResize() {
        if (!this.container) return;
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    /**
     * Captura uma screenshot em alta resolução da cena 3D para exportação de imagem.
     */
    captureScreenshot() {
        this.renderer.render(this.scene, this.camera);
        return this.renderer.domElement.toDataURL('image/png');
    }
}

window.PalletScene3D = PalletScene3D;
