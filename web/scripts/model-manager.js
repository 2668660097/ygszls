/**
 * GLB模型管理器
 * 实现类似第三张图片的文件管理界面
 */

class ModelManager {
    constructor() {
        this.models = [];
        this.currentPage = 1;
        this.pageSize = 10;
        this.totalModels = 0;
        
        this.init();
    }
    
    init() {
        console.log('Model Manager initializing...');
        
        this.setupEventListeners();
        this.loadModelList();
        this.updateStats();
        
        console.log('Model Manager initialized');
    }
    
    setupEventListeners() {
        // 添加模型按钮
        const addBtn = document.getElementById('addModelBtn');
        if (addBtn) {
            addBtn.addEventListener('click', () => {
                this.showFileDialog();
            });
        }
        
        // 分页控制
        this.setupPaginationControls();
        
        // 页面大小选择
        const pageSizeSelect = document.querySelector('.page-size-select');
        if (pageSizeSelect) {
            pageSizeSelect.addEventListener('change', (e) => {
                this.pageSize = parseInt(e.target.value);
                this.currentPage = 1;
                this.renderModelList();
            });
        }
    }
    
    setupPaginationControls() {
        const prevBtn = document.querySelector('.page-btn:first-of-type');
        const nextBtn = document.querySelector('.page-btn:last-of-type');
        
        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                if (this.currentPage > 1) {
                    this.currentPage--;
                    this.renderModelList();
                }
            });
        }
        
        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                const totalPages = Math.ceil(this.totalModels / this.pageSize);
                if (this.currentPage < totalPages) {
                    this.currentPage++;
                    this.renderModelList();
                }
            });
        }
    }
    
    loadModelList() {
        // 模拟加载已有的模型文件
        this.models = [
            {
                id: 'valve_fixed',
                name: 'valve_fixed.glb',
                type: 'GLB文件',
                size: '23.25 MB',
                status: 'success',
                uploadTime: '2025/12/3 20:46:59',
                vertexCount: 45230,
                polygonCount: 22615
            }
        ];
        
        // 检查是否有其他GLB文件
        this.scanForModels();
        
        this.totalModels = this.models.length;
        this.renderModelList();
    }
    
    scanForModels() {
        // 模拟扫描模型目录
        const predefinedModels = [
            'pipeline_base.glb',
            'smart_sensor.glb', 
            'geo_terrain.glb',
            'fea_simulation.glb',
            'cathodic_protection.glb'
        ];
        
        predefinedModels.forEach(modelName => {
            if (!this.models.find(m => m.name === modelName)) {
                this.models.push({
                    id: modelName.replace('.glb', ''),
                    name: modelName,
                    type: 'GLB文件',
                    size: this.generateRandomSize(),
                    status: 'pending',
                    uploadTime: '待生成',
                    vertexCount: 0,
                    polygonCount: 0
                });
            }
        });
    }
    
    generateRandomSize() {
        const sizeKB = Math.floor(Math.random() * 50000) + 5000; // 5MB-50MB
        if (sizeKB > 1000) {
            return (sizeKB / 1000).toFixed(2) + ' MB';
        }
        return sizeKB + ' KB';
    }
    
    renderModelList() {
        const container = document.getElementById('modelListContent');
        if (!container) return;
        
        const startIndex = (this.currentPage - 1) * this.pageSize;
        const endIndex = Math.min(startIndex + this.pageSize, this.totalModels);
        const pageModels = this.models.slice(startIndex, endIndex);
        
        container.innerHTML = '';
        
        pageModels.forEach(model => {
            const modelItem = this.createModelItem(model);
            container.appendChild(modelItem);
        });
        
        this.updatePaginationInfo();
        this.updateStats();
    }
    
    createModelItem(model) {
        const item = document.createElement('div');
        item.className = 'model-item';
        
        item.innerHTML = `
            <div class="item-content">
                <div class="model-name">
                    <i class="fas fa-cube"></i>
                    <span>${model.name}</span>
                </div>
                <div class="model-type">
                    <span class="type-badge">${model.type}</span>
                </div>
                <div class="model-size">${model.size}</div>
                <div class="model-status">
                    <span class="status-badge ${model.status}">${this.getStatusText(model.status)}</span>
                </div>
                <div class="upload-time">${model.uploadTime}</div>
                <div class="model-actions">
                    <button class="action-btn load-btn" title="加载模型" ${model.status === 'pending' ? 'disabled' : ''}>
                        <i class="fas fa-play"></i>
                    </button>
                    <button class="action-btn download-btn" title="下载模型" ${model.status === 'pending' ? 'disabled' : ''}>
                        <i class="fas fa-download"></i>
                    </button>
                    <button class="action-btn info-btn" title="模型信息">
                        <i class="fas fa-info"></i>
                    </button>
                    <button class="action-btn delete-btn" title="删除模型">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
        
        // 绑定事件
        this.bindModelItemEvents(item, model);
        
        return item;
    }
    
    bindModelItemEvents(item, model) {
        const loadBtn = item.querySelector('.load-btn');
        const downloadBtn = item.querySelector('.download-btn');
        const infoBtn = item.querySelector('.info-btn');
        const deleteBtn = item.querySelector('.delete-btn');
        
        if (loadBtn && model.status === 'success') {
            loadBtn.addEventListener('click', () => {
                this.loadModel(model);
            });
        }
        
        if (downloadBtn && model.status === 'success') {
            downloadBtn.addEventListener('click', () => {
                this.downloadModel(model);
            });
        }
        
        if (infoBtn) {
            infoBtn.addEventListener('click', () => {
                this.showModelInfo(model);
            });
        }
        
        if (deleteBtn) {
            deleteBtn.addEventListener('click', () => {
                this.deleteModel(model);
            });
        }
    }
    
    getStatusText(status) {
        const statusMap = {
            success: '已上传',
            pending: '待生成',
            loading: '加载中',
            error: '错误'
        };
        return statusMap[status] || status;
    }
    
    updatePaginationInfo() {
        const paginationInfo = document.querySelector('.pagination-info');
        const currentPageElement = document.querySelector('.current-page');
        const prevBtn = document.querySelector('.page-btn:first-of-type');
        const nextBtn = document.querySelector('.page-btn:last-of-type');
        
        const totalPages = Math.ceil(this.totalModels / this.pageSize);
        const startItem = (this.currentPage - 1) * this.pageSize + 1;
        const endItem = Math.min(this.currentPage * this.pageSize, this.totalModels);
        
        if (paginationInfo) {
            paginationInfo.textContent = `显示: ${startItem} - ${endItem}, 共 ${this.totalModels} 条`;
        }
        
        if (currentPageElement) {
            currentPageElement.textContent = this.currentPage;
        }
        
        if (prevBtn) {
            prevBtn.disabled = this.currentPage <= 1;
        }
        
        if (nextBtn) {
            nextBtn.disabled = this.currentPage >= totalPages;
        }
    }
    
    updateStats() {
        const totalElement = document.getElementById('totalModels');
        const sizeElement = document.getElementById('totalSize');
        const validElement = document.getElementById('validModels');
        
        const validModels = this.models.filter(m => m.status === 'success').length;
        const totalSize = this.calculateTotalSize();
        
        if (totalElement) {
            totalElement.textContent = this.totalModels;
        }
        
        if (sizeElement) {
            sizeElement.textContent = totalSize;
        }
        
        if (validElement) {
            validElement.textContent = validModels;
        }
    }
    
    calculateTotalSize() {
        let totalBytes = 0;
        
        this.models.forEach(model => {
            if (model.status === 'success' && model.size) {
                const sizeStr = model.size.replace(/[^0-9.]/g, '');
                const sizeNum = parseFloat(sizeStr);
                
                if (model.size.includes('MB')) {
                    totalBytes += sizeNum * 1024 * 1024;
                } else if (model.size.includes('KB')) {
                    totalBytes += sizeNum * 1024;
                }
            }
        });
        
        if (totalBytes > 1024 * 1024) {
            return (totalBytes / (1024 * 1024)).toFixed(2) + ' MB';
        } else if (totalBytes > 1024) {
            return (totalBytes / 1024).toFixed(2) + ' KB';
        }
        
        return totalBytes + ' B';
    }
    
    // 模型操作
    loadModel(model) {
        console.log(`Loading model: ${model.name}`);
        
        // 关闭模态框
        if (window.platformController) {
            window.platformController.hideModelManager();
        }
        
        // 加载模型到3D视图器
        const modelKey = model.id.replace('_glb', '').replace('-', '_');
        if (window.platformViewer) {
            window.platformViewer.loadModel(modelKey);
        }
        
        // 显示通知
        if (window.platformController) {
            window.platformController.showNotification(`模型 ${model.name} 加载成功`, 'success');
        }
    }
    
    downloadModel(model) {
        console.log(`Downloading model: ${model.name}`);
        
        // 模拟下载
        const link = document.createElement('a');
        link.href = `./models/${model.name}`;
        link.download = model.name;
        link.click();
        
        if (window.platformController) {
            window.platformController.showNotification(`开始下载 ${model.name}`, 'info');
        }
    }
    
    showModelInfo(model) {
        const infoModal = this.createInfoModal(model);
        document.body.appendChild(infoModal);
    }
    
    createInfoModal(model) {
        const modal = document.createElement('div');
        modal.className = 'info-modal-overlay';
        
        modal.innerHTML = `
            <div class="info-modal">
                <div class="info-modal-header">
                    <h3><i class="fas fa-info-circle"></i> 模型信息</h3>
                    <button class="info-modal-close">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="info-modal-content">
                    <div class="info-grid">
                        <div class="info-item">
                            <label>文件名:</label>
                            <span>${model.name}</span>
                        </div>
                        <div class="info-item">
                            <label>文件大小:</label>
                            <span>${model.size}</span>
                        </div>
                        <div class="info-item">
                            <label>文件类型:</label>
                            <span>${model.type}</span>
                        </div>
                        <div class="info-item">
                            <label>状态:</label>
                            <span class="status-badge ${model.status}">${this.getStatusText(model.status)}</span>
                        </div>
                        <div class="info-item">
                            <label>上传时间:</label>
                            <span>${model.uploadTime}</span>
                        </div>
                        <div class="info-item">
                            <label>顶点数:</label>
                            <span>${model.vertexCount.toLocaleString()}</span>
                        </div>
                        <div class="info-item">
                            <label>多边形数:</label>
                            <span>${model.polygonCount.toLocaleString()}</span>
                        </div>
                        <div class="info-item">
                            <label>模型ID:</label>
                            <span>${model.id}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // 样式
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.7);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 10001;
        `;
        
        // 添加样式
        if (!document.getElementById('info-modal-styles')) {
            const style = document.createElement('style');
            style.id = 'info-modal-styles';
            style.textContent = `
                .info-modal {
                    background: rgba(15, 20, 25, 0.95);
                    border: 1px solid rgba(0, 255, 200, 0.3);
                    border-radius: 12px;
                    width: 500px;
                    max-width: 90vw;
                    backdrop-filter: blur(15px);
                }
                .info-modal-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 1rem 1.5rem;
                    background: rgba(0, 255, 200, 0.1);
                    border-bottom: 1px solid rgba(0, 255, 200, 0.2);
                    color: #00ffc8;
                }
                .info-modal-close {
                    background: rgba(255, 51, 102, 0.1);
                    border: 1px solid rgba(255, 51, 102, 0.3);
                    border-radius: 6px;
                    color: #ff3366;
                    padding: 8px;
                    cursor: pointer;
                }
                .info-modal-content {
                    padding: 1.5rem;
                }
                .info-grid {
                    display: grid;
                    gap: 1rem;
                }
                .info-item {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 0.5rem 0;
                    border-bottom: 1px solid rgba(0, 255, 200, 0.1);
                }
                .info-item label {
                    font-weight: 600;
                    color: #ccc;
                }
                .info-item span {
                    color: #fff;
                }
            `;
            document.head.appendChild(style);
        }
        
        // 关闭事件
        modal.addEventListener('click', (e) => {
            if (e.target === modal || e.target.closest('.info-modal-close')) {
                modal.remove();
            }
        });
        
        return modal;
    }
    
    deleteModel(model) {
        const confirmMsg = `确定要删除模型 "${model.name}" 吗？此操作不可撤销。`;
        
        if (confirm(confirmMsg)) {
            // 从列表中移除
            this.models = this.models.filter(m => m.id !== model.id);
            this.totalModels = this.models.length;
            
            // 重新渲染
            this.renderModelList();
            
            console.log(`Model deleted: ${model.name}`);
            
            if (window.platformController) {
                window.platformController.showNotification(`模型 ${model.name} 已删除`, 'info');
            }
        }
    }
    
    showFileDialog() {
        // 创建文件输入
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = '.glb,.gltf';
        fileInput.multiple = true;
        
        fileInput.addEventListener('change', (e) => {
            const files = Array.from(e.target.files);
            files.forEach(file => {
                this.addNewModel(file);
            });
        });
        
        fileInput.click();
    }
    
    addNewModel(file) {
        const newModel = {
            id: `custom_${Date.now()}`,
            name: file.name,
            type: 'GLB文件',
            size: this.formatFileSize(file.size),
            status: 'loading',
            uploadTime: new Date().toLocaleString('zh-CN'),
            vertexCount: 0,
            polygonCount: 0,
            file: file
        };
        
        this.models.unshift(newModel);
        this.totalModels = this.models.length;
        
        // 重新渲染
        this.renderModelList();
        
        // 模拟上传过程
        setTimeout(() => {
            newModel.status = 'success';
            newModel.vertexCount = Math.floor(Math.random() * 50000) + 10000;
            newModel.polygonCount = Math.floor(newModel.vertexCount / 2);
            
            this.renderModelList();
            
            if (window.platformController) {
                window.platformController.showNotification(`模型 ${file.name} 上传成功`, 'success');
            }
        }, 2000);
    }
    
    formatFileSize(bytes) {
        if (bytes === 0) return '0 B';
        
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
}

// 全局暴露
window.ModelManager = ModelManager;
