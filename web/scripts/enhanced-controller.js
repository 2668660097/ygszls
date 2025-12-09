/**
 * 增强版数字孪生系统控制器
 * 实现空间分布瞬时展现、时间数据延时动画、统计数据图表展示
 */

class EnhancedDigitalTwinController {
    constructor() {
        this.isInitialized = false;
        this.spatialDataPoints = new Map();
        this.timeBasedData = {
            pressure: [],
            temperature: [],
            flow: []
        };
        this.animationQueue = [];
        this.currentModel = null;
        
        this.init();
    }
    
    init() {
        console.log('Initializing Enhanced Digital Twin Controller...');
        
        this.setupEventListeners();
        this.initializeModules();
        this.setupDataUpdateSystem();
        this.startTimeUpdater();
        
        // 延迟初始化以确保所有依赖加载完成
        setTimeout(() => {
            this.initializeSpatialOverlay();
            this.startDataAnimation();
            this.isInitialized = true;
            console.log('Enhanced Digital Twin Controller initialized successfully');
        }, 1500);
    }
    
    initializeModules() {
        // 初始化Three.js查看器
        if (typeof DigitalTwinViewer !== 'undefined') {
            this.viewer = new DigitalTwinViewer();
            // 修改容器ID
            this.viewer.container = document.getElementById('threejsViewport');
        }
        
        // 初始化图表管理器
        if (typeof ChartManager !== 'undefined') {
            this.chartManager = new ChartManager();
        }
        
        // 初始化数据模拟器
        if (typeof DataSimulator !== 'undefined') {
            this.dataSimulator = new DataSimulator();
        }
    }
    
    setupEventListeners() {
        // 模型选择标签页
        document.querySelectorAll('.model-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const modelKey = e.currentTarget.dataset.model;
                this.switchModel(modelKey);
            });
        });
        
        // 控制按钮
        document.getElementById('resetViewBtn')?.addEventListener('click', () => {
            this.resetView();
        });
        
        document.getElementById('fullscreenBtn')?.addEventListener('click', () => {
            this.toggleFullscreen();
        });
        
        document.getElementById('screenshotBtn')?.addEventListener('click', () => {
            this.takeScreenshot();
        });
        
        document.getElementById('uploadBtn')?.addEventListener('click', () => {
            document.getElementById('modelFileInput').click();
        });
        
        // 文件上传
        this.setupFileUpload();
        
        // 空间数据点交互
        this.setupSpatialInteraction();
        
        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            this.handleKeyboardShortcut(e);
        });
    }
    
    setupFileUpload() {
        const uploadArea = document.getElementById('uploadArea');
        const fileInput = document.getElementById('modelFileInput');
        
        uploadArea?.addEventListener('click', () => {
            fileInput.click();
        });
        
        fileInput?.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file && (file.name.endsWith('.glb') || file.name.endsWith('.gltf'))) {
                this.loadCustomModel(file);
            }
        });
        
        // 拖拽上传
        uploadArea?.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.style.borderColor = '#00ffc8';
            uploadArea.style.background = 'rgba(0, 255, 200, 0.1)';
        });
        
        uploadArea?.addEventListener('dragleave', () => {
            uploadArea.style.borderColor = 'rgba(0, 255, 200, 0.3)';
            uploadArea.style.background = 'transparent';
        });
        
        uploadArea?.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.style.borderColor = 'rgba(0, 255, 200, 0.3)';
            uploadArea.style.background = 'transparent';
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                const file = files[0];
                if (file.name.endsWith('.glb') || file.name.endsWith('.gltf')) {
                    this.loadCustomModel(file);
                }
            }
        });
    }
    
    // 空间分布数据 - 瞬时展现
    initializeSpatialOverlay() {
        this.spatialDataPoints.set('pressure', {
            element: document.querySelector('[data-type="pressure"]'),
            position: { x: 30, y: 40 },
            value: 2.5,
            unit: 'MPa',
            type: 'pressure'
        });
        
        this.spatialDataPoints.set('temperature', {
            element: document.querySelector('[data-type="temperature"]'),
            position: { x: 60, y: 30 },
            value: 23.6,
            unit: '°C',
            type: 'temperature'
        });
        
        this.spatialDataPoints.set('stress', {
            element: document.querySelector('[data-type="stress"]'),
            position: { x: 70, y: 60 },
            value: 185,
            unit: 'MPa',
            type: 'stress'
        });
        
        // 初始化空间数据点
        this.updateSpatialData();
    }
    
    setupSpatialInteraction() {
        document.querySelectorAll('.spatial-point').forEach(point => {
            point.addEventListener('mouseenter', () => {
                this.showSpatialTooltip(point);
            });
            
            point.addEventListener('mouseleave', () => {
                this.hideSpatialTooltip(point);
            });
            
            point.addEventListener('click', () => {
                this.focusOnSpatialPoint(point);
            });
        });
    }
    
    // 瞬时更新空间分布数据
    updateSpatialData() {
        this.spatialDataPoints.forEach((data, key) => {
            if (data.element) {
                const tooltip = data.element.querySelector('.point-tooltip');
                const indicator = data.element.querySelector('.point-indicator');
                
                if (tooltip) {
                    tooltip.innerHTML = `${this.getDataLabel(data.type)}<br>${data.value} ${data.unit}`;
                }
                
                // 根据数值调整指示器颜色和大小
                if (indicator) {
                    this.updateIndicatorStyle(indicator, data);
                }
                
                // 触发瞬时动画效果
                this.triggerInstantAnimation(data.element);
            }
        });
    }
    
    updateIndicatorStyle(indicator, data) {
        let intensity = 1;
        let color = '#00ffc8';
        
        switch (data.type) {
            case 'pressure':
                intensity = Math.min(data.value / 3.0, 1);
                color = data.value > 2.8 ? '#ffaa00' : '#00ffc8';
                break;
            case 'temperature':
                intensity = Math.min((data.value - 20) / 10, 1);
                color = data.value > 25 ? '#ff3366' : '#00ffc8';
                break;
            case 'stress':
                intensity = Math.min(data.value / 250, 1);
                color = data.value > 200 ? '#ff3366' : data.value > 150 ? '#ffaa00' : '#00ff88';
                break;
        }
        
        indicator.style.boxShadow = `0 0 ${15 + intensity * 10}px ${color}`;
        indicator.style.backgroundColor = color;
    }
    
    triggerInstantAnimation(element) {
        element.style.transform = 'scale(1.2)';
        element.style.transition = 'transform 0.2s ease';
        
        setTimeout(() => {
            element.style.transform = 'scale(1)';
        }, 200);
    }
    
    getDataLabel(type) {
        const labels = {
            pressure: '压力传感器',
            temperature: '温度传感器',
            stress: '应力监测点',
            flow: '流量传感器'
        };
        return labels[type] || '数据点';
    }
    
    // 时间数据 - 延时动画展现
    setupDataUpdateSystem() {
        // 设置不同的更新频率
        setInterval(() => {
            this.updateTimeBasedData();
        }, 3000); // 每3秒更新一次
        
        setInterval(() => {
            this.animateDataTransition();
        }, 1000); // 每1秒执行动画
    }
    
    updateTimeBasedData() {
        // 生成新数据
        const newPressure = this.generateValue(2.0, 3.2);
        const newTemperature = this.generateValue(20, 30);
        const newFlow = this.generateValue(1100, 1400);
        
        // 添加到动画队列
        this.animationQueue.push({
            type: 'pressure',
            oldValue: this.getCurrentValue('pressure'),
            newValue: newPressure,
            element: document.getElementById('livePressure')
        });
        
        this.animationQueue.push({
            type: 'temperature',
            oldValue: this.getCurrentValue('temperature'),
            newValue: newTemperature,
            element: document.getElementById('liveTemperature')
        });
        
        this.animationQueue.push({
            type: 'flow',
            oldValue: this.getCurrentValue('flow'),
            newValue: newFlow,
            element: document.getElementById('liveFlow')
        });
        
        // 更新空间数据
        this.spatialDataPoints.get('pressure').value = newPressure;
        this.spatialDataPoints.get('temperature').value = newTemperature;
        this.updateSpatialData();
    }
    
    animateDataTransition() {
        if (this.animationQueue.length === 0) return;
        
        const animation = this.animationQueue.shift();
        if (!animation.element) return;
        
        // 添加更新效果类
        animation.element.classList.add('updating');
        
        // 数值渐变动画
        this.animateValue(
            animation.element,
            animation.oldValue,
            animation.newValue,
            1000, // 1秒动画时间
            () => {
                animation.element.classList.remove('updating');
            }
        );
    }
    
    animateValue(element, startValue, endValue, duration, callback) {
        const startTime = performance.now();
        const valueRange = endValue - startValue;
        
        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // 使用缓动函数
            const easeOut = 1 - Math.pow(1 - progress, 3);
            const currentValue = startValue + (valueRange * easeOut);
            
            // 更新显示值
            if (element.id.includes('Pressure')) {
                element.textContent = currentValue.toFixed(1);
            } else if (element.id.includes('Temperature')) {
                element.textContent = currentValue.toFixed(1);
            } else if (element.id.includes('Flow')) {
                element.textContent = Math.round(currentValue);
            }
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            } else if (callback) {
                callback();
            }
        };
        
        requestAnimationFrame(animate);
    }
    
    getCurrentValue(type) {
        const elements = {
            pressure: document.getElementById('livePressure'),
            temperature: document.getElementById('liveTemperature'),
            flow: document.getElementById('liveFlow')
        };
        
        const element = elements[type];
        return element ? parseFloat(element.textContent) || 0 : 0;
    }
    
    generateValue(min, max) {
        return Math.random() * (max - min) + min;
    }
    
    // 统计型数据 - 图表展示
    startDataAnimation() {
        // 启动图表数据更新
        setInterval(() => {
            this.updateStatisticalCharts();
        }, 5000); // 每5秒更新统计图表
        
        setInterval(() => {
            this.updateSystemStats();
        }, 2000); // 每2秒更新系统统计
    }
    
    updateStatisticalCharts() {
        // 更新传感器趋势图
        if (this.chartManager && this.chartManager.charts.sensorTrend) {
            const pressure = this.getCurrentValue('pressure');
            const temperature = this.getCurrentValue('temperature');
            this.chartManager.addSensorDataPoint(temperature, pressure);
        }
        
        // 更新应力分析图
        const stressData = this.generateStressData();
        if (this.chartManager && this.chartManager.charts.stressAnalysisChart) {
            this.chartManager.updateStressData(stressData);
        }
        
        // 检查警报
        this.checkAndUpdateAlerts(stressData);
    }
    
    generateStressData() {
        return Array.from({ length: 6 }, () => 
            Math.floor(Math.random() * 200) + 50
        );
    }
    
    checkAndUpdateAlerts(stressData) {
        const hasHighStress = stressData.some(value => value > 200);
        const alertBadge = document.getElementById('stressAlert');
        
        if (alertBadge) {
            alertBadge.style.display = hasHighStress ? 'flex' : 'none';
        }
    }
    
    updateSystemStats() {
        // 更新统计面板
        const stats = {
            polygons: Math.floor(Math.random() * 50000) + 10000,
            vertices: Math.floor(Math.random() * 100000) + 20000,
            sensors: 12,
            alerts: Math.floor(Math.random() * 3)
        };
        
        Object.keys(stats).forEach(key => {
            const element = document.getElementById(`stat${key.charAt(0).toUpperCase() + key.slice(1)}`);
            if (element) {
                this.animateStatValue(element, stats[key]);
            }
        });
    }
    
    animateStatValue(element, newValue) {
        const currentValue = parseInt(element.textContent) || 0;
        const duration = 800;
        const startTime = performance.now();
        
        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const easeOut = 1 - Math.pow(1 - progress, 2);
            const displayValue = Math.round(currentValue + (newValue - currentValue) * easeOut);
            
            element.textContent = displayValue.toLocaleString();
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };
        
        requestAnimationFrame(animate);
    }
    
    // 模型控制功能
    switchModel(modelKey) {
        // 更新活动标签
        document.querySelectorAll('.model-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        
        const activeTab = document.querySelector(`[data-model="${modelKey}"]`);
        if (activeTab) {
            activeTab.classList.add('active');
        }
        
        // 更新模型名称
        const modelNames = {
            pipeline_base: '管道基础段模型',
            smart_sensor: '智能传感器节点',
            geo_terrain: '地理地形模型',
            fea_simulation: '有限元应力分析',
            cathodic_protection: '阴极保护系统'
        };
        
        document.getElementById('activeModelName').textContent = modelNames[modelKey];
        
        // 加载模型
        if (this.viewer) {
            this.viewer.loadModel(modelKey);
        }
        
        this.currentModel = modelKey;
    }
    
    resetView() {
        if (this.viewer) {
            this.viewer.resetCamera();
        }
    }
    
    toggleFullscreen() {
        const viewport = document.getElementById('threejsViewport');
        if (viewport) {
            if (!document.fullscreenElement) {
                viewport.requestFullscreen();
            } else {
                document.exitFullscreen();
            }
        }
    }
    
    takeScreenshot() {
        if (this.viewer && this.viewer.renderer) {
            const canvas = this.viewer.renderer.domElement;
            const link = document.createElement('a');
            link.download = `digital-twin-screenshot-${Date.now()}.png`;
            link.href = canvas.toDataURL();
            link.click();
            
            this.showNotification('截图已保存', 'success');
        }
    }
    
    loadCustomModel(file) {
        if (this.viewer) {
            this.viewer.loadCustomModel(file);
            document.getElementById('modelStatus').textContent = `自定义模型: ${file.name}`;
        }
    }
    
    // 时间更新
    startTimeUpdater() {
        this.updateDateTime();
        setInterval(() => {
            this.updateDateTime();
        }, 1000);
    }
    
    updateDateTime() {
        const now = new Date();
        const timeString = now.toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        
        document.getElementById('currentDateTime').textContent = timeString;
    }
    
    // 键盘快捷键
    handleKeyboardShortcut(event) {
        if (event.target.tagName === 'INPUT') return;
        
        const shortcuts = {
            'KeyR': () => this.resetView(),
            'KeyF': () => this.toggleFullscreen(),
            'KeyS': () => this.takeScreenshot(),
            'Digit1': () => this.switchModel('pipeline_base'),
            'Digit2': () => this.switchModel('smart_sensor'),
            'Digit3': () => this.switchModel('geo_terrain'),
            'Digit4': () => this.switchModel('fea_simulation'),
            'Digit5': () => this.switchModel('cathodic_protection')
        };
        
        const handler = shortcuts[event.code];
        if (handler) {
            event.preventDefault();
            handler();
        }
    }
    
    // 空间数据点交互
    showSpatialTooltip(pointElement) {
        const tooltip = pointElement.querySelector('.point-tooltip');
        if (tooltip) {
            tooltip.style.opacity = '1';
        }
    }
    
    hideSpatialTooltip(pointElement) {
        const tooltip = pointElement.querySelector('.point-tooltip');
        if (tooltip) {
            tooltip.style.opacity = '0';
        }
    }
    
    focusOnSpatialPoint(pointElement) {
        // 添加焦点效果
        pointElement.style.transform = 'scale(1.5)';
        pointElement.style.zIndex = '10';
        
        setTimeout(() => {
            pointElement.style.transform = 'scale(1)';
            pointElement.style.zIndex = '5';
        }, 1000);
        
        // 显示详细信息
        const type = pointElement.dataset.type;
        this.showDataDetails(type);
    }
    
    showDataDetails(dataType) {
        const data = this.spatialDataPoints.get(dataType);
        if (data) {
            this.showNotification(
                `${this.getDataLabel(dataType)}: ${data.value} ${data.unit}`,
                'info'
            );
        }
    }
    
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas ${type === 'success' ? 'fa-check' : type === 'error' ? 'fa-times' : 'fa-info'}"></i>
                <span>${message}</span>
            </div>
        `;
        
        notification.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            background: ${type === 'success' ? 'rgba(0, 255, 136, 0.9)' : 'rgba(0, 255, 200, 0.9)'};
            color: #000;
            padding: 12px 16px;
            border-radius: 8px;
            z-index: 10000;
            animation: slideIn 0.3s ease;
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }
    
    // 获取系统状态
    getSystemStatus() {
        return {
            initialized: this.isInitialized,
            currentModel: this.currentModel,
            spatialPoints: this.spatialDataPoints.size,
            animationQueue: this.animationQueue.length,
            modules: {
                viewer: !!this.viewer,
                chartManager: !!this.chartManager,
                dataSimulator: !!this.dataSimulator
            }
        };
    }
}

// 全局实例
let enhancedController = null;

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        enhancedController = new EnhancedDigitalTwinController();
        
        // 暴露到全局作用域供调试使用
        window.digitalTwinController = enhancedController;
    }, 500);
});
