/**
 * 海上平台数字孪生3D查看器
 * 统一的THREE.js模型加载和渲染系统
 */

class PlatformViewer {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.loader = null;
        this.currentModel = null;
        this.container = null;
        this.animationId = null;
        
        // 模型配置
        this.modelConfig = {
            pipeline_base: {
                path: 'models/pipeline_base.glb',
                name: '管道基础段模型',
                position: [0, 0, 0],
                scale: [1, 1, 1],
                rotation: [0, 0, 0],
                fallback: () => this.createFallbackPipeline()
            },
            smart_sensor: {
                path: 'models/smart_sensor.glb',
                name: '智能传感器模型',
                position: [0, 0, 0],
                scale: [1, 1, 1], 
                rotation: [0, 0, 0],
                fallback: () => this.createFallbackSensor()
            },
            geo_terrain: {
                path: 'models/geo_terrain.glb',
                name: '地质地形模型',
                position: [0, 0, 0],
                scale: [1, 1, 1],
                rotation: [0, 0, 0],
                fallback: () => this.createFallbackTerrain()
            },
            fea_simulation: {
                path: 'models/fea_simulation.glb',
                name: 'FEA仿真模型',
                position: [0, 0, 0],
                scale: [1, 1, 1],
                rotation: [0, 0, 0],
                fallback: () => this.createFallbackStress()
            },
            cathodic_protection: {
                path: 'models/cathodic_protection.glb',
                name: '阴极保护模型',
                position: [0, 0, 0],
                scale: [1, 1, 1],
                rotation: [0, 0, 0],
                fallback: () => this.createFallbackProtection()
            }
        };
        
        this.init();
    }
    
    init() {
        this.container = document.getElementById('threejsViewport');
        if (!this.container) {
            console.error('3D viewport container not found');
            return;
        }
        
        console.log('Platform Viewer initializing...');
        
        this.setupScene();
        this.setupRenderer();
        this.setupCamera();
        this.setupControls();
        this.setupLights();
        this.setupLoader();
        this.setupEventListeners();
        
        // 开始渲染循环
        this.animate();
        
        // 加载默认模型
        this.loadModel('pipeline_base');
        
        console.log('Platform Viewer initialized successfully');
    }
    
    setupScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0f1419);
        
        // 添加雾效
        this.scene.fog = new THREE.Fog(0x0f1419, 10, 100);
        
        // 添加海面和环境
        this.createOceanFloor();
        this.createEnvironment();
    }
    
    setupRenderer() {
        this.renderer = new THREE.WebGLRenderer({ 
            antialias: true,
            alpha: true,
            preserveDrawingBuffer: true,
            powerPreference: 'high-performance'
        });
        
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        
        // 高质量渲染设置
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.outputEncoding = THREE.sRGBEncoding;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.0;
        
        // 现实渲染效果
        this.renderer.physicallyCorrectLights = true;
        this.renderer.gammaFactor = 2.2;
        this.renderer.setClearColor(0x0f1419, 1.0);
        
        this.container.appendChild(this.renderer.domElement);
    }
    
    setupCamera() {
        const aspect = this.container.clientWidth / this.container.clientHeight;
        this.camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 1000);
        this.camera.position.set(8, 5, 8);
    }
    
    setupControls() {
        if (typeof THREE.OrbitControls !== 'undefined') {
            this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
            this.controls.enableDamping = true;
            this.controls.dampingFactor = 0.05;
            this.controls.screenSpacePanning = true; // 允许平移
            this.controls.minDistance = 1;
            this.controls.maxDistance = 100;
            this.controls.maxPolarAngle = Math.PI / 1.5; // 允许更低的角度查看
            this.controls.enableZoom = true;
            this.controls.zoomSpeed = 1.2;
            this.controls.enableRotate = true;
            this.controls.rotateSpeed = 1.0;
            this.controls.enablePan = true;
            
            console.log('OrbitControls initialized successfully');
        } else {
            console.error('OrbitControls not available - interaction disabled');
        }
    }
    
    setupLights() {
        // 环境光 - 模拟天空散射
        const ambientLight = new THREE.AmbientLight(0x87ceeb, 0.3);
        this.scene.add(ambientLight);
        
        // 主太阳光 - 模拟太阳
        const sunLight = new THREE.DirectionalLight(0xfff8dc, 2.5);
        sunLight.position.set(15, 20, 10);
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.width = 4096;
        sunLight.shadow.mapSize.height = 4096;
        sunLight.shadow.camera.near = 0.1;
        sunLight.shadow.camera.far = 100;
        sunLight.shadow.camera.left = -20;
        sunLight.shadow.camera.right = 20;
        sunLight.shadow.camera.top = 20;
        sunLight.shadow.camera.bottom = -20;
        sunLight.shadow.bias = -0.0001;
        this.scene.add(sunLight);
        
        // 海上反射光 - 模拟海水反射
        const oceanReflection = new THREE.DirectionalLight(0x4682b4, 0.8);
        oceanReflection.position.set(-10, -5, -8);
        this.scene.add(oceanReflection);
        
        // 设备指示灯 - 模拟电子设备
        const deviceLight = new THREE.PointLight(0x00ffc8, 1.5, 15);
        deviceLight.position.set(0, 2, 0);
        deviceLight.castShadow = true;
        this.scene.add(deviceLight);
        
        // 警告灯 - 模拟安全警告
        const warningLight = new THREE.PointLight(0xff4444, 1.0, 8);
        warningLight.position.set(-3, 3, 3);
        this.scene.add(warningLight);
        
        // 添加半球光 - 模拟天空照明
        const hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x2f4f4f, 0.6);
        this.scene.add(hemiLight);
    }
    
    setupLoader() {
        if (typeof THREE.GLTFLoader !== 'undefined') {
            this.loader = new THREE.GLTFLoader();
            
            // 可选：添加Draco解码器
            if (typeof THREE.DRACOLoader !== 'undefined') {
                const dracoLoader = new THREE.DRACOLoader();
                dracoLoader.setDecoderPath('/js/libs/draco/');
                this.loader.setDRACOLoader(dracoLoader);
            }
        } else {
            console.error('GLTFLoader not available');
        }
    }
    
    setupEventListeners() {
        // 窗口大小变化
        window.addEventListener('resize', () => {
            this.onWindowResize();
        });
        
        // 全屏变化
        document.addEventListener('fullscreenchange', () => {
            setTimeout(() => this.onWindowResize(), 100);
        });
    }
    
    loadModel(modelKey) {
        if (!this.modelConfig[modelKey]) {
            console.error(`Model config not found: ${modelKey}`);
            return;
        }
        
        const config = this.modelConfig[modelKey];
        
        // 显示加载指示器
        this.showLoading(true);
        
        // 更新模型信息
        this.updateModelInfo(config.name, '正在加载...');
        
        if (this.loader) {
            this.loader.load(
                config.path,
                (gltf) => this.onModelLoaded(gltf, config),
                (progress) => this.onLoadProgress(progress),
                (error) => this.onLoadError(error, config)
            );
        } else {
            // 直接使用fallback模型
            console.log('Using fallback model for:', modelKey);
            this.loadFallbackModel(config);
        }
    }
    
    onModelLoaded(gltf, config) {
        console.log('Model loaded successfully:', config.name);
        
        // 移除当前模型
        if (this.currentModel) {
            this.scene.remove(this.currentModel);
        }
        
        // 设置新模型
        this.currentModel = gltf.scene;
        
        // 启用阴影
        this.currentModel.traverse((node) => {
            if (node.isMesh) {
                node.castShadow = true;
                node.receiveShadow = true;
                
                // 优化材质
                if (node.material) {
                    node.material.envMapIntensity = 0.8;
                }
            }
        });
        
        this.scene.add(this.currentModel);
        
        // 先居中模型，然后调整相机
        this.centerModel(this.currentModel);
        this.fitCameraToModel(this.currentModel);
        
        // 更新模型信息
        this.updateModelStats(this.currentModel);
        this.updateModelInfo(config.name, 'GLB模型已加载');
        
        // 隐藏加载指示器
        this.showLoading(false);
    }
    
    onLoadProgress(progress) {
        if (progress.lengthComputable) {
            const percentComplete = (progress.loaded / progress.total) * 100;
            console.log(`Loading progress: ${percentComplete.toFixed(1)}%`);
        }
    }
    
    onLoadError(error, config) {
        console.error('Model loading failed:', error);
        console.log('Loading fallback model...');
        
        this.loadFallbackModel(config);
    }
    
    loadFallbackModel(config) {
        try {
            const fallbackModel = config.fallback();
            
            if (this.currentModel) {
                this.scene.remove(this.currentModel);
            }
            
            this.scene.add(fallbackModel);
            this.currentModel = fallbackModel;
            
            // 先居中模型，然后调整相机
            this.centerModel(fallbackModel);
            this.fitCameraToModel(fallbackModel);
            this.updateModelStats(fallbackModel);
            this.updateModelInfo(config.name, '使用默认几何模型');
            
            this.showLoading(false);
        } catch (error) {
            console.error('Fallback model creation failed:', error);
            this.showLoading(false);
            this.updateModelInfo('错误', '模型加载失败');
        }
    }
    
    // Fallback模型创建器 - 高质量管道模型
    createFallbackPipeline() {
        const group = new THREE.Group();
        
        // 主管道 - 使用PBR材质
        const pipeGeometry = new THREE.CylinderGeometry(0.3, 0.3, 8, 32);
        const pipeMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x2c5aa0,
            metalness: 0.9,
            roughness: 0.15,
            envMapIntensity: 1.0
        });
        const pipe = new THREE.Mesh(pipeGeometry, pipeMaterial);
        pipe.rotation.z = Math.PI / 2;
        pipe.castShadow = true;
        pipe.receiveShadow = true;
        
        // 法兰 - 铸铁效果
        const flangeGeometry = new THREE.CylinderGeometry(0.5, 0.5, 0.2, 16);
        const flangeMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x4a4a4a,
            metalness: 0.95,
            roughness: 0.05,
            envMapIntensity: 1.2
        });
        
        const flange1 = new THREE.Mesh(flangeGeometry, flangeMaterial);
        const flange2 = new THREE.Mesh(flangeGeometry, flangeMaterial);
        flange1.position.x = -3.8;
        flange2.position.x = 3.8;
        flange1.rotation.z = Math.PI / 2;
        flange2.rotation.z = Math.PI / 2;
        flange1.castShadow = true;
        flange2.castShadow = true;
        
        // 螺栓细节
        for (let i = 0; i < 8; i++) {
            const boltGeometry = new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8);
            const boltMaterial = new THREE.MeshStandardMaterial({ 
                color: 0x2a2a2a,
                metalness: 0.8,
                roughness: 0.2
            });
            const angle = (i / 8) * Math.PI * 2;
            const bolt1 = new THREE.Mesh(boltGeometry, boltMaterial);
            const bolt2 = new THREE.Mesh(boltGeometry, boltMaterial);
            
            bolt1.position.set(-3.8, Math.cos(angle) * 0.4, Math.sin(angle) * 0.4);
            bolt2.position.set(3.8, Math.cos(angle) * 0.4, Math.sin(angle) * 0.4);
            bolt1.rotation.z = Math.PI / 2;
            bolt2.rotation.z = Math.PI / 2;
            
            group.add(bolt1, bolt2);
        }
        
        // 支撑结构 - 改进设计
        const supportGeometry = new THREE.BoxGeometry(0.15, 2.5, 0.15);
        const supportMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x5a5a5a,
            metalness: 0.7,
            roughness: 0.4
        });
        
        const support1 = new THREE.Mesh(supportGeometry, supportMaterial);
        const support2 = new THREE.Mesh(supportGeometry, supportMaterial);
        support1.position.set(-2.5, -1.25, 0);
        support2.position.set(2.5, -1.25, 0);
        support1.castShadow = true;
        support2.castShadow = true;
        
        // 添加基座平台
        const baseGeometry = new THREE.BoxGeometry(6, 0.2, 1.5);
        const baseMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x3a3a3a,
            metalness: 0.6,
            roughness: 0.5
        });
        const base = new THREE.Mesh(baseGeometry, baseMaterial);
        base.position.y = -2.5;
        base.castShadow = true;
        base.receiveShadow = true;
        
        // 添加管道标识
        const labelGeometry = new THREE.PlaneGeometry(1, 0.3);
        const labelMaterial = new THREE.MeshStandardMaterial({ 
            color: 0xffff00,
            side: THREE.DoubleSide
        });
        const label = new THREE.Mesh(labelGeometry, labelMaterial);
        label.position.set(0, 0.6, 0);
        label.rotation.x = -Math.PI / 6;
        
        group.add(pipe, flange1, flange2, support1, support2, base, label);
        return group;
    }
    
    createOceanFloor() {
        // 海面
        const oceanGeometry = new THREE.PlaneGeometry(100, 100);
        const oceanMaterial = new THREE.MeshStandardMaterial({
            color: 0x006994,
            transparent: true,
            opacity: 0.7,
            metalness: 0.1,
            roughness: 0.1,
            side: THREE.DoubleSide
        });
        
        const ocean = new THREE.Mesh(oceanGeometry, oceanMaterial);
        ocean.rotation.x = -Math.PI / 2;
        ocean.position.y = -5;
        ocean.receiveShadow = true;
        this.scene.add(ocean);
        
        // 海底
        const seaFloorGeometry = new THREE.PlaneGeometry(120, 120);
        const seaFloorMaterial = new THREE.MeshStandardMaterial({
            color: 0x2d5016,
            roughness: 0.9,
            metalness: 0.1
        });
        
        const seaFloor = new THREE.Mesh(seaFloorGeometry, seaFloorMaterial);
        seaFloor.rotation.x = -Math.PI / 2;
        seaFloor.position.y = -8;
        seaFloor.receiveShadow = true;
        this.scene.add(seaFloor);
    }
    
    createEnvironment() {
        // 添加一些环境细节，如远山、云彩等
        const cloudGeometry = new THREE.SphereGeometry(2, 8, 8);
        const cloudMaterial = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.3
        });
        
        for (let i = 0; i < 5; i++) {
            const cloud = new THREE.Mesh(cloudGeometry, cloudMaterial);
            cloud.position.set(
                (Math.random() - 0.5) * 50,
                Math.random() * 10 + 15,
                (Math.random() - 0.5) * 50
            );
            cloud.scale.setScalar(Math.random() * 2 + 1);
            this.scene.add(cloud);
        }
    }
    
    createFallbackSensor() {
        const group = new THREE.Group();
        
        // 传感器主体
        const sensorGeometry = new THREE.BoxGeometry(0.4, 0.6, 0.4);
        const sensorMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x00ff88,
            metalness: 0.6,
            roughness: 0.4
        });
        const sensor = new THREE.Mesh(sensorGeometry, sensorMaterial);
        sensor.castShadow = true;
        
        // 天线
        const antennaGeometry = new THREE.CylinderGeometry(0.02, 0.02, 0.8, 8);
        const antennaMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x40e0ff,
            metalness: 0.9,
            roughness: 0.1
        });
        const antenna = new THREE.Mesh(antennaGeometry, antennaMaterial);
        antenna.position.y = 0.7;
        
        // LED指示灯
        const ledGeometry = new THREE.SphereGeometry(0.05, 8, 8);
        const ledMaterial = new THREE.MeshStandardMaterial({ 
            color: 0xff0000,
            emissive: 0xff0000,
            emissiveIntensity: 0.3,
            metalness: 0.1,
            roughness: 0.9
        });
        const led = new THREE.Mesh(ledGeometry, ledMaterial);
        led.position.y = 0.35;
        
        // 电缆
        const cableGeometry = new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8);
        const cableMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x333333,
            metalness: 0.2,
            roughness: 0.8
        });
        const cable = new THREE.Mesh(cableGeometry, cableMaterial);
        cable.position.set(0.3, -0.5, 0);
        cable.rotation.z = Math.PI / 6;
        
        group.add(sensor, antenna, led, cable);
        return group;
    }
    
    createFallbackTerrain() {
        const group = new THREE.Group();
        
        // 地形平面
        const terrainGeometry = new THREE.PlaneGeometry(12, 12, 32, 32);
        const terrainMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x2d5016,
            roughness: 0.8,
            metalness: 0.1
        });
        
        const terrain = new THREE.Mesh(terrainGeometry, terrainMaterial);
        terrain.rotation.x = -Math.PI / 2;
        terrain.receiveShadow = true;
        
        // 添加高度变化
        const vertices = terrain.geometry.attributes.position.array;
        for (let i = 0; i < vertices.length; i += 3) {
            vertices[i + 2] = Math.sin(vertices[i] * 0.3) * Math.cos(vertices[i + 1] * 0.3) * 0.8;
        }
        terrain.geometry.attributes.position.needsUpdate = true;
        terrain.geometry.computeVertexNormals();
        
        // 水面
        const waterGeometry = new THREE.PlaneGeometry(20, 20);
        const waterMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x006994,
            transparent: true,
            opacity: 0.8,
            metalness: 0.1,
            roughness: 0.1
        });
        const water = new THREE.Mesh(waterGeometry, waterMaterial);
        water.rotation.x = -Math.PI / 2;
        water.position.y = -1;
        
        group.add(terrain, water);
        return group;
    }
    
    createFallbackStress() {
        const group = new THREE.Group();
        
        // 应力分析管道
        const pipeGeometry = new THREE.CylinderGeometry(0.3, 0.3, 6, 16);
        const pipeMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x0088ff,
            metalness: 0.8,
            roughness: 0.2
        });
        const pipe = new THREE.Mesh(pipeGeometry, pipeMaterial);
        pipe.rotation.z = Math.PI / 2;
        pipe.castShadow = true;
        
        // 应力点
        const stressColors = [0xff0000, 0xffff00, 0x00ff00, 0x0000ff, 0xff8800];
        const stressPositions = [
            [-2.5, 0, 0.4], [-1, 0, -0.3], [0, 0, 0.35], 
            [1, 0, -0.25], [2.5, 0, 0.3]
        ];
        
        stressPositions.forEach((pos, i) => {
            const pointGeometry = new THREE.SphereGeometry(0.1, 8, 8);
            const pointMaterial = new THREE.MeshStandardMaterial({ 
                color: stressColors[i],
                emissive: stressColors[i],
                emissiveIntensity: 0.3,
                metalness: 0.2,
                roughness: 0.8
            });
            const point = new THREE.Mesh(pointGeometry, pointMaterial);
            point.position.set(...pos);
            
            // 应力向量线
            const lineGeometry = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(...pos),
                new THREE.Vector3(pos[0], pos[1] + 0.5, pos[2])
            ]);
            const line = new THREE.Line(
                lineGeometry,
                new THREE.LineBasicMaterial({ color: stressColors[i] })
            );
            
            group.add(point, line);
        });
        
        group.add(pipe);
        return group;
    }
    
    createFallbackProtection() {
        const group = new THREE.Group();
        
        // 主管道
        const mainPipe = new THREE.Mesh(
            new THREE.CylinderGeometry(0.25, 0.25, 6, 12),
            new THREE.MeshStandardMaterial({ 
                color: 0x666666,
                metalness: 0.8,
                roughness: 0.3
            })
        );
        mainPipe.rotation.z = Math.PI / 2;
        mainPipe.castShadow = true;
        
        // 阳极
        const anodePositions = [[-2, -1.2, -0.5], [0, -1.2, -0.5], [2, -1.2, -0.5]];
        anodePositions.forEach((pos, i) => {
            const anodeGeometry = new THREE.BoxGeometry(0.2, 0.2, 0.8);
            const anodeMaterial = new THREE.MeshStandardMaterial({ 
                color: 0xffa500,
                metalness: 0.7,
                roughness: 0.4
            });
            const anode = new THREE.Mesh(anodeGeometry, anodeMaterial);
            anode.position.set(...pos);
            anode.castShadow = true;
            
            // 连接线
            const lineGeometry = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(pos[0], 0, 0),
                new THREE.Vector3(...pos)
            ]);
            const line = new THREE.Line(
                lineGeometry,
                new THREE.LineBasicMaterial({ color: 0x40e0ff, linewidth: 2 })
            );
            
            // 电流效果（粒子）
            const particleGeometry = new THREE.BufferGeometry();
            const particleCount = 20;
            const positions = new Float32Array(particleCount * 3);
            
            for (let j = 0; j < particleCount; j++) {
                positions[j * 3] = pos[0] + (Math.random() - 0.5) * 0.5;
                positions[j * 3 + 1] = pos[1] + Math.random() * 1.2;
                positions[j * 3 + 2] = pos[2] + (Math.random() - 0.5) * 0.5;
            }
            
            particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            
            const particles = new THREE.Points(
                particleGeometry,
                new THREE.PointsMaterial({
                    color: 0x40e0ff,
                    size: 0.02,
                    transparent: true,
                    opacity: 0.6
                })
            );
            
            group.add(anode, line, particles);
        });
        
        group.add(mainPipe);
        return group;
    }
    
    centerModel(model) {
        // 计算模型边界框
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        
        // 将模型移动到原点
        model.position.sub(center);
        
        console.log(`Model centered at origin from position (${center.x.toFixed(2)}, ${center.y.toFixed(2)}, ${center.z.toFixed(2)})`);
    }
    
    fitCameraToModel(model) {
        // 重新计算已居中模型的边界框
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const maxDimension = Math.max(size.x, size.y, size.z);
        
        // 计算合适的相机距离
        const distance = maxDimension * 3;
        const fov = this.camera.fov * (Math.PI / 180);
        const cameraDistance = Math.max(distance, maxDimension / (2 * Math.tan(fov / 2)));
        
        // 设置相机位置 - 确保看向原点
        this.camera.position.set(
            cameraDistance * 0.7,
            cameraDistance * 0.5,
            cameraDistance * 0.7
        );
        
        // 相机目标设为原点
        const target = new THREE.Vector3(0, 0, 0);
        this.camera.lookAt(target);
        
        if (this.controls) {
            this.controls.target.copy(target);
            this.controls.update();
        }
        
        console.log(`Camera positioned at (${this.camera.position.x.toFixed(1)}, ${this.camera.position.y.toFixed(1)}, ${this.camera.position.z.toFixed(1)}), looking at origin`);
    }
    
    updateModelInfo(name, status) {
        const titleElement = document.getElementById('modelTitle');
        const subtitleElement = document.getElementById('modelSubtitle');
        
        if (titleElement) titleElement.textContent = name;
        if (subtitleElement) subtitleElement.textContent = status;
    }
    
    updateModelStats(model) {
        let vertexCount = 0;
        let triangleCount = 0;
        
        model.traverse((node) => {
            if (node.isMesh && node.geometry) {
                const geometry = node.geometry;
                if (geometry.attributes.position) {
                    vertexCount += geometry.attributes.position.count;
                }
                if (geometry.index) {
                    triangleCount += geometry.index.count / 3;
                }
            }
        });
        
        // 更新统计显示
        const polygonsElement = document.getElementById('statPolygons');
        const verticesElement = document.getElementById('statVertices');
        
        if (polygonsElement) {
            polygonsElement.textContent = Math.floor(triangleCount).toLocaleString();
        }
        if (verticesElement) {
            verticesElement.textContent = vertexCount.toLocaleString();
        }
        
        console.log(`Model stats - Vertices: ${vertexCount}, Triangles: ${Math.floor(triangleCount)}`);
    }
    
    showLoading(show) {
        const loadingElement = document.getElementById('loadingIndicator');
        if (loadingElement) {
            loadingElement.style.display = show ? 'flex' : 'none';
        }
    }
    
    animate() {
        this.animationId = requestAnimationFrame(() => this.animate());
        
        if (this.controls) {
            this.controls.update();
        }
        
        // 取消自动旋转，让用户手动控制
        // 只保留微妙的呼吸动画效果
        if (this.currentModel) {
            const time = Date.now() * 0.001;
            this.currentModel.position.y = Math.sin(time * 0.5) * 0.02;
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
    
    resetCamera() {
        if (this.currentModel) {
            this.fitCameraToModel(this.currentModel);
        }
        // 强制重置尺寸，防止初始化时容器尺寸不对导致模型偏离
        this.onWindowResize();
    }
    
    takeScreenshot() {
        const canvas = this.renderer.domElement;
        const link = document.createElement('a');
        link.download = `platform-model-${Date.now()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    }
    
    loadCustomModel(file) {
        const url = URL.createObjectURL(file);
        
        this.showLoading(true);
        this.updateModelInfo('自定义模型', '正在加载...');
        
        if (this.loader) {
            this.loader.load(
                url,
                (gltf) => {
                    URL.revokeObjectURL(url);
                    
                    if (this.currentModel) {
                        this.scene.remove(this.currentModel);
                    }
                    
                    this.currentModel = gltf.scene;
                    this.currentModel.position.set(0, 0, 0);
                    this.currentModel.scale.set(1, 1, 1);
                    
                    this.scene.add(this.currentModel);
                    this.fitCameraToModel(this.currentModel);
                    this.updateModelStats(this.currentModel);
                    this.updateModelInfo(`自定义模型: ${file.name}`, 'GLB文件已加载');
                    this.showLoading(false);
                },
                (progress) => this.onLoadProgress(progress),
                (error) => {
                    URL.revokeObjectURL(url);
                    console.error('Custom model loading failed:', error);
                    this.showLoading(false);
                    this.updateModelInfo('加载失败', error.message);
                }
            );
        }
    }
    
    dispose() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        
        if (this.renderer) {
            this.renderer.dispose();
        }
        
        if (this.scene) {
            this.scene.clear();
        }
    }
}

// 全局实例
window.platformViewer = null;

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        window.platformViewer = new PlatformViewer();
    }, 200);
});
