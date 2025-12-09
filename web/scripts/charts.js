/**
 * 数据可视化图表系统
 * 使用Chart.js创建各种监控图表
 */

class ChartManager {
    constructor() {
        this.charts = {};
        this.chartConfigs = {};
        this.init();
    }
    
    init() {
        // 检查Chart.js是否已加载
        if (typeof Chart === 'undefined') {
            console.error('Chart.js not loaded');
            setTimeout(() => this.init(), 500);
            return;
        }
        
        // 初始化所有图表
        try {
            this.initPressureGauge();
            this.initSensorChart();
            this.initDeformationChart();
            this.initStressChart();
            
            console.log('Chart Manager initialized successfully');
        } catch (error) {
            console.error('Chart initialization failed:', error);
            setTimeout(() => this.init(), 1000);
        }
    }
    
    // 压力仪表盘
    initPressureGauge() {
        const ctx = document.getElementById('pressureGauge');
        if (!ctx) return;
        
        this.charts.pressureGauge = new Chart(ctx, {
            type: 'doughnut',
            data: {
                datasets: [{
                    data: [2.5, 0.7], // 当前值, 剩余值
                    backgroundColor: [
                        'rgba(64, 224, 255, 0.8)',
                        'rgba(64, 224, 255, 0.1)'
                    ],
                    borderWidth: 0,
                    cutout: '75%'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        enabled: false
                    }
                },
                elements: {
                    arc: {
                        borderWidth: 0
                    }
                },
                animation: {
                    animateRotate: true,
                    duration: 1000
                }
            }
        });
    }
    
    // 传感器数据趋势图
    initSensorChart() {
        const ctx = document.getElementById('sensorChart');
        if (!ctx) return;
        
        // 生成初始数据
        const labels = this.generateTimeLabels(20);
        const temperatureData = this.generateTrendData(20, 22, 26);
        const pressureData = this.generateTrendData(20, 2.3, 2.8);
        
        this.charts.sensorChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: '温度 (°C)',
                    data: temperatureData,
                    borderColor: '#ff6b6b',
                    backgroundColor: 'rgba(255, 107, 107, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    yAxisID: 'y'
                }, {
                    label: '压力 (MPa)',
                    data: pressureData,
                    borderColor: '#40e0ff',
                    backgroundColor: 'rgba(64, 224, 255, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    yAxisID: 'y1'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false,
                },
                scales: {
                    x: {
                        display: true,
                        grid: {
                            color: 'rgba(64, 224, 255, 0.1)'
                        },
                        ticks: {
                            color: '#888'
                        }
                    },
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        grid: {
                            color: 'rgba(64, 224, 255, 0.1)'
                        },
                        ticks: {
                            color: '#888'
                        }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        grid: {
                            drawOnChartArea: false,
                        },
                        ticks: {
                            color: '#888'
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: true,
                        labels: {
                            color: '#ccc',
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(15, 23, 35, 0.9)',
                        titleColor: '#40e0ff',
                        bodyColor: '#ccc',
                        borderColor: 'rgba(64, 224, 255, 0.3)',
                        borderWidth: 1
                    }
                },
                elements: {
                    point: {
                        radius: 3,
                        hoverRadius: 5
                    }
                }
            }
        });
    }
    
    // 地质变形监测图
    initDeformationChart() {
        const ctx = document.getElementById('deformationChart');
        if (!ctx) return;
        
        const labels = this.generateTimeLabels(15);
        const surfaceData = this.generateTrendData(15, -2, 3);
        const downholeData = this.generateTrendData(15, -1, 2);
        
        this.charts.deformationChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Surface WOR',
                    data: surfaceData,
                    borderColor: '#00ff88',
                    backgroundColor: 'rgba(0, 255, 136, 0.1)',
                    borderWidth: 2,
                    fill: false,
                    tension: 0.3
                }, {
                    label: 'Downhole WOR',
                    data: downholeData,
                    borderColor: '#ffaa00',
                    backgroundColor: 'rgba(255, 170, 0, 0.1)',
                    borderWidth: 2,
                    fill: false,
                    tension: 0.3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        grid: {
                            color: 'rgba(64, 224, 255, 0.1)'
                        },
                        ticks: {
                            color: '#888'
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
                },
                plugins: {
                    legend: {
                        display: true,
                        labels: {
                            color: '#ccc',
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(15, 23, 35, 0.9)',
                        titleColor: '#40e0ff',
                        bodyColor: '#ccc',
                        borderColor: 'rgba(64, 224, 255, 0.3)',
                        borderWidth: 1
                    }
                },
                elements: {
                    point: {
                        radius: 2,
                        hoverRadius: 4
                    }
                }
            }
        });
    }
    
    // 应力分析图
    initStressChart() {
        const ctx = document.getElementById('stressChart');
        if (!ctx) return;
        
        const labels = ['位置1', '位置2', '位置3', '位置4', '位置5', '位置6'];
        const stressData = [180, 220, 95, 160, 240, 120];
        
        // 根据应力值设置颜色
        const backgroundColors = stressData.map(value => {
            if (value > 200) return 'rgba(255, 0, 0, 0.8)';    // 红色 - 高应力
            if (value > 100) return 'rgba(255, 255, 0, 0.8)';  // 黄色 - 中等应力
            return 'rgba(0, 255, 0, 0.8)';                     // 绿色 - 低应力
        });
        
        this.charts.stressChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: '应力值 (MPa)',
                    data: stressData,
                    backgroundColor: backgroundColors,
                    borderColor: backgroundColors.map(color => color.replace('0.8', '1')),
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: 'y',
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
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(15, 23, 35, 0.9)',
                        titleColor: '#40e0ff',
                        bodyColor: '#ccc',
                        borderColor: 'rgba(64, 224, 255, 0.3)',
                        borderWidth: 1,
                        callbacks: {
                            label: function(context) {
                                const value = context.parsed.x;
                                let status = '';
                                if (value > 200) status = ' (高应力区)';
                                else if (value > 100) status = ' (中等应力)';
                                else status = ' (安全范围)';
                                return `应力: ${value} MPa${status}`;
                            }
                        }
                    }
                },
                elements: {
                    bar: {
                        borderRadius: 4
                    }
                }
            }
        });
    }
    
    // 生成时间标签
    generateTimeLabels(count) {
        const labels = [];
        const now = new Date();
        
        for (let i = count - 1; i >= 0; i--) {
            const time = new Date(now.getTime() - i * 60000); // 每分钟一个点
            labels.push(time.toLocaleTimeString('zh-CN', { 
                hour: '2-digit', 
                minute: '2-digit' 
            }));
        }
        
        return labels;
    }
    
    // 生成趋势数据
    generateTrendData(count, min, max) {
        const data = [];
        let current = (min + max) / 2;
        
        for (let i = 0; i < count; i++) {
            // 添加随机波动
            const change = (Math.random() - 0.5) * (max - min) * 0.1;
            current += change;
            
            // 确保在范围内
            current = Math.max(min, Math.min(max, current));
            
            data.push(parseFloat(current.toFixed(2)));
        }
        
        return data;
    }
    
    // 更新压力仪表盘
    updatePressureGauge(value, max = 3.2) {
        if (!this.charts.pressureGauge) return;
        
        const percentage = Math.min(value / max, 1);
        this.charts.pressureGauge.data.datasets[0].data = [
            percentage * 100,
            (1 - percentage) * 100
        ];
        this.charts.pressureGauge.update('none');
        
        // 更新显示值
        document.getElementById('pressureValue').textContent = value.toFixed(1);
    }
    
    // 添加新的传感器数据点
    addSensorDataPoint(temperature, pressure) {
        if (!this.charts.sensorChart) return;
        
        const chart = this.charts.sensorChart;
        const now = new Date();
        const timeLabel = now.toLocaleTimeString('zh-CN', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        // 添加新标签
        chart.data.labels.push(timeLabel);
        chart.data.datasets[0].data.push(temperature);
        chart.data.datasets[1].data.push(pressure);
        
        // 保持最多20个数据点
        if (chart.data.labels.length > 20) {
            chart.data.labels.shift();
            chart.data.datasets[0].data.shift();
            chart.data.datasets[1].data.shift();
        }
        
        chart.update('none');
    }
    
    // 添加地质变形数据点
    addDeformationDataPoint(surface, downhole) {
        if (!this.charts.deformationChart) return;
        
        const chart = this.charts.deformationChart;
        const now = new Date();
        const timeLabel = now.toLocaleTimeString('zh-CN', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        chart.data.labels.push(timeLabel);
        chart.data.datasets[0].data.push(surface);
        chart.data.datasets[1].data.push(downhole);
        
        // 保持最多15个数据点
        if (chart.data.labels.length > 15) {
            chart.data.labels.shift();
            chart.data.datasets[0].data.shift();
            chart.data.datasets[1].data.shift();
        }
        
        chart.update('none');
    }
    
    // 更新应力分析数据
    updateStressData(newData) {
        if (!this.charts.stressChart) return;
        
        const chart = this.charts.stressChart;
        chart.data.datasets[0].data = newData;
        
        // 更新颜色
        const backgroundColors = newData.map(value => {
            if (value > 200) return 'rgba(255, 0, 0, 0.8)';
            if (value > 100) return 'rgba(255, 255, 0, 0.8)';
            return 'rgba(0, 255, 0, 0.8)';
        });
        
        chart.data.datasets[0].backgroundColor = backgroundColors;
        chart.data.datasets[0].borderColor = backgroundColors.map(color => 
            color.replace('0.8', '1')
        );
        
        chart.update();
    }
    
    // 销毁所有图表
    destroyAllCharts() {
        Object.keys(this.charts).forEach(key => {
            if (this.charts[key]) {
                this.charts[key].destroy();
                delete this.charts[key];
            }
        });
    }
    
    // 重新调整图表大小
    resizeCharts() {
        Object.values(this.charts).forEach(chart => {
            if (chart) {
                chart.resize();
            }
        });
    }
}

// 全局图表管理器实例
let chartManager = null;

// 初始化图表
function initCharts() {
    chartManager = new ChartManager();
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(initCharts, 200);
});
