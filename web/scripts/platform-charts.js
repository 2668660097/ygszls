/**
 * 海上平台图表系统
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
        // 检查Chart.js是否加载
        if (typeof Chart === 'undefined') {
            console.log('Chart.js not loaded, retrying...');
            this.retryCount++;
            
            if (this.retryCount < this.maxRetries) {
                setTimeout(() => this.init(), 1000);
                return;
            } else {
                console.error('Chart.js failed to load after multiple attempts');
                return;
            }
        }
        
        console.log('Initializing Platform Charts...');
        
        try {
            // Chart.js全局配置
            Chart.defaults.font.family = 'Microsoft YaHei, Arial, sans-serif';
            Chart.defaults.color = '#ffffff';
            
            this.initSensorTrendChart();
            this.initDeformationChart();
            this.initStressChart();
            
            this.isInitialized = true;
            console.log('Platform Charts initialized successfully');
            
            // 开始数据更新
            this.startDataUpdates();
            
        } catch (error) {
            console.error('Chart initialization failed:', error);
            setTimeout(() => this.init(), 2000);
        }
    }
    
    // 传感器监测趋势图
    initSensorTrendChart() {
        const ctx = document.getElementById('sensorTrendChart');
        if (!ctx) {
            console.warn('Sensor trend chart canvas not found');
            return;
        }
        
        // 生成初始数据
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
                    pointHoverRadius: 5,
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
                    pointHoverRadius: 5,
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
                    pointHoverRadius: 4,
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
                            color: 'rgba(64, 224, 255, 0.1)',
                            lineWidth: 1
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
                        hoverRadius: 6,
                        backgroundColor: function(context) {
                            return context.dataset.borderColor;
                        }
                    },
                    line: {
                        borderJoinStyle: 'round'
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
                        grid: {
                            color: 'rgba(64, 224, 255, 0.1)',
                            lineWidth: 1
                        },
                        ticks: {
                            color: '#888',
                            font: {
                                size: 10
                            },
                            maxTicksLimit: 8
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: '变形量 (mm)',
                            color: '#ccc',
                            font: {
                                size: 11
                            }
                        },
                        grid: {
                            color: 'rgba(64, 224, 255, 0.1)',
                            lineWidth: 1
                        },
                        ticks: {
                            color: '#888',
                            font: {
                                size: 10
                            }
                        }
                    }
                },
                elements: {
                    point: {
                        radius: 3,
                        hoverRadius: 5
                    }
                },
                animation: {
                    duration: 1000,
                    easing: 'easeInOutQuart'
                }\n                    }\n                },\n                animation: {\n                    duration: 1000,\n                    easing: 'easeInOutQuart'\n                }\n            }\n        });\n    }\n    \n    // 应力云图分析\n    initStressChart() {\n        const ctx = document.getElementById('stressChart');\n        if (!ctx) {\n            console.warn('Stress chart canvas not found');\n            return;\n        }\n        \n        const labels = ['位置1', '位置2', '位置3', '位置4', '位置5', '位置6'];\n        const stressData = [180, 220, 95, 160, 240, 120];\n        \n        // 根据应力值设置颜色\n        const backgroundColors = stressData.map(value => {\n            if (value > 200) return 'rgba(255, 51, 102, 0.8)';    // 红色 - 危险\n            if (value > 150) return 'rgba(255, 170, 0, 0.8)';     // 黄色 - 警告\n            return 'rgba(0, 255, 136, 0.8)';                      // 绿色 - 正常\n        });\n        \n        const borderColors = backgroundColors.map(color => \n            color.replace('0.8', '1')\n        );\n        \n        this.charts.stress = new Chart(ctx, {\n            type: 'bar',\n            data: {\n                labels: labels,\n                datasets: [{\n                    label: '应力值 (MPa)',\n                    data: stressData,\n                    backgroundColor: backgroundColors,\n                    borderColor: borderColors,\n                    borderWidth: 2,\n                    borderRadius: 4,\n                    borderSkipped: false\n                }]\n            },\n            options: {\n                responsive: true,\n                maintainAspectRatio: false,\n                indexAxis: 'y',\n                plugins: {\n                    legend: {\n                        display: false\n                    },\n                    tooltip: {\n                        backgroundColor: 'rgba(15, 23, 35, 0.95)',\n                        titleColor: '#40e0ff',\n                        bodyColor: '#ccc',\n                        borderColor: 'rgba(64, 224, 255, 0.3)',\n                        borderWidth: 1,\n                        cornerRadius: 6,\n                        callbacks: {\n                            label: function(context) {\n                                const value = context.parsed.x;\n                                let status = '';\n                                if (value > 200) status = ' (危险区域)';\n                                else if (value > 150) status = ' (警告范围)';\n                                else status = ' (安全范围)';\n                                return `应力: ${value} MPa${status}`;\n                            }\n                        }\n                    }\n                },\n                scales: {\n                    x: {\n                        beginAtZero: true,\n                        max: 300,\n                        title: {\n                            display: true,\n                            text: '应力值 (MPa)',\n                            color: '#ccc',\n                            font: {\n                                size: 11\n                            }\n                        },\n                        grid: {\n                            color: 'rgba(64, 224, 255, 0.1)',\n                            lineWidth: 1\n                        },\n                        ticks: {\n                            color: '#888',\n                            font: {\n                                size: 10\n                            },\n                            callback: function(value) {\n                                return value + ' MPa';\n                            }\n                        }\n                    },\n                    y: {\n                        grid: {\n                            color: 'rgba(64, 224, 255, 0.1)',\n                            lineWidth: 1\n                        },\n                        ticks: {\n                            color: '#888',\n                            font: {\n                                size: 10\n                            }\n                        }\n                    }\n                },\n                elements: {\n                    bar: {\n                        borderWidth: 2\n                    }\n                },\n                animation: {\n                    duration: 1200,\n                    easing: 'easeInOutBounce'\n                }\n            }\n        });\n    }\n    \n    // 生成时间标签\n    generateTimeLabels(count) {\n        const labels = [];\n        const now = new Date();\n        \n        for (let i = count - 1; i >= 0; i--) {\n            const time = new Date(now.getTime() - i * 60000); // 每分钟一个点\n            labels.push(time.toLocaleTimeString('zh-CN', { \n                hour: '2-digit', \n                minute: '2-digit' \n            }));\n        }\n        \n        return labels;\n    }\n    \n    // 生成趋势数据\n    generateTrendData(count, min, max, baseValue = null) {\n        const data = [];\n        let current = baseValue || (min + max) / 2;\n        \n        for (let i = 0; i < count; i++) {\n            // 添加随机波动和趋势\n            const trend = Math.sin(i * 0.3) * 0.1; // 轻微趋势\n            const noise = (Math.random() - 0.5) * (max - min) * 0.15; // 噪声\n            \n            current += trend + noise;\n            \n            // 确保在范围内\n            current = Math.max(min, Math.min(max, current));\n            \n            data.push(parseFloat(current.toFixed(2)));\n        }\n        \n        return data;\n    }\n    \n    // 开始数据更新\n    startDataUpdates() {\n        // 传感器数据更新 - 每5秒\n        setInterval(() => {\n            this.updateSensorData();\n        }, 5000);\n        \n        // 地质变形数据更新 - 每8秒\n        setInterval(() => {\n            this.updateDeformationData();\n        }, 8000);\n        \n        // 应力数据更新 - 每10秒\n        setInterval(() => {\n            this.updateStressData();\n        }, 10000);\n        \n        // 流量数据更新 - 每3秒\n        setInterval(() => {\n            this.updateFlowData();\n        }, 3000);\n    }\n    \n    // 更新传感器数据\n    updateSensorData() {\n        if (!this.charts.sensorTrend) return;\n        \n        const chart = this.charts.sensorTrend;\n        const now = new Date();\n        const timeLabel = now.toLocaleTimeString('zh-CN', { \n            hour: '2-digit', \n            minute: '2-digit' \n        });\n        \n        // 生成新数据\n        const newTemp = this.generateValue(20, 30);\n        const newPressure = this.generateValue(2.0, 3.2);\n        const newFlow = this.generateValue(1100, 1400);\n        \n        // 添加新数据点\n        chart.data.labels.push(timeLabel);\n        chart.data.datasets[0].data.push(newTemp);\n        chart.data.datasets[1].data.push(newPressure);\n        chart.data.datasets[2].data.push(newFlow);\n        \n        // 保持最多20个数据点\n        if (chart.data.labels.length > 20) {\n            chart.data.labels.shift();\n            chart.data.datasets[0].data.shift();\n            chart.data.datasets[1].data.shift();\n            chart.data.datasets[2].data.shift();\n        }\n        \n        chart.update('none');\n        \n        // 更新空间数据点\n        this.updateSpatialDataPoint('pressure', newPressure, 'MPa');\n        this.updateSpatialDataPoint('temp', newTemp, '°C');\n    }\n    \n    // 更新地质变形数据\n    updateDeformationData() {\n        if (!this.charts.deformation) return;\n        \n        const chart = this.charts.deformation;\n        const now = new Date();\n        const timeLabel = now.toLocaleTimeString('zh-CN', { \n            hour: '2-digit', \n            minute: '2-digit' \n        });\n        \n        const surfaceWOR = this.generateValue(-3, 4);\n        const downholeWOR = this.generateValue(-2, 3);\n        \n        chart.data.labels.push(timeLabel);\n        chart.data.datasets[0].data.push(surfaceWOR);\n        chart.data.datasets[1].data.push(downholeWOR);\n        \n        // 保持最多15个数据点\n        if (chart.data.labels.length > 15) {\n            chart.data.labels.shift();\n            chart.data.datasets[0].data.shift();\n            chart.data.datasets[1].data.shift();\n        }\n        \n        chart.update('none');\n    }\n    \n    // 更新应力数据\n    updateStressData() {\n        if (!this.charts.stress) return;\n        \n        const chart = this.charts.stress;\n        \n        // 生成新的应力数据\n        const newStressData = [];\n        const currentData = chart.data.datasets[0].data;\n        \n        for (let i = 0; i < currentData.length; i++) {\n            const current = currentData[i];\n            const variation = (Math.random() - 0.5) * 30; // ±15 MPa变化\n            let newValue = current + variation;\n            \n            // 限制范围\n            newValue = Math.max(50, Math.min(300, newValue));\n            newStressData.push(Math.round(newValue));\n        }\n        \n        // 更新颜色\n        const backgroundColors = newStressData.map(value => {\n            if (value > 200) return 'rgba(255, 51, 102, 0.8)';\n            if (value > 150) return 'rgba(255, 170, 0, 0.8)';\n            return 'rgba(0, 255, 136, 0.8)';\n        });\n        \n        chart.data.datasets[0].data = newStressData;\n        chart.data.datasets[0].backgroundColor = backgroundColors;\n        chart.data.datasets[0].borderColor = backgroundColors.map(color => \n            color.replace('0.8', '1')\n        );\n        \n        chart.update();\n        \n        // 更新应力监测点\n        const maxStress = Math.max(...newStressData);\n        this.updateSpatialDataPoint('stress', maxStress, 'MPa');\n        \n        // 检查警报\n        const hasHighStress = newStressData.some(value => value > 200);\n        this.updateStressAlert(hasHighStress);\n    }\n    \n    // 更新流量数据显示\n    updateFlowData() {\n        const newFlow = Math.round(this.generateValue(1100, 1400));\n        \n        const flowElement = document.getElementById('flowValue');\n        if (flowElement) {\n            // 添加更新动画\n            flowElement.classList.add('updating');\n            flowElement.textContent = newFlow;\n            \n            setTimeout(() => {\n                flowElement.classList.remove('updating');\n            }, 600);\n        }\n    }\n    \n    // 生成随机值\n    generateValue(min, max) {\n        return Math.random() * (max - min) + min;\n    }\n    \n    // 更新空间数据点\n    updateSpatialDataPoint(type, value, unit) {\n        const point = document.querySelector(`.${type}-point`);\n        if (!point) return;\n        \n        // 更新数据属性\n        point.setAttribute('data-value', value.toFixed(1));\n        point.setAttribute('data-unit', unit);\n        \n        // 更新点击提示\n        const label = point.querySelector('.point-label');\n        if (label) {\n            label.textContent = `${this.getDataTypeLabel(type)}: ${value.toFixed(1)} ${unit}`;\n        }\n        \n        // 根据数值调整样式\n        const pulse = point.querySelector('.point-pulse');\n        if (pulse) {\n            this.updatePointStyle(pulse, type, value);\n        }\n        \n        // 触发动画\n        point.style.transform = 'scale(1.1)';\n        setTimeout(() => {\n            point.style.transform = 'scale(1)';\n        }, 300);\n    }\n    \n    updatePointStyle(element, type, value) {\n        let color = '#00ffc8';\n        let intensity = 1;\n        \n        switch (type) {\n            case 'pressure':\n                intensity = Math.min(value / 3.2, 1);\n                color = value > 2.8 ? '#ffaa00' : value > 3.0 ? '#ff3366' : '#00ffc8';\n                break;\n            case 'temp':\n                intensity = Math.min((value - 20) / 10, 1);\n                color = value > 28 ? '#ff3366' : value > 25 ? '#ffaa00' : '#00ffc8';\n                break;\n            case 'stress':\n                intensity = Math.min(value / 250, 1);\n                color = value > 200 ? '#ff3366' : value > 150 ? '#ffaa00' : '#00ff88';\n                break;\n        }\n        \n        element.style.backgroundColor = color;\n        element.style.boxShadow = `0 0 ${15 + intensity * 10}px ${color}`;\n    }\n    \n    getDataTypeLabel(type) {\n        const labels = {\n            pressure: '压力监测',\n            temp: '温度监测',\n            stress: '应力监测'\n        };\n        return labels[type] || '数据监测';\n    }\n    \n    // 更新应力警报指示器\n    updateStressAlert(hasAlert) {\n        const alertElement = document.querySelector('.alert-indicator');\n        if (alertElement) {\n            alertElement.style.display = hasAlert ? 'flex' : 'none';\n        }\n    }\n    \n    // 重新调整图表大小\n    resizeCharts() {\n        Object.values(this.charts).forEach(chart => {\n            if (chart && typeof chart.resize === 'function') {\n                chart.resize();\n            }\n        });\n    }\n    \n    // 销毁所有图表\n    destroyAllCharts() {\n        Object.keys(this.charts).forEach(key => {\n            if (this.charts[key] && typeof this.charts[key].destroy === 'function') {\n                this.charts[key].destroy();\n                delete this.charts[key];\n            }\n        });\n    }\n}\n\n// 全局实例\nwindow.platformCharts = null;\n\n// 初始化\ndocument.addEventListener('DOMContentLoaded', () => {\n    setTimeout(() => {\n        window.platformCharts = new PlatformCharts();\n    }, 300);\n});"}
