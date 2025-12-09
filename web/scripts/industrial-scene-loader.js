/**
 * 工业设备数字孪生场景加载器
 * 支持多模块加载、交互、数据展示
 */

class IndustrialSceneLoader {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            console.error('Container not found:', containerId);
            return;
        }
        
        // Three.js 核心组件
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.loader = null;
        
        // 模块管理
        this.modules = new Map();  // id -> { mesh, config, label }
        this.labels = [];
        this.selectedModule = null;
        
        // 射线检测
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        
        // 配置
        this.config = null;
        
        // 动画
        this.animationId = null;
        this.clock = new THREE.Clock();
        
        // 科技感效果
        this.glowingObjects = [];
        this.energyLines = [];
        this.time = 0;
        
        this.init();
    }
    
    init() {
        this.setupScene();
        this.setupRenderer();
        this.setupCamera();
        this.setupControls();
        this.setupLights();
        this.setupLoader();
        this.setupEventListeners();
        this.animate();
        
        console.log('Industrial Scene Loader initialized');
    }
    
    setupScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x050a12);
        this.scene.fog = new THREE.FogExp2(0x050a12, 0.015);
        
        // 科技感地面
        this.createTechFloor();
        
        // 环境粒子效果
        this.createAmbientParticles();
    }
    
    createTechFloor() {
        // 主网格 - 大格子
        const gridHelper = new THREE.GridHelper(30, 15, 0x00ffff, 0x0a2030);
        gridHelper.material.opacity = 0.4;
        gridHelper.material.transparent = true;
        this.scene.add(gridHelper);
        
        // 细网格
        const gridHelper2 = new THREE.GridHelper(30, 60, 0x40e0ff, 0x0a1525);
        gridHelper2.material.opacity = 0.15;
        gridHelper2.material.transparent = true;
        gridHelper2.position.y = 0.01;
        this.scene.add(gridHelper2);
        
        // 发光地面圆环
        const ringGeometry = new THREE.RingGeometry(4, 4.1, 64);
        const ringMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide
        });
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.02;
        this.scene.add(ring);
        this.glowingObjects.push({ mesh: ring, baseOpacity: 0.6, pulseSpeed: 2 });
        
        // 外圈
        const ring2Geometry = new THREE.RingGeometry(6, 6.05, 64);
        const ring2 = new THREE.Mesh(ring2Geometry, ringMaterial.clone());
        ring2.rotation.x = -Math.PI / 2;
        ring2.position.y = 0.02;
        ring2.material.opacity = 0.3;
        this.scene.add(ring2);
        this.glowingObjects.push({ mesh: ring2, baseOpacity: 0.3, pulseSpeed: 1.5 });
        
        // 地面反射平面
        const floorGeometry = new THREE.PlaneGeometry(30, 30);
        const floorMaterial = new THREE.MeshStandardMaterial({
            color: 0x050810,
            metalness: 0.9,
            roughness: 0.4,
            transparent: true,
            opacity: 0.8
        });
        const floor = new THREE.Mesh(floorGeometry, floorMaterial);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -0.01;
        floor.receiveShadow = true;
        this.scene.add(floor);
    }
    
    createAmbientParticles() {
        const particleCount = 200;
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);
        
        for (let i = 0; i < particleCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 25;
            positions[i * 3 + 1] = Math.random() * 12;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 25;
            
            const color = new THREE.Color();
            color.setHSL(0.5 + Math.random() * 0.1, 0.8, 0.6);
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
        }
        
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        
        const material = new THREE.PointsMaterial({
            size: 0.05,
            vertexColors: true,
            transparent: true,
            opacity: 0.6,
            blending: THREE.AdditiveBlending
        });
        
        this.particles = new THREE.Points(geometry, material);
        this.scene.add(this.particles);
    }
    
    setupRenderer() {
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance'
        });
        
        const rect = this.container.getBoundingClientRect();
        this.renderer.setSize(rect.width, rect.height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        
        // 增强色调映射
        if (THREE.ACESFilmicToneMapping) {
            this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
            this.renderer.toneMappingExposure = 1.2;
        }
        
        // 启用物理正确光照
        this.renderer.physicallyCorrectLights = true;
        this.renderer.outputEncoding = THREE.sRGBEncoding || THREE.LinearEncoding;
        
        this.container.appendChild(this.renderer.domElement);
    }
    
    setupCamera() {
        const rect = this.container.getBoundingClientRect();
        this.camera = new THREE.PerspectiveCamera(
            60,
            rect.width / rect.height,
            0.1,
            500
        );
        this.camera.position.set(15, 12, 15);
        this.camera.lookAt(0, 0, 0);
    }
    
    setupControls() {
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.screenSpacePanning = false;
        this.controls.minDistance = 5;
        this.controls.maxDistance = 80;
        this.controls.maxPolarAngle = Math.PI / 2;
        this.controls.target.set(0, 1, 0);
    }
    
    setupLights() {
        // 深色环境光
        const ambientLight = new THREE.AmbientLight(0x1a2a3a, 0.3);
        this.scene.add(ambientLight);
        
        // 主方向光 - 冷白色
        const directionalLight = new THREE.DirectionalLight(0xeef4ff, 0.8);
        directionalLight.position.set(30, 40, 20);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        directionalLight.shadow.camera.near = 0.5;
        directionalLight.shadow.camera.far = 100;
        directionalLight.shadow.camera.left = -20;
        directionalLight.shadow.camera.right = 20;
        directionalLight.shadow.camera.top = 20;
        directionalLight.shadow.camera.bottom = -20;
        directionalLight.shadow.bias = -0.0001;
        this.scene.add(directionalLight);
        
        // 半球光 - 科技感蓝绿色
        const hemisphereLight = new THREE.HemisphereLight(0x00ffff, 0x0a0a20, 0.4);
        this.scene.add(hemisphereLight);
        
        // 青色边缘光（从左侧）
        const rimLight1 = new THREE.DirectionalLight(0x00ffff, 0.5);
        rimLight1.position.set(-15, 8, 0);
        this.scene.add(rimLight1);
        
        // 紫色边缘光（从右侧）
        const rimLight2 = new THREE.DirectionalLight(0x8844ff, 0.3);
        rimLight2.position.set(15, 8, 0);
        this.scene.add(rimLight2);
        
        // 中心点光源 - 模拟核心发光
        const centerLight = new THREE.PointLight(0x00ff88, 1, 10);
        centerLight.position.set(0, 2, 0);
        this.scene.add(centerLight);
        this.centerLight = centerLight;
        // 补光点在模块加载后动态创建
    }

    createAccentLightsFromModules() {
        if (!this.modules || this.modules.size === 0) return;
        this.modules.forEach((m) => {
            const color = new THREE.Color(m.config.highlightColor || '#40e0ff');
            const light = new THREE.PointLight(color, 0.6, 5);
            light.position.set(m.mesh.position.x, 1.5, m.mesh.position.z);
            this.scene.add(light);
        });
    }

    // 自动紧凑布局：让四周模块贴近中心模块，保留指定缝隙
    autoCompactLayout(gap = 0.25) {
        const center = this.modules.get('module_4') || Array.from(this.modules.values())[0];
        if (!center) return;
        center.mesh.updateWorldMatrix(true, true);
        const centerBox = new THREE.Box3().setFromObject(center.mesh);
        
        const adjust = (id, axis, which, targetEdge) => {
            const m = this.modules.get(id);
            if (!m) return;
            m.mesh.updateWorldMatrix(true, true);
            const box = new THREE.Box3().setFromObject(m.mesh);
            let delta = 0;
            if (axis === 'z' && which === 'max') {
                const target = centerBox.min.z - gap;
                delta = target - box.max.z;
                m.mesh.position.z += delta;
            } else if (axis === 'z' && which === 'min') {
                const target = centerBox.max.z + gap;
                delta = target - box.min.z;
                m.mesh.position.z += delta;
            } else if (axis === 'x' && which === 'max') {
                const target = centerBox.min.x - gap;
                delta = target - box.max.x;
                m.mesh.position.x += delta;
            } else if (axis === 'x' && which === 'min') {
                const target = centerBox.max.x + gap;
                delta = target - box.min.x;
                m.mesh.position.x += delta;
            }
        };
        // 前后左右贴边
        adjust('module_1', 'z', 'max'); // 前：其maxZ贴中心minZ
        adjust('module_3', 'z', 'min'); // 后：其minZ贴中心maxZ
        adjust('module_2', 'x', 'max'); // 左：其maxX贴中心minX
        adjust('module_5', 'x', 'min'); // 右：其minX贴中心maxX
    }
    
    setupLoader() {
        this.loader = new THREE.GLTFLoader();
    }
    
    setupEventListeners() {
        // 窗口大小变化
        window.addEventListener('resize', () => this.onWindowResize());
        
        // 鼠标点击
        this.container.addEventListener('click', (e) => this.onMouseClick(e));
        
        // 鼠标移动（悬停效果）
        this.container.addEventListener('mousemove', (e) => this.onMouseMove(e));
        
        // 键盘快捷键
        document.addEventListener('keydown', (e) => this.onKeyDown(e));
    }
    
    // ===== 场景加载 =====
    async loadScene(configPath) {
        try {
            this.showLoading(true, '加载配置文件...');
            
            const response = await fetch(configPath);
            this.config = await response.json();
            
            console.log(`加载场景: ${this.config.sceneName}`);
            
            // 应用环境配置
            if (this.config.environment) {
                this.applyEnvironment(this.config.environment);
            }
            
            // 应用相机配置
            if (this.config.camera) {
                this.applyCamera(this.config.camera);
            }
            
            // 并行加载所有模块
            const loadPromises = this.config.modules.map((moduleConfig, index) => 
                this.loadModule(moduleConfig, index, this.config.modules.length)
            );
            
            await Promise.all(loadPromises);
            
            // 自动收紧布局
            this.autoCompactLayout(0.2);
            
            // 根据模块位置与高亮色添加补光点
            this.createAccentLightsFromModules();

            // 创建模块间连接管道（可选）
            if (this.config.connections) {
                this.createConnections(this.config.connections);
            }
            
            this.showLoading(false);
            console.log(`场景加载完成，共 ${this.config.modules.length} 个模块`);
            
            // 触发加载完成事件
            this.dispatchEvent('sceneLoaded', { moduleCount: this.config.modules.length });
            
        } catch (error) {
            console.error('场景加载失败:', error);
            this.showLoading(false);
            this.showError('场景加载失败: ' + error.message);
        }
    }
    
    applyEnvironment(env) {
        if (env.backgroundColor) {
            this.scene.background = new THREE.Color(env.backgroundColor);
        }
        if (env.fogColor) {
            this.scene.fog = new THREE.Fog(
                env.fogColor,
                env.fogNear || 20,
                env.fogFar || 100
            );
        }
    }
    
    applyCamera(cam) {
        if (cam.initialPosition) {
            this.camera.position.set(
                cam.initialPosition.x,
                cam.initialPosition.y,
                cam.initialPosition.z
            );
        }
        if (cam.target) {
            this.controls.target.set(cam.target.x, cam.target.y, cam.target.z);
        }
        if (cam.fov) {
            this.camera.fov = cam.fov;
            this.camera.updateProjectionMatrix();
        }
    }
    
    async loadModule(moduleConfig, index, total) {
        return new Promise((resolve, reject) => {
            const progress = Math.round((index / total) * 100);
            this.showLoading(true, `加载模块 ${index + 1}/${total}: ${moduleConfig.name} (${progress}%)`);
            
            this.loader.load(
                moduleConfig.modelPath,
                (gltf) => {
                    const model = gltf.scene;
                    
                    // 应用位置、旋转、缩放
                    model.position.set(
                        moduleConfig.position.x,
                        moduleConfig.position.y,
                        moduleConfig.position.z
                    );
                    
                    if (moduleConfig.rotation) {
                        const degToRad = THREE.MathUtils ? THREE.MathUtils.degToRad : THREE.Math.degToRad;
                        model.rotation.set(
                            degToRad(moduleConfig.rotation.x || 0),
                            degToRad(moduleConfig.rotation.y || 0),
                            degToRad(moduleConfig.rotation.z || 0)
                        );
                    }
                    
                    if (moduleConfig.scale) {
                        model.scale.set(
                            moduleConfig.scale.x || 1,
                            moduleConfig.scale.y || 1,
                            moduleConfig.scale.z || 1
                        );
                    }
                    
                    // 存储配置到userData
                    model.userData = {
                        id: moduleConfig.id,
                        name: moduleConfig.name,
                        data: moduleConfig.data,
                        clickable: moduleConfig.clickable,
                        highlightColor: moduleConfig.highlightColor
                    };
                    
                    // 增强材质和阴影
                    this.enhanceModelMaterials(model, moduleConfig.highlightColor);
                    
                    this.scene.add(model);
                    
                    // 创建标签
                    const label = this.createLabel(moduleConfig);
                    
                    // 存储模块
                    this.modules.set(moduleConfig.id, {
                        mesh: model,
                        config: moduleConfig,
                        label: label
                    });
                    
                    console.log(`模块加载完成: ${moduleConfig.name}`);
                    resolve(model);
                },
                (progress) => {
                    // 加载进度
                },
                (error) => {
                    console.error(`模块加载失败: ${moduleConfig.name}`, error);
                    // 创建占位模型
                    const placeholder = this.createPlaceholder(moduleConfig);
                    this.scene.add(placeholder);
                    this.modules.set(moduleConfig.id, {
                        mesh: placeholder,
                        config: moduleConfig,
                        label: this.createLabel(moduleConfig)
                    });
                    resolve(placeholder);
                }
            );
        });
    }
    
    createPlaceholder(config) {
        const geometry = new THREE.BoxGeometry(2, 2, 2);
        const material = new THREE.MeshStandardMaterial({
            color: 0x666666,
            transparent: true,
            opacity: 0.5
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(config.position.x, config.position.y + 1, config.position.z);
        mesh.userData = {
            id: config.id,
            name: config.name + ' (加载失败)',
            data: config.data,
            clickable: config.clickable,
            highlightColor: config.highlightColor,
            isPlaceholder: true
        };
        return mesh;
    }
    
    // ===== 标签系统 =====
    createLabel(config) {
        const labelContainer = document.getElementById('labels-container');
        if (!labelContainer) return null;
        
        const labelDiv = document.createElement('div');
        labelDiv.className = 'module-label';
        labelDiv.id = `label-${config.id}`;
        labelDiv.innerHTML = `
            <div class="label-header" style="border-color: ${config.highlightColor || '#40e0ff'}">
                <span class="label-icon">📦</span>
                <span class="label-title">${config.name}</span>
            </div>
            <div class="label-status">
                <span class="status-dot" style="background: #00ff88"></span>
                <span>${config.data?.['运行状态'] || '在线'}</span>
            </div>
        `;
        
        labelContainer.appendChild(labelDiv);
        
        const offset = new THREE.Vector3(
            (config.labelOffset?.x || 0),
            (config.labelOffset?.y || 2),
            (config.labelOffset?.z || 0)
        );
        
        this.labels.push({
            element: labelDiv,
            offset: offset,
            moduleId: config.id
        });
        
        // 标签点击事件
        labelDiv.addEventListener('click', () => {
            this.selectModule(config.id);
        });
        
        return labelDiv;
    }
    
    updateLabels() {
        this.labels.forEach(label => {
            const mod = this.modules.get(label.moduleId);
            if (!mod) return;
            const worldPos = mod.mesh.position.clone().add(label.offset);
            const screenPosition = worldPos.clone();
            screenPosition.project(this.camera);
            
            const rect = this.container.getBoundingClientRect();
            const x = (screenPosition.x * 0.5 + 0.5) * rect.width;
            const y = (-screenPosition.y * 0.5 + 0.5) * rect.height;
            
            // 判断是否在视野内
            if (screenPosition.z < 1 && screenPosition.z > -1) {
                label.element.style.display = 'block';
                label.element.style.left = `${x}px`;
                label.element.style.top = `${y}px`;
                
                // 根据距离调整透明度
                const distance = this.camera.position.distanceTo(worldPos);
                const opacity = Math.max(0.3, Math.min(1, 1 - (distance - 10) / 50));
                label.element.style.opacity = opacity;
            } else {
                label.element.style.display = 'none';
            }
        });
    }
    
    // ===== 交互 =====
    onMouseClick(event) {
        const rect = this.container.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        
        this.raycaster.setFromCamera(this.mouse, this.camera);
        
        // 获取所有可点击的模块
        const clickableMeshes = [];
        this.modules.forEach(module => {
            if (module.config.clickable) {
                module.mesh.traverse(child => {
                    if (child.isMesh) clickableMeshes.push(child);
                });
            }
        });
        
        const intersects = this.raycaster.intersectObjects(clickableMeshes, true);
        
        if (intersects.length > 0) {
            const clickedModule = this.findModuleFromMesh(intersects[0].object);
            if (clickedModule) {
                this.selectModule(clickedModule.userData.id);
            }
        } else {
            this.deselectAll();
        }
    }
    
    onMouseMove(event) {
        const rect = this.container.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        
        this.raycaster.setFromCamera(this.mouse, this.camera);
        
        const clickableMeshes = [];
        this.modules.forEach(module => {
            if (module.config.clickable) {
                module.mesh.traverse(child => {
                    if (child.isMesh) clickableMeshes.push(child);
                });
            }
        });
        
        const intersects = this.raycaster.intersectObjects(clickableMeshes, true);
        
        // 更新鼠标样式
        this.container.style.cursor = intersects.length > 0 ? 'pointer' : 'default';
    }
    
    findModuleFromMesh(mesh) {
        let current = mesh;
        while (current) {
            if (current.userData && current.userData.id) {
                return current;
            }
            current = current.parent;
        }
        return null;
    }
    
    selectModule(moduleId) {
        // 取消之前的选择
        this.deselectAll();
        
        const module = this.modules.get(moduleId);
        if (!module) return;
        
        this.selectedModule = moduleId;
        
        // 高亮选中模块
        this.highlightModule(moduleId, true);
        
        // 显示详情面板
        this.showModuleDetail(module.config);
        
        // 高亮对应标签
        if (module.label) {
            module.label.classList.add('selected');
        }
        
        // 触发选择事件
        this.dispatchEvent('moduleSelected', module.config);
        
        console.log('选中模块:', module.config.name);
    }
    
    deselectAll() {
        if (this.selectedModule) {
            this.highlightModule(this.selectedModule, false);
            const module = this.modules.get(this.selectedModule);
            if (module && module.label) {
                module.label.classList.remove('selected');
            }
        }
        this.selectedModule = null;
        this.hideModuleDetail();
    }
    
    highlightModule(moduleId, highlight) {
        const module = this.modules.get(moduleId);
        if (!module) return;
        
        const highlightColor = new THREE.Color(module.config.highlightColor || '#00ff88');
        
        module.mesh.traverse(child => {
            if (child.isMesh) {
                if (highlight) {
                    child.material = child.material.clone();
                    child.material.emissive = highlightColor;
                    child.material.emissiveIntensity = 0.3;
                } else if (child.userData.originalMaterial) {
                    child.material = child.userData.originalMaterial.clone();
                }
            }
        });
    }
    
    // ===== 详情面板 =====
    showModuleDetail(config) {
        let detailPanel = document.getElementById('module-detail-panel');
        
        if (!detailPanel) {
            detailPanel = document.createElement('div');
            detailPanel.id = 'module-detail-panel';
            detailPanel.className = 'detail-panel';
            document.body.appendChild(detailPanel);
        }
        
        const dataHtml = config.data ? Object.entries(config.data).map(([key, value]) => `
            <div class="detail-row">
                <span class="detail-key">${key}</span>
                <span class="detail-value">${value}</span>
            </div>
        `).join('') : '<p>暂无数据</p>';
        
        detailPanel.innerHTML = `
            <div class="detail-header" style="border-color: ${config.highlightColor || '#40e0ff'}">
                <h3>${config.name}</h3>
                <button class="detail-close" onclick="industrialScene.deselectAll()">×</button>
            </div>
            <div class="detail-body">
                <div class="detail-id">ID: ${config.id}</div>
                ${dataHtml}
            </div>
            <div class="detail-actions">
                <button class="action-btn" onclick="industrialScene.focusOnModule('${config.id}')">
                    <span>🎯</span> 聚焦
                </button>
                <button class="action-btn" onclick="industrialScene.toggleModuleVisible('${config.id}')">
                    <span>👁</span> 显隐
                </button>
            </div>
        `;
        
        detailPanel.style.display = 'block';
    }
    
    hideModuleDetail() {
        const detailPanel = document.getElementById('module-detail-panel');
        if (detailPanel) {
            detailPanel.style.display = 'none';
        }
    }
    
    // ===== 模块操作 =====
    focusOnModule(moduleId) {
        const module = this.modules.get(moduleId);
        if (!module) return;
        
        const targetPosition = module.mesh.position.clone();
        targetPosition.y += 2;
        
        // 动画移动相机
        const startPosition = this.camera.position.clone();
        const startTarget = this.controls.target.clone();
        
        const duration = 1000;
        const startTime = Date.now();
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);  // ease-out
            
            // 计算新的相机位置
            const newCameraPos = new THREE.Vector3(
                targetPosition.x + 8,
                targetPosition.y + 6,
                targetPosition.z + 8
            );
            
            this.camera.position.lerpVectors(startPosition, newCameraPos, eased);
            this.controls.target.lerpVectors(startTarget, targetPosition, eased);
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };
        
        animate();
    }
    
    toggleModuleVisible(moduleId) {
        const module = this.modules.get(moduleId);
        if (!module) return;
        
        module.mesh.visible = !module.mesh.visible;
        if (module.label) {
            module.label.style.display = module.mesh.visible ? 'block' : 'none';
        }
    }
    
    // ===== 数据更新 =====
    updateModuleData(moduleId, newData) {
        const module = this.modules.get(moduleId);
        if (!module) return;
        
        // 更新配置数据
        module.config.data = { ...module.config.data, ...newData };
        module.mesh.userData.data = module.config.data;
        
        // 如果当前选中的是这个模块，更新详情面板
        if (this.selectedModule === moduleId) {
            this.showModuleDetail(module.config);
        }
        
        // 更新标签（如果显示状态）
        if (module.label) {
            const statusEl = module.label.querySelector('.label-status span:last-child');
            if (statusEl && newData['运行状态']) {
                statusEl.textContent = newData['运行状态'];
            }
        }
    }
    
    // ===== 材质增强 =====
    enhanceModelMaterials(model, highlightColor) {
        const hColor = new THREE.Color(highlightColor || '#40e0ff');
        
        model.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                
                // 克隆材质以便修改
                if (child.material) {
                    child.material = child.material.clone();
                    
                    // 增强金属感
                    if (child.material.metalness !== undefined) {
                        child.material.metalness = Math.max(child.material.metalness, 0.3);
                        child.material.roughness = Math.min(child.material.roughness, 0.7);
                    }
                    
                    // 添加微弱的边缘发光
                    child.material.emissive = hColor.clone().multiplyScalar(0.05);
                    child.material.emissiveIntensity = 0.3;
                    
                    // 保存原始材质用于高亮切换
                    child.userData.originalMaterial = child.material.clone();
                    child.userData.highlightColor = hColor;
                }
            }
        });
    }
    
    // ===== 连接管道（科技感发光管道） =====
    createConnections(connections) {
        connections.forEach(conn => {
            const fromModule = this.modules.get(conn.from);
            const toModule = this.modules.get(conn.to);
            
            if (fromModule && toModule) {
                const start = fromModule.mesh.position.clone();
                const end = toModule.mesh.position.clone();
                start.y += 0.8;
                end.y += 0.8;
                
                // 创建曲线路径（平滑连接）
                const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
                mid.y += 0.5;
                
                const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
                const points = curve.getPoints(30);
                
                // 发光管道
                const tubeGeometry = new THREE.TubeGeometry(
                    new THREE.CatmullRomCurve3(points),
                    20, 0.03, 8, false
                );
                
                const color = new THREE.Color(conn.color || 0x40e0ff);
                const tubeMaterial = new THREE.MeshBasicMaterial({
                    color: color,
                    transparent: true,
                    opacity: 0.8
                });
                
                const tube = new THREE.Mesh(tubeGeometry, tubeMaterial);
                tube.userData.isConnection = true;
                this.scene.add(tube);
                
                // 外层发光效果
                const glowGeometry = new THREE.TubeGeometry(
                    new THREE.CatmullRomCurve3(points),
                    20, 0.06, 8, false
                );
                const glowMaterial = new THREE.MeshBasicMaterial({
                    color: color,
                    transparent: true,
                    opacity: 0.2,
                    side: THREE.BackSide
                });
                const glow = new THREE.Mesh(glowGeometry, glowMaterial);
                this.scene.add(glow);
                
                // 流动粒子
                this.createFlowParticles(points, color);
                
                // 添加到能量线列表以便动画
                this.energyLines.push({
                    tube: tube,
                    glow: glow,
                    color: color,
                    baseOpacity: 0.8
                });
            }
        });
    }
    
    createFlowParticles(pathPoints, color) {
        const particleCount = 5;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        
        for (let i = 0; i < particleCount; i++) {
            const t = i / particleCount;
            const idx = Math.floor(t * (pathPoints.length - 1));
            const point = pathPoints[idx];
            positions[i * 3] = point.x;
            positions[i * 3 + 1] = point.y;
            positions[i * 3 + 2] = point.z;
        }
        
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        
        const material = new THREE.PointsMaterial({
            color: color,
            size: 0.1,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending
        });
        
        const particles = new THREE.Points(geometry, material);
        particles.userData.pathPoints = pathPoints;
        particles.userData.particleCount = particleCount;
        this.scene.add(particles);
        
        this.energyLines.push({
            particles: particles,
            pathPoints: pathPoints,
            offset: Math.random()
        });
    }
    
    // ===== 工具方法 =====
    showLoading(show, message = '加载中...') {
        let loadingEl = document.getElementById('scene-loading');
        
        if (!loadingEl && show) {
            loadingEl = document.createElement('div');
            loadingEl.id = 'scene-loading';
            loadingEl.className = 'scene-loading';
            loadingEl.innerHTML = `
                <div class="loading-spinner"></div>
                <div class="loading-text">${message}</div>
            `;
            this.container.appendChild(loadingEl);
        }
        
        if (loadingEl) {
            loadingEl.style.display = show ? 'flex' : 'none';
            if (show) {
                loadingEl.querySelector('.loading-text').textContent = message;
            }
        }
    }
    
    showError(message) {
        console.error(message);
        // 可以添加UI错误提示
    }
    
    dispatchEvent(eventName, detail) {
        const event = new CustomEvent(eventName, { detail });
        document.dispatchEvent(event);
    }
    
    onWindowResize() {
        const rect = this.container.getBoundingClientRect();
        this.camera.aspect = rect.width / rect.height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(rect.width, rect.height);
    }
    
    onKeyDown(event) {
        switch(event.code) {
            case 'KeyR':
                this.resetCamera();
                break;
            case 'KeyF':
                if (this.selectedModule) {
                    this.focusOnModule(this.selectedModule);
                }
                break;
            case 'Escape':
                this.deselectAll();
                break;
        }
    }
    
    resetCamera() {
        const p = this.config?.camera?.initialPosition || { x: 12, y: 10, z: 12 };
        const t = this.config?.camera?.target || { x: 0, y: 1, z: 0 };
        this.camera.position.set(p.x, p.y, p.z);
        this.controls.target.set(t.x, t.y, t.z);
        this.controls.update();
    }
    
    animate() {
        this.animationId = requestAnimationFrame(() => this.animate());
        
        const delta = this.clock.getDelta();
        this.time += delta;
        
        this.controls.update();
        this.updateLabels();
        this.updateEffects();
        this.renderer.render(this.scene, this.camera);
    }
    
    updateEffects() {
        // 更新发光物体（脉冲效果）
        this.glowingObjects.forEach(obj => {
            if (obj.mesh && obj.mesh.material) {
                const pulse = Math.sin(this.time * obj.pulseSpeed) * 0.3 + 0.7;
                obj.mesh.material.opacity = obj.baseOpacity * pulse;
            }
        });
        
        // 更新中心点光源
        if (this.centerLight) {
            this.centerLight.intensity = 0.8 + Math.sin(this.time * 3) * 0.4;
        }
        
        // 更新环境粒子
        if (this.particles) {
            this.particles.rotation.y += 0.0003;
            const positions = this.particles.geometry.attributes.position.array;
            for (let i = 0; i < positions.length; i += 3) {
                positions[i + 1] += Math.sin(this.time + i) * 0.002;
            }
            this.particles.geometry.attributes.position.needsUpdate = true;
        }
        
        // 更新能量线和流动粒子
        this.energyLines.forEach(line => {
            // 管道脉冲
            if (line.tube && line.tube.material) {
                const pulse = Math.sin(this.time * 4) * 0.2 + 0.8;
                line.tube.material.opacity = line.baseOpacity * pulse;
            }
            if (line.glow && line.glow.material) {
                const pulse = Math.sin(this.time * 4) * 0.1 + 0.2;
                line.glow.material.opacity = pulse;
            }
            
            // 流动粒子动画
            if (line.particles && line.pathPoints) {
                const positions = line.particles.geometry.attributes.position.array;
                const count = line.particles.userData.particleCount;
                const pathLen = line.pathPoints.length;
                
                for (let i = 0; i < count; i++) {
                    const t = ((this.time * 0.5 + line.offset + i / count) % 1);
                    const idx = Math.floor(t * (pathLen - 1));
                    const nextIdx = Math.min(idx + 1, pathLen - 1);
                    const frac = t * (pathLen - 1) - idx;
                    
                    const p1 = line.pathPoints[idx];
                    const p2 = line.pathPoints[nextIdx];
                    
                    positions[i * 3] = p1.x + (p2.x - p1.x) * frac;
                    positions[i * 3 + 1] = p1.y + (p2.y - p1.y) * frac;
                    positions[i * 3 + 2] = p1.z + (p2.z - p1.z) * frac;
                }
                line.particles.geometry.attributes.position.needsUpdate = true;
            }
        });
    }
    
    dispose() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        
        if (this.renderer) {
            this.renderer.dispose();
        }
        
        if (this.controls) {
            this.controls.dispose();
        }
        
        // 清理标签
        this.labels.forEach(label => {
            if (label.element.parentNode) {
                label.element.parentNode.removeChild(label.element);
            }
        });
    }
}

// 全局实例
let industrialScene = null;
