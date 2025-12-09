/**
 * 海上平台图表系统 - 修复版
 * 修复图表加载问题并实现实时数据可视化
 */

class PlatformCharts {
    constructor() {
        this.charts = {};
        this.isInitialized = false;
        this.retryCount = 0;
        this.maxRetries = 5;
        
        this.init();
    }
    
    init() {
        // 等待DOM元素加载完成
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.init());
            return;
        }
        
        // 强制检查容器可见性
        const chartCards = document.querySelectorAll('.chart-card');
        if (chartCards.length > 0 && chartCards[0].offsetHeight === 0) {
            console.warn('Chart containers are hidden or have 0 height, waiting...');
            setTimeout(() => this.init(), 500);
            return;
        }
        
        // 检查Chart.js是否加载
        if (typeof Chart === 'undefined') {
            console.log('Chart.js not loaded, retrying...');
            this.retryCount++;
            
            if (this.retryCount < this.maxRetries) {
                setTimeout(() => this.init(), 1000);
                return;
            } else {
                console.error('Chart.js failed to load after multiple attempts');
                this.createFallbackCharts();
                return;
            }
        }
        
        console.log('Initializing Platform Charts...');
        
        try {
            // Chart.js全局配置
            Chart.defaults.font.family = 'Microsoft YaHei, Arial, sans-serif';
            Chart.defaults.color = '#ffffff';
            
            // 检查Canvas是否存在
            const c1 = document.getElementById('sensorTrendChart');
            const c2 = document.getElementById('deformationChart');
            const c3 = document.getElementById('stressChart');
            
            if (!c1 || !c2 || !c3) {
                console.error('Canvas elements not found');
                this.createFallbackCharts();
                return;
            }
            
            this.initSensorTrendChart();
            this.initDeformationChart();
            this.initStressChart();
            
            this.isInitialized = true;
            console.log('Platform Charts initialized successfully');
            
            // 开始数据更新
            this.startDataUpdates();
            this.updateDisplayValues();
            
        } catch (error) {
            console.error('Chart initialization failed:', error);
            this.createFallbackCharts();
        }
    }
    
    // 传感器监测趋势图
    initSensorTrendChart() {
        const ctx = document.getElementById('sensorTrendChart');
        if (!ctx) {
            console.warn('Sensor trend chart canvas not found');
            return;
        }
        
        const labels = this.generateTimeLabels(20);
        const tempData = this.generateTrendData(20, 20, 30, 23.6);
        const pressureData = this.generateTrendData(20, 2.0, 3.2, 2.5);
        const flowData = this.generateTrendData(20, 1100, 1400, 1196);
        
        this.charts.sensorTrend = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: '温度 (°C)',
                    data: tempData,
                    borderColor: '#ff6b6b',
                    backgroundColor: 'rgba(255, 107, 107, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 3,
                    yAxisID: 'y'
                }, {
                    label: '压力 (MPa)',
                    data: pressureData,
                    borderColor: '#40e0ff',
                    backgroundColor: 'rgba(64, 224, 255, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 3,
                    yAxisID: 'y1'
                }, {
                    label: '流量 (L/min)',
                    data: flowData,
                    borderColor: '#00ff88',
                    backgroundColor: 'rgba(0, 255, 136, 0.1)',
                    borderWidth: 2,
                    fill: false,
                    tension: 0.4,
                    pointRadius: 2,
                    yAxisID: 'y2'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false,
                },
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        labels: {
                            color: '#ccc',
                            usePointStyle: true,
                            padding: 15,
                            font: {
                                size: 11
                            }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(15, 23, 35, 0.95)',
                        titleColor: '#40e0ff',
                        bodyColor: '#ccc',
                        borderColor: 'rgba(64, 224, 255, 0.3)',
                        borderWidth: 1,
                        cornerRadius: 6
                    }
                },
                scales: {
                    x: {
                        display: true,
                        grid: {
                            color: 'rgba(64, 224, 255, 0.1)',
                            lineWidth: 1
                        },
                        ticks: {
                            color: '#888',
                            font: {
                                size: 10
                            },
                            maxTicksLimit: 10
                        }
                    },
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        title: {
                            display: true,
                            text: '温度 (°C)',
                            color: '#ff6b6b',
                            font: {
                                size: 11
                            }
                        },
                        grid: {
                            color: 'rgba(64, 224, 255, 0.1)'
                        },
                        ticks: {
                            color: '#ff6b6b',
                            font: {
                                size: 10
                            }
                        }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        title: {
                            display: true,
                            text: '压力 (MPa)',
                            color: '#40e0ff',
                            font: {
                                size: 11
                            }
                        },
                        grid: {
                            drawOnChartArea: false,
                        },
                        ticks: {
                            color: '#40e0ff',
                            font: {
                                size: 10
                            }
                        }
                    },
                    y2: {
                        type: 'linear',
                        display: false,
                        position: 'right'
                    }
                },
                elements: {
                    point: {
                        radius: 3,
                        hoverRadius: 6
                    }
                },
                animation: {
                    duration: 1000,
                    easing: 'easeInOutQuart'
                }
            }
        });
    }
    
    // 地质变形监测图
    initDeformationChart() {
        const ctx = document.getElementById('deformationChart');
        if (!ctx) {
            console.warn('Deformation chart canvas not found');
            return;
        }
        
        const labels = this.generateTimeLabels(15);
        const surfaceData = this.generateTrendData(15, -3, 4, 0.5);
        const downholeData = this.generateTrendData(15, -2, 3, -0.2);
        
        this.charts.deformation = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Surface WOR (mm)',
                    data: surfaceData,
                    borderColor: '#00ff88',
                    backgroundColor: 'rgba(0, 255, 136, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.3,
                    pointRadius: 3
                }, {
                    label: 'Downhole WOR (mm)',
                    data: downholeData,
                    borderColor: '#ffaa00',
                    backgroundColor: 'rgba(255, 170, 0, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.3,
                    pointRadius: 3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        labels: {
                            color: '#ccc',
                            usePointStyle: true,
                            font: {
                                size: 11
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {
                            color: 'rgba(64, 224, 255, 0.1)'
                        },
                        ticks: {
                            color: '#888',
                            font: {
                                size: 10
                            }
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: '变形量 (mm)',
                            color: '#ccc'
                        },
                        grid: {
                            color: 'rgba(64, 224, 255, 0.1)'
                        },
                        ticks: {
                            color: '#888'
                        }
                    }
                }
            }
        });
    }
    
    // 应力云图分析
    initStressChart() {
        const ctx = document.getElementById('stressChart');
        if (!ctx) {
            console.warn('Stress chart canvas not found');
            return;
        }
        
        const labels = ['位置1', '位置2', '位置3', '位置4', '位置5', '位置6'];
        const stressData = [180, 220, 95, 160, 240, 120];
        
        const backgroundColors = stressData.map(value => {
            if (value > 200) return 'rgba(255, 51, 102, 0.8)';
            if (value > 150) return 'rgba(255, 170, 0, 0.8)';
            return 'rgba(0, 255, 136, 0.8)';
        });
        
        this.charts.stress = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: '应力值 (MPa)',
                    data: stressData,
                    backgroundColor: backgroundColors,
                    borderColor: backgroundColors.map(color => color.replace('0.8', '1')),
                    borderWidth: 2,
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: 'y',
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        max: 300,
                        grid: {
                            color: 'rgba(64, 224, 255, 0.1)'
                        },
                        ticks: {
                            color: '#888',
                            callback: function(value) {
                                return value + ' MPa';
                            }
                        }
                    },
                    y: {
                        grid: {
                            color: 'rgba(64, 224, 255, 0.1)'
                        },
                        ticks: {
                            color: '#888'
                        }
                    }
                }
            }
        });
    }
    
    generateTimeLabels(count) {
        const labels = [];
        const now = new Date();
        
        for (let i = count - 1; i >= 0; i--) {
            const time = new Date(now.getTime() - i * 60000);
            labels.push(time.toLocaleTimeString('zh-CN', { 
                hour: '2-digit', 
                minute: '2-digit' 
            }));
        }
        
        return labels;
    }
    
    generateTrendData(count, min, max, baseValue = null) {
        const data = [];
        let current = baseValue || (min + max) / 2;
        
        for (let i = 0; i < count; i++) {
            const trend = Math.sin(i * 0.3) * 0.1;
            const noise = (Math.random() - 0.5) * (max - min) * 0.15;
            
            current += trend + noise;
            current = Math.max(min, Math.min(max, current));
            
            data.push(parseFloat(current.toFixed(2)));
        }
        
        return data;
    }
    
    startDataUpdates() {
        setInterval(() => {
            this.updateSensorData();
        }, 5000);
        
        setInterval(() => {
            this.updateDeformationData();
        }, 8000);
        
        setInterval(() => {
            this.updateStressData();
        }, 10000);
        
        setInterval(() => {
            this.updateFlowData();
        }, 3000);
    }
    
    updateSensorData() {
        if (!this.charts.sensorTrend) return;
        
        const chart = this.charts.sensorTrend;
        const now = new Date();
        const timeLabel = now.toLocaleTimeString('zh-CN', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        const newTemp = this.generateValue(20, 30);
        const newPressure = this.generateValue(2.0, 3.2);
        const newFlow = this.generateValue(1100, 1400);
        
        chart.data.labels.push(timeLabel);
        chart.data.datasets[0].data.push(newTemp);
        chart.data.datasets[1].data.push(newPressure);
        chart.data.datasets[2].data.push(newFlow);
        
        if (chart.data.labels.length > 20) {
            chart.data.labels.shift();
            chart.data.datasets[0].data.shift();
            chart.data.datasets[1].data.shift();
            chart.data.datasets[2].data.shift();
        }
        
        chart.update('none');
    }
    
    updateDeformationData() {
        if (!this.charts.deformation) return;
        
        const chart = this.charts.deformation;
        const timeLabel = new Date().toLocaleTimeString('zh-CN', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        const surfaceWOR = this.generateValue(-3, 4);
        const downholeWOR = this.generateValue(-2, 3);
        
        chart.data.labels.push(timeLabel);
        chart.data.datasets[0].data.push(surfaceWOR);
        chart.data.datasets[1].data.push(downholeWOR);
        
        if (chart.data.labels.length > 15) {
            chart.data.labels.shift();
            chart.data.datasets[0].data.shift();
            chart.data.datasets[1].data.shift();
        }
        
        chart.update('none');
    }
    
    updateStressData() {
        if (!this.charts.stress) return;
        
        const chart = this.charts.stress;
        const currentData = chart.data.datasets[0].data;
        const newStressData = [];
        
        for (let i = 0; i < currentData.length; i++) {
            const current = currentData[i];
            const variation = (Math.random() - 0.5) * 30;
            let newValue = current + variation;
            
            newValue = Math.max(50, Math.min(300, newValue));
            newStressData.push(Math.round(newValue));
        }
        
        const backgroundColors = newStressData.map(value => {
            if (value > 200) return 'rgba(255, 51, 102, 0.8)';
            if (value > 150) return 'rgba(255, 170, 0, 0.8)';
            return 'rgba(0, 255, 136, 0.8)';
        });
        
        chart.data.datasets[0].data = newStressData;
        chart.data.datasets[0].backgroundColor = backgroundColors;
        chart.data.datasets[0].borderColor = backgroundColors.map(color => 
            color.replace('0.8', '1')
        );
        
        chart.update();
        
        const hasHighStress = newStressData.some(value => value > 200);
        this.updateStressAlert(hasHighStress);
    }
    
    updateFlowData() {
        const newFlow = Math.round(this.generateValue(1100, 1400));
        
        const flowElement = document.getElementById('flowValue');
        if (flowElement) {
            flowElement.classList.add('updating');
            flowElement.textContent = newFlow;
            
            setTimeout(() => {
                flowElement.classList.remove('updating');
            }, 600);
        }
    }
    
    generateValue(min, max) {
        return Math.random() * (max - min) + min;
    }
    
    updateStressAlert(hasAlert) {
        const alertElement = document.querySelector('.alert-indicator');
        if (alertElement) {
            alertElement.style.display = hasAlert ? 'flex' : 'none';
        }
    }
    
    resizeCharts() {
        Object.values(this.charts).forEach(chart => {
            if (chart && typeof chart.resize === 'function') {
                chart.resize();
            }
        });
    }
    
    destroyAllCharts() {
        Object.keys(this.charts).forEach(key => {
            if (this.charts[key] && typeof this.charts[key].destroy === 'function') {
                this.charts[key].destroy();
                delete this.charts[key];
            }
        });
    }
    
    // 创建备用图表（当Chart.js加载失败时）
    createFallbackCharts() {
        console.log('Creating fallback charts...');
        
        // 简单的SVG图表代替
        const chartContainers = [
            { id: 'sensorTrendChart', type: '传感器趋势' },
            { id: 'deformationChart', type: '地质变形' },
            { id: 'stressChart', type: '应力分析' }
        ];
        
        chartContainers.forEach(({ id, type }) => {
            const canvas = document.getElementById(id);
            if (canvas && canvas.parentElement) {
                const fallbackDiv = document.createElement('div');
                fallbackDiv.className = 'fallback-chart';
                fallbackDiv.innerHTML = `
                    <div class="chart-placeholder">
                        <i class="fas fa-chart-line"></i>
                        <p>${type}图表</p>
                        <div class="chart-data">
                            <div class="data-item">
                                <span class="label">当前值:</span>
                                <span class="value" id="${id}Value">--</span>
                            </div>
                            <div class="data-item">
                                <span class="label">状态:</span>
                                <span class="status normal">正常</span>
                            </div>
                        </div>
                    </div>
                `;
                
                // 添加样式
                fallbackDiv.style.cssText = `
                    width: 100%;
                    height: 200px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: rgba(0, 255, 200, 0.05);
                    border: 1px solid rgba(0, 255, 200, 0.2);
                    border-radius: 8px;
                    color: #ccc;
                    text-align: center;
                `;
                
                canvas.parentElement.replaceChild(fallbackDiv, canvas);
            }
        });
        
        this.isInitialized = true;
        this.startDataUpdates();
        this.updateDisplayValues();
    }
    
    // 更新显示数值
    updateDisplayValues() {
        // 更新流量数值
        const flowValueElement = document.getElementById('flowValue');
        if (flowValueElement) {
            const currentFlow = 1100 + Math.random() * 200;
            flowValueElement.textContent = Math.round(currentFlow);
        }
        
        // 更新其他数值...
        setTimeout(() => {
            if (this.isInitialized) {
                this.updateDisplayValues();
            }
        }, 2000);
    }
}

window.platformCharts = null;

document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        window.platformCharts = new PlatformCharts();
    }, 300);
});
