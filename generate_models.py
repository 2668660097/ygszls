"""
批量3D模型生成脚本
用于生成数字孪生管道系统的所有5个模型并导出GLB文件
"""

import os
import sys
import time
from pathlib import Path

# 添加models目录到Python路径
models_dir = os.path.join(os.path.dirname(__file__), 'models')
sys.path.append(models_dir)

# 导入所有模型生成器
from pipeline_base import PipelineBaseGenerator
from smart_sensor import SmartSensorGenerator
from geo_terrain import GeoTerrainGenerator
from fea_simulation import FEASimulationGenerator
from cathodic_protection import CathodicProtectionGenerator


class ModelBatchGenerator:
    """批量模型生成器"""
    
    def __init__(self, output_dir="output"):
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(exist_ok=True)
        
        # 模型配置
        self.models_config = {
            "pipeline_base": {
                "generator": PipelineBaseGenerator,
                "filename": "pipeline_base.glb",
                "description": "基础管道架构模型 - 管道基础与设计属性模块、管道非结构化数据分析模块"
            },
            "smart_sensor": {
                "generator": SmartSensorGenerator,
                "filename": "smart_sensor.glb",
                "description": "智能感知节点模型 - 管道应力监测/工况特征模块"
            },
            "geo_terrain": {
                "generator": GeoTerrainGenerator,
                "filename": "geo_terrain.glb",
                "description": "地理环境与地形模型 - LiDAR/倾斜摄影地形特征模块、InSAR地表形变评估模块"
            },
            "fea_simulation": {
                "generator": FEASimulationGenerator,
                "filename": "fea_simulation.glb",
                "description": "应力云图仿真模型 - 有限元管道应力位移分析模块"
            },
            "cathodic_protection": {
                "generator": CathodicProtectionGenerator,
                "filename": "cathodic_protection.glb",
                "description": "阴极保护系统模型 - 阴极保护模块"
            }
        }
    
    def generate_single_model(self, model_key):
        """生成单个模型"""
        if model_key not in self.models_config:
            print(f"错误：未找到模型 '{model_key}'")
            return False
        
        config = self.models_config[model_key]
        output_path = self.output_dir / config["filename"]
        
        print(f"\n{'='*60}")
        print(f"开始生成: {config['description']}")
        print(f"输出文件: {output_path}")
        print(f"{'='*60}")
        
        try:
            start_time = time.time()
            
            # 创建生成器实例
            generator = config["generator"]()
            
            # 生成模型
            result = generator.generate_model(str(output_path))
            
            end_time = time.time()
            duration = end_time - start_time
            
            if os.path.exists(output_path):
                file_size = os.path.getsize(output_path)
                print(f"✅ 生成成功! 用时: {duration:.2f}秒")
                print(f"📁 文件大小: {file_size/1024/1024:.2f} MB")
                print(f"📍 文件路径: {output_path.absolute()}")
                return True
            else:
                print(f"❌ 生成失败: 文件未创建")
                return False
                
        except Exception as e:
            print(f"❌ 生成过程中出错: {str(e)}")
            import traceback
            traceback.print_exc()
            return False
    
    def generate_all_models(self):
        """批量生成所有模型"""
        print("\n" + "="*80)
        print("🚀 开始批量生成数字孪生管道3D模型")
        print("="*80)
        
        total_start_time = time.time()
        success_count = 0
        failed_models = []
        
        for i, (model_key, config) in enumerate(self.models_config.items(), 1):
            print(f"\n📊 进度: {i}/{len(self.models_config)}")
            
            if self.generate_single_model(model_key):
                success_count += 1
            else:
                failed_models.append(model_key)
        
        total_end_time = time.time()
        total_duration = total_end_time - total_start_time
        
        # 生成总结报告
        self.print_summary_report(success_count, failed_models, total_duration)
        
        return success_count == len(self.models_config)
    
    def print_summary_report(self, success_count, failed_models, total_duration):
        """打印总结报告"""
        print("\n" + "="*80)
        print("📋 生成总结报告")
        print("="*80)
        
        print(f"✅ 成功生成: {success_count}/{len(self.models_config)} 个模型")
        print(f"⏱️  总用时: {total_duration:.2f}秒")
        
        if failed_models:
            print(f"❌ 失败的模型: {', '.join(failed_models)}")
        
        print(f"\n📂 输出目录: {self.output_dir.absolute()}")
        
        # 列出生成的文件
        glb_files = list(self.output_dir.glob("*.glb"))
        if glb_files:
            print(f"\n📁 生成的GLB文件:")
            for glb_file in glb_files:
                file_size = os.path.getsize(glb_file)
                print(f"   • {glb_file.name} ({file_size/1024/1024:.2f} MB)")
        
        print("\n" + "="*80)
    
    def generate_web_integration_guide(self):
        """生成Web集成指南"""
        guide_content = """# 数字孪生管道3D模型 - Web集成指南

## 模型文件说明

### 1. pipeline_base.glb
- **功能**: 基础管道架构模型
- **对应数据**: 管道基础与设计属性模块、管道非结构化数据分析模块
- **使用场景**: 作为整个场景的骨架，展示管道的材质、管径、壁厚等静态属性
- **前端交互**: 点击模型弹出"设计属性面板"（展示PDF图纸、材质证书）

### 2. smart_sensor.glb  
- **功能**: 智能感知节点模型
- **对应数据**: 管道应力监测/工况特征模块
- **使用场景**: 管道上的特殊"高亮段"，用于挂载实时数据
- **前端交互**: 指示灯颜色随stress_level数据变化（正常绿→预警黄→报警红）

### 3. geo_terrain.glb
- **功能**: 地理环境与地形模型  
- **对应数据**: LiDAR/倾斜摄影地形特征模块、InSAR地表形变评估模块
- **使用场景**: 承载管道的"地面"，展示地形起伏
- **前端交互**: 地表形变数据异常时，地形网格发生微小位移或变色

### 4. fea_simulation.glb
- **功能**: 应力云图仿真模型
- **对应数据**: 有限元管道应力位移分析模块  
- **使用场景**: "替身模型"，仿真模式时显示
- **前端交互**: 根据FEA分析结果动态渲染颜色梯度（红=高应力，蓝=低应力）

### 5. cathodic_protection.glb
- **功能**: 阴极保护系统模型
- **对应数据**: 阴极保护模块
- **使用场景**: 展示地下保护设施和连接线
- **前端交互**: 电位不足时，"电流线"特效消失或变暗

## Three.js 集成示例

```javascript
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

class PipelineDigitalTwin {
    constructor(container) {
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.loader = new GLTFLoader();
        
        this.models = {};
        this.currentMode = 'normal'; // normal, simulation, protection
        
        this.init(container);
        this.loadModels();
    }
    
    async loadModels() {
        const modelFiles = [
            'pipeline_base.glb',
            'smart_sensor.glb', 
            'geo_terrain.glb',
            'fea_simulation.glb',
            'cathodic_protection.glb'
        ];
        
        for (const file of modelFiles) {
            try {
                const gltf = await this.loadModel(`./models/${file}`);
                const modelName = file.replace('.glb', '');
                this.models[modelName] = gltf.scene;
                this.scene.add(gltf.scene);
                
                // 初始状态设置
                if (modelName === 'fea_simulation' || modelName === 'cathodic_protection') {
                    gltf.scene.visible = false;
                }
            } catch (error) {
                console.error(`加载模型失败: ${file}`, error);
            }
        }
    }
    
    loadModel(url) {
        return new Promise((resolve, reject) => {
            this.loader.load(url, resolve, undefined, reject);
        });
    }
    
    switchMode(mode) {
        this.currentMode = mode;
        
        switch(mode) {
            case 'normal':
                this.showNormalMode();
                break;
            case 'simulation':
                this.showSimulationMode();
                break;
            case 'protection':
                this.showProtectionMode();
                break;
        }
    }
    
    showNormalMode() {
        this.models.pipeline_base.visible = true;
        this.models.smart_sensor.visible = true;
        this.models.geo_terrain.visible = true;
        this.models.fea_simulation.visible = false;
        this.models.cathodic_protection.visible = false;
    }
    
    showSimulationMode() {
        this.models.pipeline_base.visible = false;
        this.models.fea_simulation.visible = true;
        // 其他模型保持原状态
    }
    
    showProtectionMode() {
        this.models.cathodic_protection.visible = true;
        // 其他模型保持原状态
    }
    
    updateSensorStatus(stressLevel) {
        // 更新传感器指示灯颜色
        const sensorModel = this.models.smart_sensor;
        if (sensorModel) {
            const statusLights = sensorModel.getObjectByName('Status_LED');
            if (statusLights) {
                const color = this.getStatusColor(stressLevel);
                statusLights.material.emissive.setHex(color);
            }
        }
    }
    
    getStatusColor(stressLevel) {
        if (stressLevel < 0.3) return 0x00ff00; // 绿色
        if (stressLevel < 0.7) return 0xffff00; // 黄色
        return 0xff0000; // 红色
    }
}

// 使用示例
const digitalTwin = new PipelineDigitalTwin(document.getElementById('container'));

// 切换到仿真模式
document.getElementById('simulationBtn').addEventListener('click', () => {
    digitalTwin.switchMode('simulation');
});

// 更新传感器状态
setInterval(() => {
    const stressLevel = Math.random(); // 模拟数据
    digitalTwin.updateSensorStatus(stressLevel);
}, 1000);
```

## 模型优化建议

1. **文件大小优化**
   - 使用Draco压缩（已启用）
   - 纹理尺寸控制在合理范围
   - LOD（细节层次）管理

2. **性能优化**  
   - 按需加载模型
   - 实例化重复组件
   - 视锥剔除优化

3. **交互体验**
   - 平滑的模式切换动画
   - 响应式指示器更新
   - 工具提示信息展示

4. **数据绑定**
   - WebSocket实时数据连接
   - 状态管理系统
   - 异常报警机制
"""
        
        guide_path = self.output_dir / "web_integration_guide.md"
        with open(guide_path, 'w', encoding='utf-8') as f:
            f.write(guide_content)
        
        print(f"📚 Web集成指南已生成: {guide_path}")
    
    def list_available_models(self):
        """列出可用的模型"""
        print("\n📋 可用的3D模型:")
        for i, (key, config) in enumerate(self.models_config.items(), 1):
            print(f"{i}. {key}")
            print(f"   📄 {config['description']}")
            print(f"   📁 {config['filename']}")
        print()


def main():
    """主函数"""
    import argparse
    
    parser = argparse.ArgumentParser(description="数字孪生管道3D模型生成器")
    parser.add_argument('--model', type=str, help='生成指定模型 (pipeline_base, smart_sensor, geo_terrain, fea_simulation, cathodic_protection)')
    parser.add_argument('--list', action='store_true', help='列出所有可用模型')
    parser.add_argument('--output', type=str, default='output', help='输出目录 (默认: output)')
    parser.add_argument('--guide', action='store_true', help='生成Web集成指南')
    
    args = parser.parse_args()
    
    # 创建批量生成器
    batch_generator = ModelBatchGenerator(args.output)
    
    if args.list:
        batch_generator.list_available_models()
        return
    
    if args.guide:
        batch_generator.generate_web_integration_guide()
        return
    
    if args.model:
        # 生成单个模型
        success = batch_generator.generate_single_model(args.model)
        if success:
            batch_generator.generate_web_integration_guide()
    else:
        # 生成所有模型
        success = batch_generator.generate_all_models()
        if success:
            batch_generator.generate_web_integration_guide()
            print("\n🎉 所有模型生成完成！现在可以导入到数字孪生Web端使用。")


if __name__ == "__main__":
    main()
