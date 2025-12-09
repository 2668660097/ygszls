/**
 * 实时数据模拟系统
 * 模拟各种传感器和监控数据的实时更新
 */

class DataSimulator {
    constructor() {
        this.isRunning = false;
        this.intervals = {};
        this.currentData = {
            pressure: 2.5,
            temperature: 23.5,
            flowRate: 1250,
            current: 15.2,
            potential: -0.85,
            stressValues: [180, 220, 95, 160, 240, 120]
        };
        
        // 数据范围配置
        this.dataRanges = {
            pressure: { min: 2.0, max: 3.2, variance: 0.1 },
            temperature: { min: 20.0, max: 30.0, variance: 0.5 },
            flowRate: { min: 1100, max: 1400, variance: 20 },
            current: { min: 12.0, max: 18.0, variance: 0.3 },
            potential: { min: -1.2, max: -0.6, variance: 0.05 },
            stressValues: { 
                ranges: [
                    { min: 150, max: 200, variance: 15 },  // 位置1
                    { min: 200, max: 250, variance: 20 },  // 位置2
                    { min: 80, max: 120, variance: 10 },   // 位置3
                    { min: 140, max: 180, variance: 15 },  // 位置4
                    { min: 220, max: 260, variance: 25 },  // 位置5
                    { min: 100, max: 140, variance: 12 }   // 位置6
                ]
            }
        };
        
        this.init();
    }
    
    init() {
        this.start();
        console.log('Data Simulator initialized');
    }
    
    start() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        
        // 启动各种数据更新定时器
        this.intervals.systemStats = setInterval(() => {
            this.updateSystemStats();
        }, 2000); // 每2秒更新系统状态
        
        this.intervals.sensorData = setInterval(() => {
            this.updateSensorData();
        }, 5000); // 每5秒更新传感器数据
        
        this.intervals.stressData = setInterval(() => {
            this.updateStressData();
        }, 8000); // 每8秒更新应力数据
        
        this.intervals.deformationData = setInterval(() => {
            this.updateDeformationData();
        }, 6000); // 每6秒更新地质变形数据
        
        this.intervals.pressureGauge = setInterval(() => {
            this.updatePressureGauge();
        }, 3000); // 每3秒更新压力仪表
        
        console.log('Data simulation started');
    }
    
    stop() {
        if (!this.isRunning) return;
        
        this.isRunning = false;
        
        // 清除所有定时器
        Object.keys(this.intervals).forEach(key => {
            if (this.intervals[key]) {
                clearInterval(this.intervals[key]);
                delete this.intervals[key];
            }
        });
        
        console.log('Data simulation stopped');
    }
    
    // 更新系统状态数据
    updateSystemStats() {
        // 生成新的随机数据
        this.currentData.temperature = this.generateValue(
            this.currentData.temperature,
            this.dataRanges.temperature
        );
        
        this.currentData.flowRate = this.generateValue(
            this.currentData.flowRate,
            this.dataRanges.flowRate
        );
        
        this.currentData.current = this.generateValue(
            this.currentData.current,
            this.dataRanges.current
        );
        
        this.currentData.potential = this.generateValue(
            this.currentData.potential,
            this.dataRanges.potential
        );
        
        // 更新UI显示
        this.updateSystemStatsUI();
    }
    
    updateSystemStatsUI() {
        const elements = {
            temperature: document.getElementById('temperature'),
            flowRate: document.getElementById('flowRate'),
            current: document.getElementById('current'),
            potential: document.getElementById('potential')
        };
        
        if (elements.temperature) {
            elements.temperature.textContent = `${this.currentData.temperature.toFixed(1)}°C`;
        }
        
        if (elements.flowRate) {
            elements.flowRate.textContent = `${Math.round(this.currentData.flowRate)} L/min`;
        }
        
        if (elements.current) {
            elements.current.textContent = `${this.currentData.current.toFixed(1)} A`;
        }
        
        if (elements.potential) {
            elements.potential.textContent = `${this.currentData.potential.toFixed(2)} V`;
        }
    }
    
    // 更新传感器图表数据
    updateSensorData() {
        const newTemperature = this.generateValue(
            this.currentData.temperature,
            this.dataRanges.temperature
        );
        
        const newPressure = this.generateValue(
            this.currentData.pressure,
            this.dataRanges.pressure
        );
        
        // 更新图表
        if (window.chartManager && chartManager.charts.sensorChart) {
            chartManager.addSensorDataPoint(newTemperature, newPressure);
        }
        
        this.currentData.temperature = newTemperature;
        this.currentData.pressure = newPressure;
    }
    
    // 更新压力仪表盘
    updatePressureGauge() {
        this.currentData.pressure = this.generateValue(
            this.currentData.pressure,
            this.dataRanges.pressure
        );
        
        if (window.chartManager && chartManager.charts.pressureGauge) {
            chartManager.updatePressureGauge(this.currentData.pressure);
        }
    }
    
    // 更新应力数据
    updateStressData() {
        const newStressValues = this.currentData.stressValues.map((value, index) => {
            const range = this.dataRanges.stressValues.ranges[index];
            return this.generateValue(value, range);
        });
        
        this.currentData.stressValues = newStressValues;
        
        if (window.chartManager && chartManager.charts.stressChart) {
            chartManager.updateStressData(newStressValues);
        }
        
        // 检查应力警告
        this.checkStressAlerts(newStressValues);
    }
    
    // 更新地质变形数据
    updateDeformationData() {
        const surfaceWOR = this.generateRandomInRange(-2, 3);
        const downholeWOR = this.generateRandomInRange(-1, 2);
        
        if (window.chartManager && chartManager.charts.deformationChart) {
            chartManager.addDeformationDataPoint(surfaceWOR, downholeWOR);
        }
    }
    
    // 生成基于当前值的新值（带趋势和随机性）
    generateValue(currentValue, range) {
        const { min, max, variance } = range;
        
        // 添加随机变化
        const change = (Math.random() - 0.5) * variance * 2;
        let newValue = currentValue + change;
        
        // 确保在范围内
        newValue = Math.max(min, Math.min(max, newValue));
        
        return parseFloat(newValue.toFixed(2));
    }
    
    // 生成指定范围内的随机值
    generateRandomInRange(min, max) {
        return parseFloat((Math.random() * (max - min) + min).toFixed(2));
    }
    
    // 检查应力警告
    checkStressAlerts(stressValues) {
        const highStressThreshold = 200;
        const criticalStressThreshold = 250;
        
        stressValues.forEach((value, index) => {
            if (value > criticalStressThreshold) {
                this.showAlert(`位置${index + 1}应力达到临界值: ${value.toFixed(1)} MPa`, 'critical');
            } else if (value > highStressThreshold) {
                this.showAlert(`位置${index + 1}应力偏高: ${value.toFixed(1)} MPa`, 'warning');
            }
        });
    }
    
    // 显示警告消息
    showAlert(message, type = 'info') {
        // 创建警告元素
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type}`;
        alertDiv.innerHTML = `
            <div class="alert-content">
                <i class="fas ${type === 'critical' ? 'fa-exclamation-triangle' : 'fa-info-circle'}"></i>
                <span>${message}</span>
                <button class="alert-close" onclick="this.parentElement.parentElement.remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
        
        // 添加样式
        alertDiv.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            background: ${type === 'critical' ? 'rgba(255, 51, 102, 0.9)' : 'rgba(255, 170, 0, 0.9)'};
            color: white;
            padding: 12px 16px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
            z-index: 10000;
            min-width: 300px;
            backdrop-filter: blur(10px);
            border: 1px solid ${type === 'critical' ? 'rgba(255, 51, 102, 0.5)' : 'rgba(255, 170, 0, 0.5)'};
            animation: slideIn 0.3s ease-out;
        `;
        
        // 添加动画样式
        if (!document.getElementById('alert-animations')) {
            const style = document.createElement('style');
            style.id = 'alert-animations';
            style.textContent = `
                @keyframes slideIn {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                .alert-content {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                .alert-close {
                    background: none;
                    border: none;
                    color: white;
                    cursor: pointer;
                    padding: 4px;
                    margin-left: auto;
                }
                .alert-close:hover {
                    opacity: 0.7;
                }
            `;
            document.head.appendChild(style);
        }
        
        document.body.appendChild(alertDiv);
        
        // 3秒后自动移除
        setTimeout(() => {
            if (alertDiv.parentElement) {
                alertDiv.remove();
            }
        }, 3000);
        
        console.log(`Alert: ${message}`);
    }
    
    // 模拟特定事件
    simulateEvent(eventType) {
        switch (eventType) {
            case 'pressure_spike':
                this.currentData.pressure = Math.min(
                    this.dataRanges.pressure.max * 0.95,
                    this.currentData.pressure + 0.3
                );
                this.showAlert('检测到压力异常波动', 'warning');
                break;
                
            case 'temperature_alarm':
                this.currentData.temperature = Math.min(
                    this.dataRanges.temperature.max * 0.9,
                    this.currentData.temperature + 3
                );
                this.showAlert('温度超出正常范围', 'warning');
                break;
                
            case 'stress_critical':
                const randomIndex = Math.floor(Math.random() * this.currentData.stressValues.length);
                this.currentData.stressValues[randomIndex] = 255;
                this.showAlert(`位置${randomIndex + 1}应力达到临界状态`, 'critical');
                break;
                
            case 'system_normal':
                this.showAlert('所有系统运行正常', 'info');
                break;
        }
    }
    
    // 获取当前数据快照
    getCurrentData() {
        return JSON.parse(JSON.stringify(this.currentData));
    }
    
    // 设置数据更新频率
    setUpdateFrequency(type, intervalMs) {
        if (this.intervals[type]) {
            clearInterval(this.intervals[type]);
        }
        
        switch (type) {
            case 'systemStats':
                this.intervals.systemStats = setInterval(() => {
                    this.updateSystemStats();
                }, intervalMs);
                break;
            case 'sensorData':
                this.intervals.sensorData = setInterval(() => {
                    this.updateSensorData();
                }, intervalMs);
                break;
            case 'stressData':
                this.intervals.stressData = setInterval(() => {
                    this.updateStressData();
                }, intervalMs);
                break;
        }
    }
}

// 全局数据模拟器实例
let dataSimulator = null;

// 初始化数据模拟器
function initDataSimulator() {
    dataSimulator = new DataSimulator();
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(initDataSimulator, 300);
});
