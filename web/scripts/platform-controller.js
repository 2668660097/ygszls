/**
 * 海上平台数字孪生系统主控制器
 * 协调所有模块的运行和交互
 */

class PlatformController {
    constructor() {
        this.isInitialized = false;
        this.currentModel = 'pipeline_base';
        this.modules = {
            viewer: null,
            charts: null,
            modelManager: null
        };
        
        this.init();
    }
    
    init() {
        console.log('Platform Controller initializing...');
        
        this.setupEventListeners();
        this.startTimeUpdater();
        this.initializeModules();
        
        // 延迟初始化确保DOM完全加载
        setTimeout(() => {
            this.finalizeInitialization();
        }, 1000);
    }
    
    setupEventListeners() {
        // 模型切换标签
        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const modelKey = e.currentTarget.dataset.model;
                this.switchModel(modelKey);
            });
        });
        
        // 控制按钮
        const controlButtons = [
            { id: 'homeBtn', handler: () => this.resetView() },
            { id: 'expandBtn', handler: () => this.toggleFullscreen() },
            { id: 'cameraBtn', handler: () => this.takeScreenshot() },
            { id: 'uploadBtn', handler: () => this.showModelManager() }
        ];
        
        controlButtons.forEach(({ id, handler }) => {
            const btn = document.getElementById(id);
            if (btn) {
                btn.addEventListener('click', handler);
            }
        });
        
        // 文件上传
        this.setupFileUpload();
        
        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            this.handleKeyboardShortcut(e);
        });
        
        // 窗口大小变化
        window.addEventListener('resize', () => {
            this.handleWindowResize();
        });
    }
    
    setupFileUpload() {
        const uploadZone = document.getElementById('uploadZone');
        const fileInput = document.getElementById('fileInput');
        
        if (uploadZone && fileInput) {
            // 点击上传
            uploadZone.addEventListener('click', () => {
                fileInput.click();
            });
            
            // 文件选择
            fileInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file && (file.name.endsWith('.glb') || file.name.endsWith('.gltf'))) {
                    this.handleFileUpload(file);
                }
            });
            
            // 拖拽上传
            uploadZone.addEventListener('dragover', (e) => {
                e.preventDefault();
                uploadZone.classList.add('drag-over');
            });
            
            uploadZone.addEventListener('dragleave', () => {
                uploadZone.classList.remove('drag-over');
            });
            
            uploadZone.addEventListener('drop', (e) => {
                e.preventDefault();
                uploadZone.classList.remove('drag-over');
                
                const files = e.dataTransfer.files;
                if (files.length > 0) {
                    const file = files[0];
                    if (file.name.endsWith('.glb') || file.name.endsWith('.gltf')) {
                        this.handleFileUpload(file);
                    }
                }
            });
        }
    }
    
    initializeModules() {
        // 等待其他模块初始化完成
        setTimeout(() => {
            this.modules.viewer = window.platformViewer;
            this.modules.charts = window.platformCharts;
            
            if (this.modules.viewer) {
                console.log('Viewer module connected');
            }
            
            if (this.modules.charts) {
                console.log('Charts module connected');
            }
        }, 500);
    }
    
    finalizeInitialization() {
        this.isInitialized = true;
        console.log('Platform Controller initialized successfully');
        
        // 显示系统就绪通知
        this.showNotification('系统初始化完成', 'success');
        
        // 更新系统状态
        this.updateSystemStatus();
    }
    
    // 模型切换
    switchModel(modelKey) {
        if (!modelKey || modelKey === this.currentModel) return;
        
        console.log(`Switching to model: ${modelKey}`);
        
        // 更新标签样式
        document.querySelectorAll('.tab').forEach(tab => {
            tab.classList.remove('active');
        });
        
        const activeTab = document.querySelector(`[data-model="${modelKey}"]`);
        if (activeTab) {
            activeTab.classList.add('active');
        }
        
        // 加载新模型
        if (this.modules.viewer) {
            this.modules.viewer.loadModel(modelKey);
        }
        
        this.currentModel = modelKey;
        
        // 更新模型相关数据
        this.updateModelData(modelKey);
    }
    
    updateModelData(modelKey) {
        // 根据模型类型更新相关数据
        const modelData = {
            pipeline_base: {
                sensors: 8,
                alerts: 0,
                status: '正常运行'
            },
            smart_sensor: {
                sensors: 12,
                alerts: 1,
                status: '监测中'
            },
            geo_terrain: {
                sensors: 6,
                alerts: 0,
                status: '稳定'
            },
            fea_simulation: {
                sensors: 15,
                alerts: 2,
                status: '分析中'
            },
            cathodic_protection: {
                sensors: 10,
                alerts: 1,
                status: '保护中'
            }
        };
        
        const data = modelData[modelKey] || modelData.pipeline_base;
        
        // 更新传感器数量
        const sensorsElement = document.getElementById('statSensors');
        if (sensorsElement) {
            sensorsElement.textContent = data.sensors;
        }
        
        // 更新警报数量
        const alertsElement = document.getElementById('statAlerts');
        if (alertsElement) {
            alertsElement.textContent = data.alerts;
        }
    }
    
    // 控制功能
    resetView() {
        if (this.modules.viewer) {
            this.modules.viewer.resetCamera();
        }
        this.showNotification('视角已重置', 'info');
    }
    
    toggleFullscreen() {
        const viewport = document.getElementById('threejsViewport');
        if (!viewport) return;
        
        if (!document.fullscreenElement) {
            viewport.requestFullscreen().then(() => {
                this.showNotification('已进入全屏模式', 'info');
            }).catch(() => {
                this.showNotification('全屏模式不可用', 'warning');
            });
        } else {
            document.exitFullscreen().then(() => {
                this.showNotification('已退出全屏模式', 'info');
            });
        }
    }
    
    takeScreenshot() {
        if (this.modules.viewer) {
            this.modules.viewer.takeScreenshot();
            this.showNotification('截图已保存', 'success');
        } else {
            this.showNotification('截图功能不可用', 'warning');
        }
    }
    
    showModelManager() {
        const modal = document.getElementById('modelManagerModal');
        if (modal) {
            modal.style.display = 'flex';
            
            // 初始化模型管理器
            if (!this.modules.modelManager && window.ModelManager) {
                this.modules.modelManager = new window.ModelManager();
            }
        }
    }
    
    hideModelManager() {
        const modal = document.getElementById('modelManagerModal');
        if (modal) {
            modal.style.display = 'none';
        }
    }
    
    // 文件上传处理
    handleFileUpload(file) {
        console.log(`Uploading file: ${file.name}`);
        
        // 显示上传进度
        this.showUploadProgress(true);
        
        // 模拟上传进度
        let progress = 0;
        const progressInterval = setInterval(() => {
            progress += Math.random() * 20;
            this.updateUploadProgress(Math.min(progress, 90));
            
            if (progress >= 90) {
                clearInterval(progressInterval);
                
                // 完成上传并加载模型
                setTimeout(() => {
                    this.updateUploadProgress(100);
                    
                    setTimeout(() => {
                        this.showUploadProgress(false);
                        
                        if (this.modules.viewer) {
                            this.modules.viewer.loadCustomModel(file);
                        }
                        
                        this.showNotification(`模型 ${file.name} 上传成功`, 'success');
                    }, 500);
                }, 500);
            }
        }, 200);
    }
    
    showUploadProgress(show) {
        const progressElement = document.getElementById('uploadProgress');
        if (progressElement) {
            progressElement.style.display = show ? 'block' : 'none';
        }
    }
    
    updateUploadProgress(percent) {
        const progressFill = document.querySelector('.progress-fill');
        const progressText = document.querySelector('.progress-text');
        
        if (progressFill) {
            progressFill.style.width = `${percent}%`;
        }
        
        if (progressText) {
            progressText.textContent = `上传中... ${Math.round(percent)}%`;
        }
    }
    
    // 时间更新
    startTimeUpdater() {
        this.updateTime();
        setInterval(() => {
            this.updateTime();
        }, 1000);
    }
    
    updateTime() {
        const timeElement = document.getElementById('systemTime');
        if (timeElement) {
            const now = new Date();
            timeElement.textContent = now.toLocaleString('zh-CN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            }).replace(/\//g, '/');
        }
    }
    
    // 键盘快捷键
    handleKeyboardShortcut(event) {
        // 忽略在输入框中的按键
        if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
            return;
        }
        
        const shortcuts = {
            'KeyR': () => this.resetView(),
            'KeyF': () => this.toggleFullscreen(),
            'KeyS': () => this.takeScreenshot(),
            'KeyU': () => this.showModelManager(),
            'Escape': () => this.hideModelManager(),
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
    
    // 窗口大小变化
    handleWindowResize() {
        if (this.modules.charts) {
            this.modules.charts.resizeCharts();
        }
        
        if (this.modules.viewer) {
            this.modules.viewer.onWindowResize();
        }
    }
    
    // 系统状态更新
    updateSystemStatus() {
        const statusItems = document.querySelectorAll('.status-item');
        
        // 模拟系统状态
        const statuses = ['active', 'active', 'active', 'warning'];
        
        statusItems.forEach((item, index) => {
            const dot = item.querySelector('.status-dot');
            if (dot && statuses[index]) {
                item.className = `status-item ${statuses[index]}`;
            }
        });
    }
    
    // 通知系统
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        
        const colors = {
            success: '#00ff88',
            warning: '#ffaa00',
            error: '#ff3366',
            info: '#40e0ff'
        };
        
        const icons = {
            success: 'fa-check-circle',
            warning: 'fa-exclamation-triangle',
            error: 'fa-times-circle',
            info: 'fa-info-circle'
        };
        
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas ${icons[type]}"></i>
                <span>${message}</span>
                <button class="notification-close" onclick="this.parentElement.parentElement.remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
        
        notification.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            background: rgba(15, 20, 25, 0.95);
            color: ${colors[type]};
            padding: 12px 16px;
            border-radius: 8px;
            border: 1px solid ${colors[type]};
            z-index: 10000;
            min-width: 300px;
            backdrop-filter: blur(10px);
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
            animation: slideInNotification 0.3s ease-out;
        `;
        
        // 添加动画样式
        if (!document.getElementById('notification-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-styles';
            style.textContent = `
                @keyframes slideInNotification {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                .notification-content {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                .notification-close {
                    background: none;
                    border: none;
                    color: inherit;
                    cursor: pointer;
                    padding: 4px;
                    margin-left: auto;
                    border-radius: 4px;
                }
                .notification-close:hover {
                    background: rgba(255, 255, 255, 0.1);
                }
            `;
            document.head.appendChild(style);
        }
        
        document.body.appendChild(notification);
        
        // 自动移除
        setTimeout(() => {
            if (notification.parentElement) {
                notification.style.animation = 'slideInNotification 0.3s ease-out reverse';
                setTimeout(() => {
                    notification.remove();
                }, 300);
            }
        }, 4000);
    }
    
    // 获取系统信息
    getSystemInfo() {
        return {
            initialized: this.isInitialized,
            currentModel: this.currentModel,
            modules: {
                viewer: !!this.modules.viewer,
                charts: !!this.modules.charts,
                modelManager: !!this.modules.modelManager
            },
            timestamp: new Date().toISOString()
        };
    }
    
    // 系统重置
    resetSystem() {
        if (confirm('确定要重置系统吗？这将清除所有当前数据。')) {
            // 重置模型
            this.switchModel('pipeline_base');
            
            // 重置视角
            this.resetView();
            
            // 重置图表
            if (this.modules.charts) {
                this.modules.charts.destroyAllCharts();
                setTimeout(() => {
                    this.modules.charts.init();
                }, 500);
            }
            
            this.showNotification('系统已重置', 'info');
        }
    }
}

// 全局实例
window.platformController = null;

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        window.platformController = new PlatformController();
    }, 100);
    
    // 模态框关闭事件
    document.getElementById('closeModal')?.addEventListener('click', () => {
        if (window.platformController) {
            window.platformController.hideModelManager();
        }
    });
    
    // 点击模态框背景关闭
    document.getElementById('modelManagerModal')?.addEventListener('click', (e) => {
        if (e.target.id === 'modelManagerModal' && window.platformController) {
            window.platformController.hideModelManager();
        }
    });
});

// 页面卸载时清理
window.addEventListener('beforeunload', () => {
    if (window.platformController?.modules.charts) {
        window.platformController.modules.charts.destroyAllCharts();
    }
    
    if (window.platformController?.modules.viewer) {
        window.platformController.modules.viewer.dispose();
    }
});
