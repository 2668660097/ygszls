/**
 * Three.js 3D场景设置和GLB模型加载器
 */

class DigitalTwinViewer {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.loader = null;
        this.currentModel = null;
        this.container = null;
        this.animationId = null;
        
        // 模型配置 - 修复路径问题
        this.modelConfig = {
            pipeline_base: {
                name: '管道基础段模型',
                path: './models/pipeline_base.glb',
                position: [0, 0, 0],
                scale: [1, 1, 1],
                rotation: [0, 0, 0],
                fallback: this.createFallbackModel.bind(this, 'pipeline')
            },
            smart_sensor: {
                name: '智能传感器节点',
                path: './models/smart_sensor.glb',
                position: [0, 0, 0],
                scale: [1.2, 1.2, 1.2],
                rotation: [0, 0, 0],
                fallback: this.createFallbackModel.bind(this, 'sensor')
            },
            geo_terrain: {
                name: '地理地形模型',
                path: './models/geo_terrain.glb',
                position: [0, -2, 0],
                scale: [0.8, 0.8, 0.8],
                rotation: [0, 0, 0],
                fallback: this.createFallbackModel.bind(this, 'terrain')
            },
            fea_simulation: {
                name: '有限元应力分析',
                path: './models/fea_simulation.glb',
                position: [0, 0, 0],
                scale: [1, 1, 1],
                rotation: [0, 0, 0],
                fallback: this.createFallbackModel.bind(this, 'stress')
            },
            cathodic_protection: {
                name: '阴极保护系统',
                path: './models/cathodic_protection.glb',
                position: [0, 0, 0],
                scale: [1, 1, 1],
                rotation: [0, 0, 0],
                fallback: this.createFallbackModel.bind(this, 'protection')
            }
        };
        
        this.init();
    }
    
    init() {
        this.container = document.getElementById('threejs-container') || document.getElementById('threejsViewport');
        if (!this.container) {
            console.error('Three.js container not found');
            return;
        }
        
        console.log('Three.js container found:', this.container.id);
        
        this.setupScene();
        this.setupRenderer();
        this.setupCamera();
        this.setupControls();
        this.setupLights();
        this.setupLoader();
        this.setupEventListeners();
        
        // 加载默认模型
        this.loadModel('pipeline_base');
        
        // 开始渲染循环
        this.animate();
        
        console.log('Digital Twin Viewer initialized');
    }
    
    setupScene() {
        this.scene = new THREE.Scene();
        
        // 设置背景
        this.scene.background = new THREE.Color(0x0c1420);
        
        // 添加雾效
        this.scene.fog = new THREE.Fog(0x0c1420, 50, 200);
        
        // 添加网格地面
        this.addGridHelper();
    }
    
    setupRenderer() {
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true
        });
        
        const rect = this.container.getBoundingClientRect();
        this.renderer.setSize(rect.width, rect.height);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        
        // 启用阴影
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        
        // 设置色调映射
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1;
        
        this.container.appendChild(this.renderer.domElement);
    }
    
    setupCamera() {
        const rect = this.container.getBoundingClientRect();
        this.camera = new THREE.PerspectiveCamera(
            75, 
            rect.width / rect.height, 
            0.1, 
            1000
        );
        
        this.camera.position.set(10, 8, 10);
        this.camera.lookAt(0, 0, 0);
    }
    
    setupControls() {
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.screenSpacePanning = false;
        this.controls.minDistance = 3;
        this.controls.maxDistance = 100;
        this.controls.maxPolarAngle = Math.PI / 2;
    }
    
    setupLights() {
        // 环境光
        const ambientLight = new THREE.AmbientLight(0x404040, 0.4);
        this.scene.add(ambientLight);
        
        // 主方向光
        const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
        directionalLight.position.set(10, 10, 5);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        directionalLight.shadow.camera.near = 0.5;
        directionalLight.shadow.camera.far = 50;
        this.scene.add(directionalLight);
        
        // 辅助光
        const hemisphereLight = new THREE.HemisphereLight(0x40e0ff, 0x0c1420, 0.3);
        this.scene.add(hemisphereLight);
        
        // 点光源（模拟传感器LED）
        const pointLight = new THREE.PointLight(0x00ff88, 0.8, 30);
        pointLight.position.set(0, 5, 0);
        this.scene.add(pointLight);
    }
    
    setupLoader() {
        this.loader = new THREE.GLTFLoader();
        
        // 可选：添加Draco解码器
        // const dracoLoader = new THREE.DRACOLoader();
        // dracoLoader.setDecoderPath('/path/to/draco/');
        // this.loader.setDRACOLoader(dracoLoader);
    }
    
    addGridHelper() {
        const gridHelper = new THREE.GridHelper(20, 20, 0x40e0ff, 0x2d3748);
        gridHelper.material.opacity = 0.3;
        gridHelper.material.transparent = true;
        this.scene.add(gridHelper);
        
        // 坐标轴辅助器
        const axesHelper = new THREE.AxesHelper(5);
        this.scene.add(axesHelper);
    }
    
    loadModel(modelKey) {
        if (!this.modelConfig[modelKey]) {
            console.error(`Model config not found: ${modelKey}`);
            return;
        }
        
        const config = this.modelConfig[modelKey];
        this.showLoading(true);
        
        // 更新标题
        document.getElementById('modelTitle').textContent = config.name;
        
        this.loader.load(
            config.path,
            (gltf) => {
                this.onModelLoaded(gltf, config);
            },
            (progress) => {
                this.onLoadProgress(progress);
            },
            (error) => {
                this.onLoadError(error, config.path);
            }
        );
    }
    
    loadCustomModel(file) {
        this.showLoading(true);
        
        const url = URL.createObjectURL(file);
        
        document.getElementById('modelTitle').textContent = `自定义模型: ${file.name}`;
        
        this.loader.load(
            url,
            (gltf) => {
                this.onModelLoaded(gltf, {
                    name: file.name,
                    position: [0, 0, 0],
                    scale: [1, 1, 1],
                    rotation: [0, 0, 0]
                });
                URL.revokeObjectURL(url);
            },
            (progress) => {
                this.onLoadProgress(progress);
            },
            (error) => {
                this.onLoadError(error, file.name);
                URL.revokeObjectURL(url);
            }
        );
    }
    
    onModelLoaded(gltf, config) {
        // 移除当前模型
        if (this.currentModel) {
            this.scene.remove(this.currentModel);
        }
        
        const model = gltf.scene;
        
        // 应用配置
        model.position.set(...config.position);
        model.scale.set(...config.scale);
        model.rotation.set(...config.rotation);
        
        // 启用阴影
        model.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                
                // 优化材质
                if (child.material) {
                    child.material.needsUpdate = true;
                }
            }
        });
        
        // 添加到场景
        this.scene.add(model);
        this.currentModel = model;
        
        // 调整相机视角
        this.fitCameraToModel(model);
        
        // 更新模型信息
        this.updateModelInfo(gltf);
        
        this.showLoading(false);
        
        console.log(`Model loaded: ${config.name}`);
    }
    
    onLoadProgress(progress) {
        if (progress.lengthComputable) {
            const percentComplete = (progress.loaded / progress.total) * 100;
            console.log(`Loading progress: ${percentComplete.toFixed(1)}%`);
        }
    }
    
    onLoadError(error, modelPath) {
        console.error('Model loading failed:', error);
        console.log('Attempting to load fallback model...');
        
        // 尝试加载fallback模型
        const currentModelKey = Object.keys(this.modelConfig).find(key => 
            this.modelConfig[key].path === modelPath
        );
        
        if (currentModelKey && this.modelConfig[currentModelKey].fallback) {
            const fallbackModel = this.modelConfig[currentModelKey].fallback();
            if (fallbackModel) {
                const config = this.modelConfig[currentModelKey];
                
                // 应用配置到fallback模型
                fallbackModel.position.set(...config.position);
                fallbackModel.scale.set(...config.scale);
                fallbackModel.rotation.set(...config.rotation);
                
                // 移除当前模型并添加fallback
                if (this.currentModel) {
                    this.scene.remove(this.currentModel);
                }
                
                this.scene.add(fallbackModel);
                this.currentModel = fallbackModel;
                
                // 调整相机
                this.fitCameraToModel(fallbackModel);
                
                // 更新模型信息
                const modelInfo = document.getElementById('modelInfo');
                modelInfo.textContent = `使用默认模型 (GLB文件未找到)`;
                modelInfo.style.color = '#ffaa00';
                
                this.showLoading(false);
                return;
            }
        }
        
        // 如果fallback也失败，显示错误
        this.showLoading(false);
        const modelInfo = document.getElementById('modelInfo');
        modelInfo.textContent = `加载失败: ${modelPath}`;
        modelInfo.style.color = '#ff3366';
        
        setTimeout(() => {
            modelInfo.style.color = '';
        }, 3000);
    }
    
    // 创建fallback模型
    createFallbackModel(type) {
        const group = new THREE.Group();
        
        switch (type) {
            case 'pipeline':
                // 创建管道模型
                const pipeGeometry = new THREE.CylinderGeometry(0.3, 0.3, 8, 16);
                const pipeMaterial = new THREE.MeshLambertMaterial({ color: 0x40e0ff });
                const pipe = new THREE.Mesh(pipeGeometry, pipeMaterial);
                pipe.rotation.z = Math.PI / 2;
                
                // 添加法兰
                const flangeGeometry = new THREE.CylinderGeometry(0.5, 0.5, 0.2, 12);
                const flangeMaterial = new THREE.MeshLambertMaterial({ color: 0x888888 });
                const flange1 = new THREE.Mesh(flangeGeometry, flangeMaterial);
                const flange2 = new THREE.Mesh(flangeGeometry, flangeMaterial);
                flange1.position.x = -3.8;
                flange2.position.x = 3.8;
                flange1.rotation.z = Math.PI / 2;
                flange2.rotation.z = Math.PI / 2;
                
                group.add(pipe, flange1, flange2);
                break;
                
            case 'sensor':
                // 创建传感器模型
                const sensorGeometry = new THREE.BoxGeometry(0.4, 0.6, 0.4);
                const sensorMaterial = new THREE.MeshLambertMaterial({ color: 0x00ff88 });
                const sensor = new THREE.Mesh(sensorGeometry, sensorMaterial);
                
                // LED指示灯
                const ledGeometry = new THREE.SphereGeometry(0.05, 8, 8);
                const ledMaterial = new THREE.MeshLambertMaterial({ 
                    color: 0xff0000,
                    emissive: 0xff0000,
                    emissiveIntensity: 0.3
                });
                const led = new THREE.Mesh(ledGeometry, ledMaterial);
                led.position.y = 0.35;
                
                group.add(sensor, led);
                break;
                
            case 'terrain':
                // 创建地形模型
                const terrainGeometry = new THREE.PlaneGeometry(10, 10, 32, 32);
                const terrainMaterial = new THREE.MeshLambertMaterial({ 
                    color: 0x654321,
                    wireframe: false
                });
                const terrain = new THREE.Mesh(terrainGeometry, terrainMaterial);
                terrain.rotation.x = -Math.PI / 2;
                
                // 添加高度变化
                const vertices = terrain.geometry.attributes.position.array;
                for (let i = 0; i < vertices.length; i += 3) {
                    vertices[i + 2] = Math.sin(vertices[i] * 0.5) * Math.cos(vertices[i + 1] * 0.5) * 0.5;
                }
                terrain.geometry.attributes.position.needsUpdate = true;
                
                group.add(terrain);
                break;
                
            case 'stress':
                // 创建应力分析模型
                const stressPipe = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.3, 0.3, 6, 16),
                    new THREE.MeshLambertMaterial({ color: 0x0088ff })
                );
                stressPipe.rotation.z = Math.PI / 2;
                
                // 应力点
                const stressColors = [0xff0000, 0xffff00, 0x00ff00, 0x0000ff];
                const stressPositions = [[-2, 0, 0.4], [-0.5, 0, -0.3], [0.5, 0, 0.4], [2, 0, -0.3]];
                
                stressPositions.forEach((pos, i) => {
                    const stressPoint = new THREE.Mesh(
                        new THREE.SphereGeometry(0.08, 8, 8),
                        new THREE.MeshLambertMaterial({ 
                            color: stressColors[i],
                            emissive: stressColors[i],
                            emissiveIntensity: 0.2
                        })
                    );
                    stressPoint.position.set(...pos);
                    group.add(stressPoint);
                });
                
                group.add(stressPipe);
                break;
                
            case 'protection':
                // 创建阴极保护模型
                const mainPipe = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.25, 0.25, 6, 12),
                    new THREE.MeshLambertMaterial({ color: 0x666666 })
                );
                mainPipe.rotation.z = Math.PI / 2;
                
                // 阳极
                const anodePositions = [[-2, -1, -0.5], [0, -1, -0.5], [2, -1, -0.5]];
                anodePositions.forEach(pos => {
                    const anode = new THREE.Mesh(
                        new THREE.BoxGeometry(0.2, 0.2, 0.8),
                        new THREE.MeshLambertMaterial({ color: 0xffa500 })
                    );
                    anode.position.set(...pos);
                    
                    // 连接线
                    const lineGeometry = new THREE.BufferGeometry().setFromPoints([
                        new THREE.Vector3(pos[0], 0, 0),
                        new THREE.Vector3(...pos)
                    ]);
                    const line = new THREE.Line(
                        lineGeometry,
                        new THREE.LineBasicMaterial({ color: 0x40e0ff })
                    );
                    
                    group.add(anode, line);
                });
                
                group.add(mainPipe);
                break;
        }
        
        return group;
    }
    
    fitCameraToModel(model) {
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3()).length();
        const center = box.getCenter(new THREE.Vector3());
        
        // 调整相机位置
        const distance = size * 1.5;
        this.camera.position.copy(center);
        this.camera.position.x += distance;
        this.camera.position.y += distance * 0.5;
        this.camera.position.z += distance;
        
        this.camera.lookAt(center);
        this.controls.target.copy(center);
        this.controls.update();
    }
    
    updateModelInfo(gltf) {
        let vertices = 0;
        let triangles = 0;
        
        gltf.scene.traverse((child) => {
            if (child.isMesh && child.geometry) {
                if (child.geometry.attributes.position) {
                    vertices += child.geometry.attributes.position.count;
                }
                if (child.geometry.index) {
                    triangles += child.geometry.index.count / 3;
                } else if (child.geometry.attributes.position) {
                    triangles += child.geometry.attributes.position.count / 3;
                }
            }
        });
        
        const modelInfo = document.getElementById('modelInfo');
        modelInfo.textContent = `多边形数: ${Math.floor(triangles)} | 顶点数: ${vertices}`;
        modelInfo.style.color = '';
    }
    
    showLoading(show) {
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) {
            overlay.style.display = show ? 'flex' : 'none';
        }
    }
    
    setupEventListeners() {
        // 窗口大小调整
        window.addEventListener('resize', () => {
            this.onWindowResize();
        });
        
        // 模型选择
        const modelOptions = document.querySelectorAll('.model-option');
        modelOptions.forEach(option => {
            option.addEventListener('click', (e) => {
                const modelKey = e.currentTarget.dataset.model;
                this.selectModel(modelKey);
                this.loadModel(modelKey);
            });
        });
        
        // 控制按钮
        document.getElementById('resetView')?.addEventListener('click', () => {
            this.resetCamera();
        });
        
        document.getElementById('fullscreen')?.addEventListener('click', () => {
            this.toggleFullscreen();
        });
        
        document.getElementById('uploadModel')?.addEventListener('click', () => {
            document.getElementById('fileInput').click();
        });
        
        // 文件上传
        const fileInput = document.getElementById('fileInput');
        const uploadZone = document.getElementById('uploadZone');
        
        fileInput?.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file && (file.name.endsWith('.glb') || file.name.endsWith('.gltf'))) {
                this.loadCustomModel(file);
            }
        });
        
        uploadZone?.addEventListener('click', () => {
            fileInput.click();
        });
        
        // 拖拽上传
        uploadZone?.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadZone.classList.add('dragover');
        });
        
        uploadZone?.addEventListener('dragleave', () => {
            uploadZone.classList.remove('dragover');
        });
        
        uploadZone?.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadZone.classList.remove('dragover');
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                const file = files[0];
                if (file.name.endsWith('.glb') || file.name.endsWith('.gltf')) {
                    this.loadCustomModel(file);
                }
            }
        });
    }
    
    selectModel(modelKey) {
        // 更新UI状态
        document.querySelectorAll('.model-option').forEach(option => {
            option.classList.remove('active');
        });
        
        const activeOption = document.querySelector(`[data-model="${modelKey}"]`);
        if (activeOption) {
            activeOption.classList.add('active');
        }
    }
    
    resetCamera() {
        this.camera.position.set(10, 8, 10);
        this.controls.target.set(0, 0, 0);
        this.controls.update();
    }
    
    toggleFullscreen() {
        if (!document.fullscreenElement) {
            this.container.requestFullscreen();
        } else {
            document.exitFullscreen();
        }
    }
    
    onWindowResize() {
        if (!this.container) return;
        
        const rect = this.container.getBoundingClientRect();
        this.camera.aspect = rect.width / rect.height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(rect.width, rect.height);
    }
    
    animate() {
        this.animationId = requestAnimationFrame(() => {
            this.animate();
        });
        
        // 更新控制器
        this.controls.update();
        
        // 旋转当前模型（可选）
        if (this.currentModel) {
            this.currentModel.rotation.y += 0.001;
        }
        
        // 渲染场景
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
    }
}

// 全局实例
let digitalTwinViewer = null;

// 初始化函数
function initDigitalTwinViewer() {
    digitalTwinViewer = new DigitalTwinViewer();
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    // 延迟初始化，确保所有资源加载完成
    setTimeout(initDigitalTwinViewer, 100);
});
