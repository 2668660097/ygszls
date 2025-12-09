/**
 * 数字孪生系统主控制器
 * 协调各个模块的运行和交互
 */

class DigitalTwinController {
    constructor() {
        this.isInitialized = false;
        this.currentTheme = 'dark';
        this.notifications = [];
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.updateTime();
        this.setupTimeUpdater();
        this.setupKeyboardShortcuts();
        
        // 等待其他模块初始化完成
        setTimeout(() => {
            this.checkSystemStatus();
            this.isInitialized = true;
            console.log('Digital Twin Controller initialized');
        }, 1000);
    }
    
    setupEventListeners() {
        // 模型选择事件已在three-setup.js中处理
        
        // 系统控制事件
        this.setupSystemControls();
        
        // 窗口事件
        window.addEventListener('resize', () => {
            this.handleWindowResize();
        });
        
        // 键盘事件
        document.addEventListener('keydown', (e) => {
            this.handleKeyboardShortcut(e);
        });
        
        // 连接状态检查
        window.addEventListener('online', () => {
            this.updateConnectionStatus(true);
        });
        
        window.addEventListener('offline', () => {
            this.updateConnectionStatus(false);
        });
    }
    
    setupSystemControls() {
        // 模拟事件按钮（用于测试）
        const eventButtons = [
            { id: 'simulate-pressure', event: 'pressure_spike' },
            { id: 'simulate-temperature', event: 'temperature_alarm' },
            { id: 'simulate-stress', event: 'stress_critical' },
            { id: 'simulate-normal', event: 'system_normal' }
        ];
        
        eventButtons.forEach(({ id, event }) => {
            const button = document.getElementById(id);
            if (button) {
                button.addEventListener('click', () => {
                    if (window.dataSimulator) {
                        dataSimulator.simulateEvent(event);
                    }
                });
            }
        });
        
        // 数据导出功能
        const exportButton = document.getElementById('export-data');
        if (exportButton) {
            exportButton.addEventListener('click', () => {
                this.exportCurrentData();
            });
        }
        
        // 系统重置功能
        const resetButton = document.getElementById('reset-system');
        if (resetButton) {
            resetButton.addEventListener('click', () => {
                this.resetSystem();
            });
        }
    }
    
    // 更新时间显示
    updateTime() {
        const timeElement = document.getElementById('currentTime');
        if (timeElement) {
            const now = new Date();
            timeElement.textContent = now.toLocaleString('zh-CN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            });
        }
    }
    
    setupTimeUpdater() {
        // 每秒更新时间
        setInterval(() => {
            this.updateTime();
        }, 1000);
    }
    
    // 检查系统状态
    checkSystemStatus() {
        const checks = [
            { name: 'Three.js Viewer', condition: () => window.digitalTwinViewer },
            { name: 'Chart Manager', condition: () => window.chartManager },
            { name: 'Data Simulator', condition: () => window.dataSimulator },
        ];
        
        let allSystemsOk = true;
        
        checks.forEach(check => {
            const isOk = check.condition();
            if (!isOk) {
                console.error(`System check failed: ${check.name}`);
                allSystemsOk = false;
            }
        });
        
        if (allSystemsOk) {
            console.log('All systems operational');
            this.showSystemNotification('系统初始化完成', 'success');
        } else {
            this.showSystemNotification('部分系统初始化失败', 'error');
        }
    }
    
    // 显示系统通知
    showSystemNotification(message, type = 'info') {
        const notification = {
            id: Date.now(),
            message,
            type,
            timestamp: new Date()
        };
        
        this.notifications.unshift(notification);
        
        // 保持最多10个通知
        if (this.notifications.length > 10) {
            this.notifications = this.notifications.slice(0, 10);
        }
        
        console.log(`System notification [${type}]: ${message}`);
    }
    
    // 处理窗口大小变化
    handleWindowResize() {
        // 重新调整图表大小
        if (window.chartManager) {
            chartManager.resizeCharts();
        }
        
        // Three.js视口大小调整已在three-setup.js中处理
    }
    
    // 键盘快捷键
    setupKeyboardShortcuts() {
        this.shortcuts = {
            'KeyR': () => this.resetView(),           // R - 重置视角
            'KeyF': () => this.toggleFullscreen(),    // F - 全屏
            'KeyH': () => this.toggleHelp(),          // H - 帮助
            'Digit1': () => this.switchModel('pipeline_base'),
            'Digit2': () => this.switchModel('smart_sensor'),
            'Digit3': () => this.switchModel('geo_terrain'),
            'Digit4': () => this.switchModel('fea_simulation'),
            'Digit5': () => this.switchModel('cathodic_protection')
        };
    }
    
    handleKeyboardShortcut(event) {
        // 忽略在输入框中的按键
        if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
            return;
        }
        
        const handler = this.shortcuts[event.code];
        if (handler) {
            event.preventDefault();
            handler();
        }
    }
    
    // 快捷键功能实现
    resetView() {
        if (window.digitalTwinViewer) {
            digitalTwinViewer.resetCamera();
        }
    }
    
    toggleFullscreen() {
        const container = document.getElementById('threejs-container');
        if (container) {
            if (!document.fullscreenElement) {
                container.requestFullscreen();
            } else {
                document.exitFullscreen();
            }
        }
    }
    
    toggleHelp() {
        // 创建或切换帮助面板
        let helpPanel = document.getElementById('help-panel');
        
        if (!helpPanel) {
            helpPanel = this.createHelpPanel();
            document.body.appendChild(helpPanel);
        } else {
            helpPanel.style.display = helpPanel.style.display === 'none' ? 'block' : 'none';
        }
    }
    
    createHelpPanel() {
        const helpPanel = document.createElement('div');
        helpPanel.id = 'help-panel';
        helpPanel.innerHTML = `
            <div class="help-content">
                <div class="help-header">
                    <h3><i class="fas fa-question-circle"></i> 快捷键说明</h3>
                    <button class="help-close" onclick="document.getElementById('help-panel').style.display='none'">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="help-body">
                    <div class="shortcut-group">
                        <h4>视角控制</h4>
                        <div class="shortcut-item"><kbd>R</kbd> 重置视角</div>
                        <div class="shortcut-item"><kbd>F</kbd> 全屏切换</div>
                        <div class="shortcut-item"><kbd>H</kbd> 显示/隐藏帮助</div>
                    </div>
                    <div class="shortcut-group">
                        <h4>模型切换</h4>
                        <div class="shortcut-item"><kbd>1</kbd> 管道基础段</div>
                        <div class="shortcut-item"><kbd>2</kbd> 智能传感器</div>
                        <div class="shortcut-item"><kbd>3</kbd> 地理地形</div>
                        <div class="shortcut-item"><kbd>4</kbd> 应力分析</div>
                        <div class="shortcut-item"><kbd>5</kbd> 阴极保护</div>
                    </div>
                    <div class="shortcut-group">
                        <h4>鼠标操作</h4>
                        <div class="shortcut-item"><strong>左键拖拽</strong> 旋转视角</div>
                        <div class="shortcut-item"><strong>滚轮</strong> 缩放</div>
                        <div class="shortcut-item"><strong>右键拖拽</strong> 平移视角</div>
                    </div>
                </div>
            </div>
        `;
        
        // 添加样式
        helpPanel.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(15, 23, 35, 0.95);
            backdrop-filter: blur(15px);
            border: 1px solid rgba(64, 224, 255, 0.3);
            border-radius: 12px;
            padding: 0;
            z-index: 10000;
            width: 400px;
            max-width: 90vw;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
            color: white;
        `;
        
        // 添加帮助面板的CSS样式
        if (!document.getElementById('help-panel-styles')) {
            const style = document.createElement('style');
            style.id = 'help-panel-styles';
            style.textContent = `
                .help-content { }
                .help-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 1rem 1.5rem;
                    background: linear-gradient(90deg, rgba(64, 224, 255, 0.1) 0%, rgba(64, 224, 255, 0.05) 100%);
                    border-bottom: 1px solid rgba(64, 224, 255, 0.2);
                    border-radius: 12px 12px 0 0;
                }
                .help-header h3 {
                    margin: 0;
                    color: #40e0ff;
                    font-size: 1rem;
                }
                .help-close {
                    background: none;
                    border: none;
                    color: #40e0ff;
                    cursor: pointer;
                    padding: 4px;
                    border-radius: 4px;
                }
                .help-close:hover {
                    background: rgba(64, 224, 255, 0.2);
                }
                .help-body {
                    padding: 1.5rem;
                    max-height: 60vh;
                    overflow-y: auto;
                }
                .shortcut-group {
                    margin-bottom: 1.5rem;
                }
                .shortcut-group:last-child {
                    margin-bottom: 0;
                }
                .shortcut-group h4 {
                    margin: 0 0 0.8rem 0;
                    color: #40e0ff;
                    font-size: 0.9rem;
                }
                .shortcut-item {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 0.4rem 0;
                    font-size: 0.85rem;
                    color: #ccc;
                }
                .shortcut-item kbd {
                    background: rgba(64, 224, 255, 0.2);
                    border: 1px solid rgba(64, 224, 255, 0.4);
                    border-radius: 4px;
                    padding: 2px 8px;
                    color: #40e0ff;
                    font-family: monospace;
                    font-size: 0.8rem;
                }
            `;
            document.head.appendChild(style);
        }
        
        return helpPanel;
    }
    
    switchModel(modelKey) {
        if (window.digitalTwinViewer) {
            digitalTwinViewer.selectModel(modelKey);
            digitalTwinViewer.loadModel(modelKey);
        }
    }
    
    // 更新连接状态
    updateConnectionStatus(isOnline) {
        const statusElement = document.querySelector('.connection-status');
        if (statusElement) {
            const icon = statusElement.querySelector('i');
            const text = statusElement.querySelector('span');
            
            if (isOnline) {
                icon.className = 'fas fa-wifi';
                icon.style.color = '#00ff88';
                text.textContent = '已连接';
                statusElement.style.borderColor = 'rgba(0, 255, 136, 0.3)';
                statusElement.style.backgroundColor = 'rgba(0, 255, 136, 0.1)';
            } else {
                icon.className = 'fas fa-wifi-slash';
                icon.style.color = '#ff3366';
                text.textContent = '连接断开';
                statusElement.style.borderColor = 'rgba(255, 51, 102, 0.3)';
                statusElement.style.backgroundColor = 'rgba(255, 51, 102, 0.1)';
            }
        }
    }
    
    // 导出当前数据
    exportCurrentData() {
        const data = {
            timestamp: new Date().toISOString(),
            systemData: window.dataSimulator ? dataSimulator.getCurrentData() : null,
            modelInfo: {
                currentModel: document.getElementById('modelTitle')?.textContent || 'Unknown',
                modelStats: document.getElementById('modelInfo')?.textContent || 'No data'
            },
            notifications: this.notifications
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `digital-twin-data-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        URL.revokeObjectURL(url);
        
        this.showSystemNotification('数据导出完成', 'success');
    }
    
    // 重置系统
    resetSystem() {
        if (confirm('确定要重置系统吗？这将清除所有当前数据。')) {
            // 重置图表
            if (window.chartManager) {
                chartManager.destroyAllCharts();
                setTimeout(() => {
                    chartManager.init();
                }, 100);
            }
            
            // 重置3D视角
            if (window.digitalTwinViewer) {
                digitalTwinViewer.resetCamera();
                digitalTwinViewer.loadModel('pipeline_base');
            }
            
            // 清除通知
            this.notifications = [];
            
            this.showSystemNotification('系统已重置', 'info');
        }
    }
    
    // 获取系统信息
    getSystemInfo() {
        return {
            initialized: this.isInitialized,
            currentTheme: this.currentTheme,
            notificationCount: this.notifications.length,
            modules: {
                viewer: !!window.digitalTwinViewer,
                charts: !!window.chartManager,
                simulator: !!window.dataSimulator
            }
        };
    }
}

// 全局控制器实例
let digitalTwinController = null;

// 初始化主控制器
function initController() {
    digitalTwinController = new DigitalTwinController();
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(initController, 500);
});

// 页面卸载时清理资源
window.addEventListener('beforeunload', () => {
    if (window.dataSimulator) {
        dataSimulator.stop();
    }
    
    if (window.digitalTwinViewer) {
        digitalTwinViewer.dispose();
    }
    
    if (window.chartManager) {
        chartManager.destroyAllCharts();
    }
});
