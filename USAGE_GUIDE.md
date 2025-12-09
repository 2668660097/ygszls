# 数字孪生管道3D模型生成器 - 使用指南

## 🎯 项目概述

本项目为数字孪生web端生成5类专业的管道3D模型，每类对应不同的数据模块：

1. **基础管道架构模型** - 管道基础与设计属性模块、管道非结构化数据分析模块
2. **智能感知节点模型** - 管道应力监测/工况特征模块  
3. **地理环境与地形模型** - LiDAR/倾斜摄影地形特征模块、InSAR地表形变评估模块
4. **应力云图仿真模型** - 有限元管道应力位移分析模块
5. **阴极保护系统模型** - 阴极保护模块

## 📋 环境要求

### 必需软件
- **Blender 3.6+** (必须)
- **Python 3.8+** (通常Blender自带)

### Python依赖包
```bash
pip install numpy Pillow
```

> **重要说明**: 
> - `bpy` 和 `mathutils` 是Blender内置模块，只在Blender环境中可用
> - 无法通过pip独立安装，必须在Blender中运行我们的代码
> - `numpy` 和 `Pillow` 是可选的，仅用于辅助功能

## 🚀 快速开始

### 方法一：使用批处理脚本 (Windows推荐)
```bash
# 双击运行
run.bat
```

### 方法二：使用Python脚本
```bash
# 生成所有模型
python generate_models.py

# 生成单个模型
python generate_models.py --model pipeline_base

# 查看帮助
python generate_models.py --help
```

### 方法三：在Blender中运行
1. 打开Blender
2. 切换到Scripting工作区
3. 打开并运行任一模型生成脚本

## 📁 项目结构

```
ygszls/
├── models/                          # 模型生成器
│   ├── __init__.py                 
│   ├── base_utils.py               # 基础工具模块
│   ├── pipeline_base.py            # 基础管道架构模型
│   ├── smart_sensor.py             # 智能感知节点模型
│   ├── geo_terrain.py              # 地理环境与地形模型
│   ├── fea_simulation.py           # 应力云图仿真模型
│   └── cathodic_protection.py      # 阴极保护系统模型
├── output/                         # 输出目录 (自动创建)
│   ├── pipeline_base.glb
│   ├── smart_sensor.glb
│   ├── geo_terrain.glb
│   ├── fea_simulation.glb
│   ├── cathodic_protection.glb
│   └── web_integration_guide.md
├── generate_models.py              # 批量生成脚本
├── run.bat                         # Windows批处理脚本
├── test_imports.py                 # 导入测试脚本
├── requirements.txt                # 依赖包
├── README.md                       # 项目说明
└── USAGE_GUIDE.md                 # 本使用指南
```

## 🔧 详细使用说明

### 1. 环境准备

#### 安装Blender
```bash
# 从官网下载并安装Blender 3.6+
# https://www.blender.org/download/
```

#### 配置Python环境 (可选)
如果需要在Blender外部运行测试：
```bash
pip install -r requirements.txt
```

### 2. 生成模型

#### 批量生成所有模型
```bash
# 使用批处理脚本
run.bat

# 或使用Python
python generate_models.py
```

#### 生成单个模型
```bash
python generate_models.py --model pipeline_base      # 基础管道
python generate_models.py --model smart_sensor       # 智能感知节点
python generate_models.py --model geo_terrain        # 地理环境地形
python generate_models.py --model fea_simulation     # 应力云图仿真
python generate_models.py --model cathodic_protection # 阴极保护系统
```

#### 其他功能
```bash
python generate_models.py --list                     # 列出所有可用模型
python generate_models.py --guide                    # 生成Web集成指南
python generate_models.py --output custom_output     # 指定输出目录
```

### 3. 在Blender中直接运行

1. 打开Blender
2. 删除默认场景对象 (立方体、灯光、相机)
3. 切换到Scripting工作区
4. 新建文本文件
5. 复制任一模型生成器的代码
6. 点击运行脚本
7. 使用 `File > Export > glTF 2.0` 导出GLB

## 🎨 模型特性说明

### 1. 基础管道架构模型 (pipeline_base.glb)
- **组件**: 钢管、法兰、螺栓、支架、标识牌、流向箭头
- **材质**: 金属钢质感，防锈涂层效果
- **优化**: 低多边形建模，适合实时渲染
- **交互点**: 可点击区域用于显示设计属性面板

### 2. 智能感知节点模型 (smart_sensor.glb)
- **组件**: 传感器外壳、天线系统、压力表、状态指示灯、数字显示屏、连接线缆
- **材质**: 科技蓝外壳，发光LED效果
- **动态元素**: 状态灯可变色 (绿/黄/红)
- **数据绑定**: 支持实时数据更新显示

### 3. 地理环境与地形模型 (geo_terrain.glb)
- **组件**: 程序化地形、等高线、测量标记、LiDAR点云、InSAR形变区域
- **材质**: 真实土壤纹理，全息等高线效果
- **地形特征**: 基于噪声的自然起伏
- **变形支持**: InSAR数据驱动的地表变形

### 4. 应力云图仿真模型 (fea_simulation.glb)
- **组件**: 高分辨率管道网格、应力点标记、位移场、应变片、分析图例
- **材质**: 蓝-红渐变热力图，发光应力点
- **可视化元素**: 载荷箭头、边界条件标记、线框覆盖
- **数据映射**: 支持FEA分析结果的颜色映射

### 5. 阴极保护系统模型 (cathodic_protection.glb)
- **组件**: 牺牲阳极、阳极床、连接电缆、测试桩、整流器、电流流线
- **材质**: 不同金属材质 (镁、锌、钢)，发光电流效果
- **电气元素**: 可视化电流流动和电场线
- **监测设备**: 便携测试仪、参比电极

## 🌐 Web端集成

生成的GLB文件可直接用于Three.js等WebGL框架：

```javascript
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
loader.load('models/pipeline_base.glb', (gltf) => {
    scene.add(gltf.scene);
});
```

详细集成指南请查看生成的 `web_integration_guide.md` 文件。

## 🔍 故障排除

### 常见问题

#### 1. "No module named 'bpy'" 错误
- **原因**: 在Blender外部运行了需要bpy的脚本
- **解决**: 在Blender内部运行，或使用 `test_imports.py` 验证代码结构

#### 2. 导出GLB失败
- **原因**: Blender版本过低或缺少GLB导出插件
- **解决**: 升级到Blender 3.6+，确保启用glTF 2.0导出插件

#### 3. 模型文件过大
- **原因**: 网格分辨率过高
- **解决**: 调整生成器中的resolution参数，启用Draco压缩

#### 4. 材质显示异常  
- **原因**: Web端不支持某些Blender材质节点
- **解决**: 使用标准PBR材质，避免复杂节点组合

### 性能优化建议

1. **多边形数量控制**
   - 基础模型: < 10K faces
   - 详细模型: < 50K faces
   - 地形模型: 使用LOD

2. **纹理优化**
   - 尺寸: 512×512 或 1024×1024
   - 格式: 使用压缩格式 (BC7, ASTC)
   - 数量: 合并相似材质

3. **文件压缩**
   - 启用Draco几何压缩
   - 使用KTX2纹理压缩
   - 移除未使用的数据

## 📞 技术支持

### 开发环境
- **Blender**: 3.6.0+
- **Python**: 3.8+  
- **测试平台**: Windows 10/11

### 扩展开发
如需添加新的模型类型：

1. 继承 `ModelGenerator` 基类
2. 实现 `generate_model()` 方法
3. 添加到 `generate_models.py` 配置中
4. 更新批处理脚本

### 自定义参数
每个生成器都支持参数自定义：

```python
# 示例：修改管道尺寸
generator = PipelineBaseGenerator()
generator.create_pipeline_segment(
    length=15,      # 管道长度
    diameter=0.8,   # 管道直径
    wall_thickness=0.08  # 壁厚
)
```

---

## 🎉 开始使用

现在你可以开始生成数字孪生管道3D模型了！

1. **首次使用**: 运行 `run.bat` 选择 "1. 生成所有模型"
2. **查看结果**: 检查 `output/` 目录中的GLB文件
3. **Web集成**: 参考 `web_integration_guide.md` 进行前端集成

祝你使用愉快！🚀
