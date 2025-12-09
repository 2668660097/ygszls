# 🚀 如何正确运行3D模型生成器

## ❌ 刚才的错误说明

你遇到的 `mathutils` 安装错误是正常的，因为：

1. **`mathutils` 是Blender内置模块**，无法通过pip安装
2. **我们的代码必须在Blender环境中运行**
3. **`test_imports.py` 显示失败也是正常的**，因为不在Blender中

## ✅ 正确的使用方法

### 方法一：在Blender中直接运行 (推荐)

1. **下载并安装Blender 3.6+**
   ```
   https://www.blender.org/download/
   ```

2. **打开Blender，删除默认对象**
   - 选择默认立方体，按 `Delete` 键
   - 删除灯光和相机（可选）

3. **切换到Scripting工作区**
   - 点击顶部的 "Scripting" 标签页

4. **运行代码**
   - 点击 "New" 创建新脚本
   - 复制任一模型生成器的完整代码（如 `models/pipeline_base.py`）
   - 点击 "Run Script" 或按 `Alt+P`

5. **导出模型**
   - `File > Export > glTF 2.0 (.glb/.gltf)`
   - 选择GLB格式
   - 保存到 `output/` 目录

### 方法二：使用Blender命令行 (高级)

```bash
# Windows
"C:\Program Files\Blender Foundation\Blender 3.6\blender.exe" --background --python models/pipeline_base.py

# macOS  
/Applications/Blender.app/Contents/MacOS/Blender --background --python models/pipeline_base.py

# Linux
blender --background --python models/pipeline_base.py
```

## 🔧 环境检查

### 确认Blender安装
```bash
# 检查Blender版本
blender --version
```

### 确认Python环境（可选）
当前环境中的依赖已经足够：
```bash
pip list | findstr "numpy\|Pillow"
```

## 📝 分步生成指南

### 1. 生成基础管道模型

1. 打开Blender
2. Scripting工作区 > New
3. 复制 `models/pipeline_base.py` 的全部内容
4. 运行脚本，会生成包含管道、法兰、螺栓的模型
5. 导出为 `pipeline_base.glb`

### 2. 生成智能传感器模型

1. 清空场景 (`Ctrl+A` > Delete)  
2. 复制 `models/smart_sensor.py` 内容
3. 运行脚本，会生成传感器、天线、LED灯
4. 导出为 `smart_sensor.glb`

### 3. 依此类推生成其他模型...

- `geo_terrain.py` → 地形模型
- `fea_simulation.py` → 应力仿真模型  
- `cathodic_protection.py` → 阴极保护模型

## 🎯 预期结果

每个模型生成后，你会在Blender中看到：

- **pipeline_base**: 完整的工业管道，带法兰和支架
- **smart_sensor**: 科技感传感器，带闪烁LED
- **geo_terrain**: 地形网格，带等高线和测量点
- **fea_simulation**: 彩色应力云图，带分析图例
- **cathodic_protection**: 地下保护系统，带电流可视化

## 🚨 常见问题

**Q: 为什么不能直接运行 `run.bat`？**
A: 因为 `run.bat` 调用Python脚本，而脚本需要bpy模块（Blender专有）

**Q: 有没有更简单的方法？**  
A: 可以修改代码移除Blender依赖，但会失去3D建模能力，只能生成基础几何体

**Q: 可以用其他3D软件吗？**
A: 代码专为Blender设计，使用其他软件需要重写大部分代码

## 💡 下一步

1. **安装Blender** (如果还没有)
2. **从最简单的开始**: 先试试 `pipeline_base.py`
3. **熟悉流程后**: 尝试其他更复杂的模型
4. **Web集成**: 使用生成的GLB文件到Three.js项目

现在你知道正确的方法了！ 🎉
