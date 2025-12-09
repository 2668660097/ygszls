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
        this.scene.background = new THREE.Color(0x0a1628);
        this.scene.fog = new THREE.Fog(0x0a1628, 20, 100);
        
        // 添加地面网格
        const gridHelper = new THREE.GridHelper(40, 40, 0x40e0ff, 0x1a2a3a);
        gridHelper.material.opacity = 0.3;
        gridHelper.material.transparent = true;
        this.scene.add(gridHelper);
        
        // 添加坐标轴
        const axesHelper = new THREE.AxesHelper(5);
        this.scene.add(axesHelper);
    }
    
    setupRenderer() {
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true
        });
        
        const rect = this.container.getBoundingClientRect();
        this.renderer.setSize(rect.width, rect.height);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        // toneMapping 兼容旧版本
        if (THREE.ACESFilmicToneMapping) {
            this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
            this.renderer.toneMappingExposure = 1;
        }
        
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
        // 环境光
        const ambientLight = new THREE.AmbientLight(0x404040, 0.4);
        this.scene.add(ambientLight);
        
        // 主方向光
        const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
        directionalLight.position.set(50, 50, 30);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        directionalLight.shadow.camera.near = 0.5;
        directionalLight.shadow.camera.far = 200;
        directionalLight.shadow.camera.left = -50;
        directionalLight.shadow.camera.right = 50;
        directionalLight.shadow.camera.top = 50;
        directionalLight.shadow.camera.bottom = -50;
        this.scene.add(directionalLight);
        
        // 半球光
        const hemisphereLight = new THREE.HemisphereLight(0x40e0ff, 0x080820, 0.3);
        this.scene.add(hemisphereLight);
        
        // 补光
        const fillLight = new THREE.DirectionalLight(0x40e0ff, 0.3);
        fillLight.position.set(-30, 20, -30);
        this.scene.add(fillLight);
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
                    
                    // 启用阴影
                    model.traverse((child) => {
                        if (child.isMesh) {
                            child.castShadow = true;
                            child.receiveShadow = true;
                            // 保存原始材质
                            child.userData.originalMaterial = child.material.clone();
                        }
                    });
                    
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
        
        const labelPosition = new THREE.Vector3(
            config.position.x + (config.labelOffset?.x || 0),
            config.position.y + (config.labelOffset?.y || 2),
            config.position.z + (config.labelOffset?.z || 0)
        );
        
        this.labels.push({
            element: labelDiv,
            position: labelPosition,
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
            const screenPosition = label.position.clone();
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
                const distance = this.camera.position.distanceTo(label.position);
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
    
    // ===== 连接管道（可选） =====
    createConnections(connections) {
        connections.forEach(conn => {
            const fromModule = this.modules.get(conn.from);
            const toModule = this.modules.get(conn.to);
            
            if (fromModule && toModule) {
                const start = fromModule.mesh.position.clone();
                const end = toModule.mesh.position.clone();
                start.y += 1;
                end.y += 1;
                
                const points = [start, end];
                const geometry = new THREE.BufferGeometry().setFromPoints(points);
                const material = new THREE.LineBasicMaterial({
                    color: conn.color || 0x40e0ff,
                    transparent: true,
                    opacity: 0.5
                });
                
                const line = new THREE.Line(geometry, material);
                line.userData.isConnection = true;
                this.scene.add(line);
            }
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
        this.camera.position.set(15, 12, 15);
        this.controls.target.set(0, 1, 0);
        this.controls.update();
    }
    
    animate() {
        this.animationId = requestAnimationFrame(() => this.animate());
        
        const delta = this.clock.getDelta();
        
        this.controls.update();
        this.updateLabels();
        this.renderer.render(this.scene, this.camera);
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
