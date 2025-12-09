/**
 * 实时折线图类
 */
class RealtimeChart {
    constructor(canvasId, options = {}) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) return;
        
        this.ctx = this.canvas.getContext('2d');
        this.data = [];
        this.maxPoints = options.maxPoints || 30;
        this.lineColor = options.lineColor || '#00ffc8';
        this.fillColor = options.fillColor || 'rgba(0, 255, 200, 0.15)';
        this.gridColor = options.gridColor || 'rgba(0, 255, 200, 0.1)';
        this.minValue = options.minValue || 0;
        this.maxValue = options.maxValue || 100;
        
        // 初始化随机数据
        for (let i = 0; i < this.maxPoints; i++) {
            const base = (this.minValue + this.maxValue) / 2;
            const range = (this.maxValue - this.minValue) * 0.3;
            this.data.push(base + (Math.random() - 0.5) * range);
        }
        
        this.resize();
        window.addEventListener('resize', () => this.resize());
    }
    
    resize() {
        if (!this.canvas) return;
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
    }
    
    addPoint(value) {
        this.data.push(value);
        if (this.data.length > this.maxPoints) {
            this.data.shift();
        }
    }
    
    draw() {
        if (!this.ctx) return;
        
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        const padding = 5;
        
        ctx.clearRect(0, 0, w, h);
        
        // 绘制网格
        ctx.strokeStyle = this.gridColor;
        ctx.lineWidth = 1;
        
        for (let i = 0; i <= 4; i++) {
            const y = padding + ((h - padding * 2) / 4) * i;
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(w - padding, y);
            ctx.stroke();
        }
        
        for (let i = 0; i <= 6; i++) {
            const x = padding + ((w - padding * 2) / 6) * i;
            ctx.beginPath();
            ctx.moveTo(x, padding);
            ctx.lineTo(x, h - padding);
            ctx.stroke();
        }
        
        if (this.data.length < 2) return;
        
        const stepX = (w - padding * 2) / (this.maxPoints - 1);
        const range = this.maxValue - this.minValue;
        const chartHeight = h - padding * 2;
        
        // 绘制填充区域
        ctx.beginPath();
        ctx.moveTo(padding, h - padding);
        
        this.data.forEach((value, i) => {
            const x = padding + i * stepX;
            const normalizedValue = (value - this.minValue) / range;
            const y = h - padding - normalizedValue * chartHeight * 0.9;
            ctx.lineTo(x, y);
        });
        
        ctx.lineTo(padding + (this.data.length - 1) * stepX, h - padding);
        ctx.closePath();
        ctx.fillStyle = this.fillColor;
        ctx.fill();
        
        // 绘制折线
        ctx.beginPath();
        ctx.strokeStyle = this.lineColor;
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        
        this.data.forEach((value, i) => {
            const x = padding + i * stepX;
            const normalizedValue = (value - this.minValue) / range;
            const y = h - padding - normalizedValue * chartHeight * 0.9;
            
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();
        
        // 绘制数据点
        this.data.forEach((value, i) => {
            if (i % 6 === 0 || i === this.data.length - 1) {
                const x = padding + i * stepX;
                const normalizedValue = (value - this.minValue) / range;
                const y = h - padding - normalizedValue * chartHeight * 0.9;
                
                ctx.beginPath();
                ctx.arc(x, y, 3, 0, Math.PI * 2);
                ctx.fillStyle = this.lineColor;
                ctx.fill();
            }
        });
        
        // 最新值高亮
        const lastValue = this.data[this.data.length - 1];
        const lastX = padding + (this.data.length - 1) * stepX;
        const lastNormalized = (lastValue - this.minValue) / range;
        const lastY = h - padding - lastNormalized * chartHeight * 0.9;
        
        ctx.beginPath();
        ctx.arc(lastX, lastY, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.strokeStyle = this.lineColor;
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // 发光效果
        ctx.beginPath();
        ctx.arc(lastX, lastY, 8, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(0, 255, 200, 0.3)';
        ctx.lineWidth = 2;
        ctx.stroke();
    }
}

// 初始化图表
let sensorChart, deformChart;

function initCharts() {
    sensorChart = new RealtimeChart('sensorChart', {
        minValue: 20,
        maxValue: 30,
        lineColor: '#00ffc8',
        fillColor: 'rgba(0, 255, 200, 0.15)'
    });
    
    deformChart = new RealtimeChart('deformChart', {
        minValue: 0,
        maxValue: 1,
        lineColor: '#ffaa00',
        fillColor: 'rgba(255, 170, 0, 0.15)'
    });
    
    // 开始更新
    updateCharts();
}

function updateCharts() {
    // 更新传感器图表 (温度)
    const temp = 22 + Math.random() * 5;
    sensorChart.addPoint(temp);
    sensorChart.draw();
    document.getElementById('tempValue').textContent = temp.toFixed(1) + '°C';
    
    // 更新压力
    const press = 2.3 + Math.random() * 0.5;
    document.getElementById('pressValue').textContent = press.toFixed(2) + ' MPa';
    
    // 更新变形图表
    const deform = 0.3 + Math.random() * 0.4;
    deformChart.addPoint(deform);
    deformChart.draw();
    document.getElementById('hDispValue').textContent = (0.1 + Math.random() * 0.1).toFixed(2) + ' mm';
    document.getElementById('vDispValue').textContent = deform.toFixed(2) + ' mm';
    
    // 更新流量
    const flow = 1150 + Math.random() * 100;
    document.getElementById('flowValue').innerHTML = Math.round(flow) + '<span class="metric-unit"> L/min</span>';
    
    // 更新时间
    document.getElementById('timeDisplay').textContent = new Date().toLocaleString('zh-CN');
    
    setTimeout(updateCharts, 1500);
}

// DOM加载完成后初始化
document.addEventListener('DOMContentLoaded', initCharts);
