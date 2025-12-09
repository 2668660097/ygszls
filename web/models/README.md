# GLB模型文件目录

请将生成的GLB模型文件放置在此目录中：

## 必需的模型文件

1. `pipeline_base.glb` - 管道基础段模型
2. `smart_sensor.glb` - 智能传感器节点模型  
3. `geo_terrain.glb` - 地理地形模型
4. `fea_simulation.glb` - 有限元应力分析模型
5. `cathodic_protection.glb` - 阴极保护系统模型

## 如何获取模型文件

1. 运行Blender生成脚本：
   ```bash
   # 在Blender中运行各个Python脚本
   # 然后导出为GLB格式
   ```

2. 复制到此目录：
   ```bash
   # 将 ../output/ 目录下的GLB文件复制到此处
   cp ../output/*.glb ./
   ```

## 备用方案

如果GLB文件不存在，系统将自动使用程序化生成的fallback模型，确保系统正常运行。

## 文件要求

- 格式：GLB或GLTF 2.0
- 大小：建议每个文件 < 10MB
- 压缩：建议启用Draco压缩
- 多边形数：建议 < 50K 每个模型
