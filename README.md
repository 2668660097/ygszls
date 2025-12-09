# 数字孪生管道3D模型生成器

本项目用于生成数字孪生web端所需的5类管道相关3D模型，并导出为GLB格式。

## 模型类型

1. **基础管道架构模型** (Standard Pipeline Segment) - 管道基础与设计属性
2. **智能感知节点模型** (Smart Sensor Node) - 管道应力监测/工况特征
3. **地理环境与地形模型** (Geo-Terrain Slice) - LiDAR/倾斜摄影地形特征、InSAR地表形变评估
4. **应力云图仿真模型** (FEA Simulation Mesh) - 有限元管道应力位移分析
5. **阴极保护系统模型** (Cathodic Protection System) - 阴极保护模块

## 使用方法

```bash
# 安装依赖
pip install -r requirements.txt

# 生成所有模型
python generate_models.py

# 生成单个模型
python models/pipeline_base.py
```

## 输出文件

所有生成的GLB文件将保存在 `output/` 目录中。

## 注意事项

- 需要安装Blender 3.6+
- 确保有足够的内存和存储空间
- 模型文件针对Web端优化，多边形数量控制在合理范围内
