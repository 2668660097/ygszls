/**
 * 部件数据定义 - 点击模型时显示的信息
 */
const componentData = {
    mainPipe: {
        name: '主管道', icon: '🔧',
        data: {
            '管道直径': { value: 'DN200', status: 'normal' },
            '壁厚': { value: '12.5 mm', status: 'normal' },
            '材质': { value: 'X65钢', status: 'normal' },
            '流量': { value: '1196 L/min', status: 'normal' },
            '压力': { value: '2.5 MPa', status: 'normal' },
            '温度': { value: '23.6°C', status: 'normal' },
            '腐蚀程度': { value: '轻微', status: 'good' },
            '运行状态': { value: '正常', status: 'good' }
        }
    },
    flange: {
        name: '法兰连接', icon: '⚙️',
        data: {
            '法兰类型': { value: 'WN对焊', status: 'normal' },
            '公称压力': { value: 'PN16', status: 'normal' },
            '螺栓数量': { value: '8个', status: 'normal' },
            '密封状态': { value: '良好', status: 'good' },
            '泄漏检测': { value: '无泄漏', status: 'good' }
        }
    },
    sensorRing: {
        name: '监测传感器', icon: '📡',
        data: {
            '传感器ID': { value: 'SNR-' + Math.floor(Math.random() * 1000), status: 'normal' },
            '类型': { value: '压力/温度复合', status: 'normal' },
            '采样频率': { value: '100 Hz', status: 'normal' },
            '信号强度': { value: '98%', status: 'good' },
            '电池电量': { value: '85%', status: 'normal' }
        }
    },
    support: {
        name: '管道支架', icon: '🏗️',
        data: {
            '支架类型': { value: '固定支架', status: 'normal' },
            '承载能力': { value: '5000 kg', status: 'normal' },
            '位移量': { value: '0.02 mm', status: 'good' },
            '锈蚀程度': { value: '无', status: 'good' }
        }
    },
    anode: {
        name: '牺牲阳极', icon: '⚡',
        data: {
            '阳极类型': { value: '锌合金', status: 'normal' },
            '剩余质量': { value: '78%', status: 'normal' },
            '保护电流': { value: '2.3 A', status: 'normal' },
            '保护电位': { value: '-1.05 V', status: 'good' }
        }
    },
    stressPoint: {
        name: '应力监测点', icon: '🔥',
        data: {
            '当前应力': { value: '185 MPa', status: 'warning' },
            '最大应力': { value: '220 MPa', status: 'danger' },
            '安全系数': { value: '1.35', status: 'warning' },
            '建议': { value: '加强监测', status: 'warning' }
        }
    },
    geoPoint: {
        name: '地质监测点', icon: '🏔️',
        data: {
            '监测点ID': { value: 'GEO-' + Math.floor(Math.random() * 100), status: 'normal' },
            '水平位移': { value: '0.12 mm', status: 'good' },
            '垂直位移': { value: '0.45 mm', status: 'warning' },
            '沉降速率': { value: '0.02 mm/月', status: 'normal' }
        }
    },
    sensorBody: {
        name: '智能传感器', icon: '🖥️',
        data: {
            '设备型号': { value: 'IoT-SNS-200', status: 'normal' },
            'CPU使用率': { value: '23%', status: 'good' },
            '网络延迟': { value: '12 ms', status: 'good' },
            '运行时间': { value: '2847 小时', status: 'normal' }
        }
    },
    antenna: {
        name: '通信天线', icon: '📶',
        data: {
            '频率': { value: '2.4 GHz', status: 'normal' },
            '信号强度': { value: '-45 dBm', status: 'good' },
            '传输速率': { value: '54 Mbps', status: 'normal' }
        }
    }
};

/**
 * 3D交互查看器
 */
class InteractiveViewer {
    constructor() {
        this.container = document.getElementById('viewport');
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.currentModel = null;
        this.clickableObjects = [];
        this.selectedObject = null;
        this.autoRotate = false;
        this.infoPopup = document.getElementById('infoPopup');
        
        this.init();
    }
    
    init() {
        if (typeof THREE === 'undefined') {
            console.error('Three.js未加载');
            return;
        }
        
        this.setupScene();
        this.setupRenderer();
        this.setupCamera();
        this.setupControls();
        this.setupLights();
        this.createParticles();
        this.setupEvents();
        this.loadModel('pipeline');
        this.animate();
        this.addLog('系统初始化完成');
    }
    
    setupScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0a0f1a);
        this.scene.fog = new THREE.FogExp2(0x0a0f1a, 0.012);
    }
    
    setupRenderer() {
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.container.appendChild(this.renderer.domElement);
    }
    
    setupCamera() {
        const aspect = this.container.clientWidth / this.container.clientHeight;
        this.camera = new THREE.PerspectiveCamera(50, aspect, 0.1, 1000);
        this.camera.position.set(10, 8, 10);
    }
    
    setupControls() {
        if (typeof THREE.OrbitControls !== 'undefined') {
            this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
            this.controls.enableDamping = true;
            this.controls.dampingFactor = 0.08;
            this.controls.minDistance = 3;
            this.controls.maxDistance = 50;
        }
    }
    
    setupLights() {
        this.scene.add(new THREE.AmbientLight(0x404060, 0.5));
        
        const mainLight = new THREE.DirectionalLight(0xffffff, 1.5);
        mainLight.position.set(10, 15, 10);
        mainLight.castShadow = true;
        this.scene.add(mainLight);
        
        this.blueLight = new THREE.PointLight(0x00ffc8, 2, 20);
        this.blueLight.position.set(-5, 5, 5);
        this.scene.add(this.blueLight);
        
        const purpleLight = new THREE.PointLight(0x8844ff, 1.5, 15);
        purpleLight.position.set(5, -3, -5);
        this.scene.add(purpleLight);
    }
    
    createParticles() {
        const count = 200;
        const geo = new THREE.BufferGeometry();
        const pos = new Float32Array(count * 3);
        for (let i = 0; i < count * 3; i++) pos[i] = (Math.random() - 0.5) * 40;
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const mat = new THREE.PointsMaterial({ color: 0x00ffc8, size: 0.05, transparent: true, opacity: 0.5 });
        this.particles = new THREE.Points(geo, mat);
        this.scene.add(this.particles);
    }
    
    setupEvents() {
        this.renderer.domElement.addEventListener('click', (e) => this.onClick(e));
        this.renderer.domElement.addEventListener('mousemove', (e) => this.onMouseMove(e));
        window.addEventListener('resize', () => this.onResize());
        
        document.getElementById('resetBtn').addEventListener('click', () => this.resetCamera());
        document.getElementById('rotateBtn').addEventListener('click', () => this.toggleAutoRotate());
        document.getElementById('screenshotBtn').addEventListener('click', () => this.takeScreenshot());
        document.getElementById('fullscreenBtn').addEventListener('click', () => this.toggleFullscreen());
        
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.loadModel(e.target.dataset.model);
            });
        });
        
        const uploadZone = document.getElementById('uploadZone');
        const fileInput = document.getElementById('fileInput');
        uploadZone.addEventListener('click', () => fileInput.click());
        uploadZone.addEventListener('dragover', e => e.preventDefault());
        uploadZone.addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files[0]) this.loadGLB(e.dataTransfer.files[0]); });
        fileInput.addEventListener('change', e => { if (e.target.files[0]) this.loadGLB(e.target.files[0]); });
    }
    
    onClick(event) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const intersects = this.raycaster.intersectObjects(this.clickableObjects, true);
        
        if (intersects.length > 0) {
            let target = intersects[0].object;
            while (target && !target.userData.componentType) target = target.parent;
            if (target && target.userData.componentType) {
                this.showInfoPopup(target.userData.componentType, event);
                this.highlightObject(target);
                this.addLog('查看: ' + (componentData[target.userData.componentType]?.name || '部件'));
            }
        } else {
            this.hideInfoPopup();
        }
    }
    
    onMouseMove(event) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const intersects = this.raycaster.intersectObjects(this.clickableObjects, true);
        this.renderer.domElement.style.cursor = intersects.length > 0 ? 'pointer' : 'grab';
    }
    
    highlightObject(target) {
        if (this.selectedObject) {
            this.selectedObject.traverse(child => {
                if (child.isMesh && child.userData.origEmissive !== undefined) {
                    child.material.emissiveIntensity = child.userData.origEmissive;
                }
            });
        }
        this.selectedObject = target;
        target.traverse(child => {
            if (child.isMesh) {
                child.userData.origEmissive = child.material.emissiveIntensity || 0;
                child.material.emissiveIntensity = 1;
            }
        });
    }
    
    showInfoPopup(componentType, event) {
        const data = componentData[componentType];
        if (!data) return;
        
        document.getElementById('popupIcon').textContent = data.icon;
        document.getElementById('popupTitle').textContent = data.name;
        
        let html = '';
        for (const [key, val] of Object.entries(data.data)) {
            const cls = val.status === 'good' ? 'good' : val.status === 'warning' ? 'warning' : val.status === 'danger' ? 'danger' : '';
            html += `<div class="info-row"><span class="label">${key}</span><span class="value ${cls}">${val.value}</span></div>`;
        }
        document.getElementById('popupContent').innerHTML = html;
        
        const rect = this.container.getBoundingClientRect();
        let x = event.clientX - rect.left + 15;
        let y = event.clientY - rect.top - 30;
        if (x + 250 > rect.width) x = event.clientX - rect.left - 260;
        if (y < 0) y = 10;
        if (y + 200 > rect.height) y = rect.height - 220;
        
        this.infoPopup.style.left = x + 'px';
        this.infoPopup.style.top = y + 'px';
        this.infoPopup.classList.add('show');
    }
    
    hideInfoPopup() {
        this.infoPopup.classList.remove('show');
        if (this.selectedObject) {
            this.selectedObject.traverse(child => {
                if (child.isMesh && child.userData.origEmissive !== undefined) {
                    child.material.emissiveIntensity = child.userData.origEmissive;
                }
            });
            this.selectedObject = null;
        }
    }
    
    loadModel(type) {
        if (this.currentModel) this.scene.remove(this.currentModel);
        this.clickableObjects = [];
        this.hideInfoPopup();
        
        let model;
        switch(type) {
            case 'pipeline': model = this.createPipeline(); break;
            case 'sensor': model = this.createSensor(); break;
            case 'terrain': model = this.createTerrain(); break;
            case 'stress': model = this.createStress(); break;
            case 'protection': model = this.createProtection(); break;
            default: model = this.createPipeline();
        }
        
        this.scene.add(model);
        this.currentModel = model;
        this.centerAndFit(model);
        
        const names = { pipeline: '管道基础段模型', sensor: '智能传感器模型', terrain: '地理地形模型', stress: 'FEA应力分析模型', protection: '阴极保护模型' };
        document.getElementById('modelName').textContent = names[type] || '模型';
        document.getElementById('modelStatus').textContent = '点击模型部件查看详情';
        this.addLog('加载: ' + names[type]);
    }
    
    centerAndFit(model) {
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        model.position.sub(center);
        
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        this.camera.position.set(maxDim * 2, maxDim * 1.5, maxDim * 2);
        if (this.controls) { this.controls.target.set(0, 0, 0); this.controls.update(); }
    }
    
    createPipeline() {
        const group = new THREE.Group();
        const pipeMat = new THREE.MeshStandardMaterial({ color: 0x2c5aa0, metalness: 0.9, roughness: 0.1, emissive: 0x001133, emissiveIntensity: 0.2 });
        
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 8, 32), pipeMat);
        pipe.rotation.z = Math.PI / 2;
        pipe.userData.componentType = 'mainPipe';
        group.add(pipe);
        this.clickableObjects.push(pipe);
        
        for (let i = -3; i <= 3; i += 1.5) {
            const ringGrp = new THREE.Group();
            const ringMat = new THREE.MeshStandardMaterial({ color: 0x00ffc8, emissive: 0x00ffc8, emissiveIntensity: 0.5 });
            const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.04, 16, 32), ringMat);
            ring.rotation.y = Math.PI / 2;
            ringGrp.add(ring);
            ringGrp.position.x = i;
            ringGrp.userData.componentType = 'sensorRing';
            group.add(ringGrp);
            this.clickableObjects.push(ringGrp);
        }
        
        const flangeMat = new THREE.MeshStandardMaterial({ color: 0x444444, metalness: 0.9, roughness: 0.1, emissive: 0x111111, emissiveIntensity: 0.1 });
        [-3.9, 3.9].forEach(x => {
            const fg = new THREE.Group();
            const f = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.15, 32), flangeMat);
            f.rotation.z = Math.PI / 2;
            fg.add(f);
            for (let j = 0; j < 8; j++) {
                const a = (j / 8) * Math.PI * 2;
                const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 8), flangeMat);
                b.position.set(0, Math.cos(a) * 0.5, Math.sin(a) * 0.5);
                b.rotation.z = Math.PI / 2;
                fg.add(b);
            }
            fg.position.x = x;
            fg.userData.componentType = 'flange';
            group.add(fg);
            this.clickableObjects.push(fg);
        });
        
        const supportMat = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0x111111, emissiveIntensity: 0.1 });
        [-2, 2].forEach(x => {
            const sg = new THREE.Group();
            const s = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2, 0.15), supportMat);
            s.position.y = -1.2;
            sg.add(s);
            const base = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.6), supportMat);
            base.position.y = -2.25;
            sg.add(base);
            sg.position.x = x;
            sg.userData.componentType = 'support';
            group.add(sg);
            this.clickableObjects.push(sg);
        });
        
        return group;
    }
    
    createSensor() {
        const group = new THREE.Group();
        
        const bodyGrp = new THREE.Group();
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1a1a2e, metalness: 0.8, roughness: 0.2, emissive: 0x0a0a1a, emissiveIntensity: 0.2 });
        bodyGrp.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1.5, 1), bodyMat));
        
        const screenMat = new THREE.MeshStandardMaterial({ color: 0x00ffc8, emissive: 0x00ffc8, emissiveIntensity: 0.8 });
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), screenMat);
        screen.position.z = 0.51;
        bodyGrp.add(screen);
        
        [0x00ff00, 0x00ff00, 0xffaa00].forEach((c, i) => {
            const led = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.8 }));
            led.position.set(-0.2 + i * 0.15, -0.5, 0.51);
            bodyGrp.add(led);
        });
        
        bodyGrp.userData.componentType = 'sensorBody';
        group.add(bodyGrp);
        this.clickableObjects.push(bodyGrp);
        
        const antGrp = new THREE.Group();
        const antMat = new THREE.MeshStandardMaterial({ color: 0x888888, emissive: 0x222222, emissiveIntensity: 0.1 });
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 8), antMat);
        ant.position.y = 0.4;
        antGrp.add(ant);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 0.5 }));
        tip.position.y = 0.85;
        antGrp.add(tip);
        antGrp.position.set(0.3, 0.75, 0);
        antGrp.userData.componentType = 'antenna';
        group.add(antGrp);
        this.clickableObjects.push(antGrp);
        
        return group;
    }
    
    createTerrain() {
        const group = new THREE.Group();
        
        const tGeo = new THREE.PlaneGeometry(10, 10, 30, 30);
        const pos = tGeo.attributes.position.array;
        for (let i = 2; i < pos.length; i += 3) pos[i] = Math.sin(pos[i-2] * 0.5) * Math.cos(pos[i-1] * 0.5) * 1.5;
        tGeo.computeVertexNormals();
        const terrain = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ color: 0x1a3a2a, wireframe: true, emissive: 0x0a1a0a, emissiveIntensity: 0.2 }));
        terrain.rotation.x = -Math.PI / 2;
        terrain.position.y = -2;
        group.add(terrain);
        
        [[0,0], [2,2], [-2,1], [1,-2], [-1.5,-1.5]].forEach(([x, z], i) => {
            const pg = new THREE.Group();
            const y = Math.sin(x * 0.5) * Math.cos(z * 0.5) * 1.5;
            const c = i === 1 || i === 3 ? 0xffaa00 : 0x00ff88;
            pg.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.5 })));
            const line = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2, 8), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.3, transparent: true, opacity: 0.6 }));
            line.position.y = -1;
            pg.add(line);
            pg.position.set(x, y, z);
            pg.userData.componentType = 'geoPoint';
            group.add(pg);
            this.clickableObjects.push(pg);
        });
        
        return group;
    }
    
    createStress() {
        const group = new THREE.Group();
        
        const pGeo = new THREE.CylinderGeometry(0.35, 0.35, 6, 32, 20);
        const colors = [];
        const posAttr = pGeo.attributes.position;
        for (let i = 0; i < posAttr.count; i++) {
            const x = posAttr.getX(i);
            const s = Math.abs(Math.sin(x * 2)) * 0.5 + Math.random() * 0.3;
            if (s > 0.7) colors.push(1, 0.2, 0.4);
            else if (s > 0.4) colors.push(1, 0.7, 0);
            else colors.push(0, 1, 0.5);
        }
        pGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        const pipe = new THREE.Mesh(pGeo, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.7, roughness: 0.3, emissive: 0x111111, emissiveIntensity: 0.2 }));
        pipe.rotation.z = Math.PI / 2;
        pipe.userData.componentType = 'mainPipe';
        group.add(pipe);
        this.clickableObjects.push(pipe);
        
        [-2, -0.5, 1, 2.5].forEach((x) => {
            const pg = new THREE.Group();
            const s = Math.abs(Math.sin(x * 2));
            const c = s > 0.5 ? 0xff3366 : (s > 0.3 ? 0xffaa00 : 0x00ff88);
            const mat = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.5 });
            const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 8), mat);
            arrow.position.y = 0.15;
            pg.add(arrow);
            const line = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), mat);
            line.position.y = 0.55;
            pg.add(line);
            pg.position.set(x, 0.5, 0);
            pg.userData.componentType = 'stressPoint';
            group.add(pg);
            this.clickableObjects.push(pg);
        });
        
        return group;
    }
    
    createProtection() {
        const group = new THREE.Group();
        
        const pipeMat = new THREE.MeshStandardMaterial({ color: 0x555555, metalness: 0.8, emissive: 0x111111, emissiveIntensity: 0.2 });
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 6, 32), pipeMat);
        pipe.rotation.z = Math.PI / 2;
        pipe.userData.componentType = 'mainPipe';
        group.add(pipe);
        this.clickableObjects.push(pipe);
        
        [-2, 0, 2].forEach(x => {
            const ag = new THREE.Group();
            const anodeMat = new THREE.MeshStandardMaterial({ color: 0xffa500, emissive: 0xffa500, emissiveIntensity: 0.3 });
            ag.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.8), anodeMat));
            const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 1.2, 0), new THREE.Vector3(0, 0.6, 0.3), new THREE.Vector3(0, 0, 0));
            const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.02, 8, false), new THREE.MeshStandardMaterial({ color: 0x00ffc8, emissive: 0x00ffc8, emissiveIntensity: 0.5 }));
            ag.add(tube);
            ag.position.set(x, -1.2, 0);
            ag.userData.componentType = 'anode';
            group.add(ag);
            this.clickableObjects.push(ag);
        });
        
        return group;
    }
    
    loadGLB(file) {
        if (!file.name.match(/\.(glb|gltf)$/i)) { alert('请上传GLB或GLTF文件'); return; }
        if (typeof THREE.GLTFLoader === 'undefined') { alert('GLTFLoader未加载'); return; }
        
        const loader = new THREE.GLTFLoader();
        const url = URL.createObjectURL(file);
        document.getElementById('modelName').textContent = file.name;
        document.getElementById('modelStatus').textContent = '加载中...';
        
        loader.load(url, (gltf) => {
            URL.revokeObjectURL(url);
            if (this.currentModel) this.scene.remove(this.currentModel);
            this.clickableObjects = [];
            
            const model = gltf.scene;
            model.traverse(node => {
                if (node.isMesh) {
                    node.castShadow = true;
                    node.userData.componentType = 'mainPipe';
                    this.clickableObjects.push(node);
                }
            });
            
            this.scene.add(model);
            this.currentModel = model;
            this.centerAndFit(model);
            document.getElementById('modelStatus').textContent = 'GLB模型已加载 - 点击查看详情';
            this.addLog('加载GLB: ' + file.name);
        }, null, (err) => {
            URL.revokeObjectURL(url);
            document.getElementById('modelStatus').textContent = '加载失败';
            this.addLog('加载失败: ' + err.message);
        });
    }
    
    resetCamera() { this.camera.position.set(10, 8, 10); if (this.controls) { this.controls.target.set(0, 0, 0); this.controls.update(); } }
    toggleAutoRotate() { this.autoRotate = !this.autoRotate; document.getElementById('rotateBtn').classList.toggle('active', this.autoRotate); }
    takeScreenshot() { this.renderer.render(this.scene, this.camera); const a = document.createElement('a'); a.download = 'screenshot.png'; a.href = this.renderer.domElement.toDataURL('image/png'); a.click(); }
    toggleFullscreen() { if (!document.fullscreenElement) this.container.requestFullscreen(); else document.exitFullscreen(); }
    
    onResize() {
        this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    }
    
    addLog(msg) {
        const container = document.getElementById('logContainer');
        const time = new Date().toTimeString().slice(0, 8);
        container.innerHTML = `<div class="data-row"><span class="data-label">${time}</span><span class="data-value">${msg}</span></div>` + container.innerHTML;
        if (container.children.length > 5) container.removeChild(container.lastChild);
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        if (this.controls) this.controls.update();
        if (this.autoRotate && this.currentModel) this.currentModel.rotation.y += 0.005;
        if (this.particles) this.particles.rotation.y += 0.0003;
        if (this.blueLight) this.blueLight.intensity = 1.5 + Math.sin(Date.now() * 0.002) * 0.5;
        this.renderer.render(this.scene, this.camera);
    }
}

// 初始化
document.addEventListener('DOMContentLoaded', () => { window.viewer = new InteractiveViewer(); });
