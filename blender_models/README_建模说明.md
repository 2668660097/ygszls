# 工业设备5模块Blender建模说明

## 模块分块说明

根据您提供的图片，已将模型分为5个独立模块：

| 模块 | 文件名 | 说明 | 位置（原图） |
|------|--------|------|-------------|
| **1** | `module_1_reactor.py` | 小型反应釜单元 | 前方中央（带冷却翅片的小罐） |
| **2** | `module_2_compressor.py` | 压缩机组 | 左侧（发动机+卧式储罐） |
| **3** | `module_3_main_reactor.py` | 主反应器系统 | 右后方（大型双罐+管道塔） |
| **4** | `module_4_storage_tanks.py` | 双球罐储存区 | 左后方（两个球形储罐） |
| **5** | `module_5_heat_exchanger.py` | 换热器单元 | 中间（翅片式换热器） |

---

## 使用方法

### 方法1：在Blender中逐个生成

```bash
# 1. 打开Blender
# 2. 切换到Scripting工作区
# 3. 打开对应的.py文件
# 4. 点击"运行脚本"按钮
```

### 方法2：命令行批量生成

```bash
# Windows
blender --background --python generate_all_modules.py

# 或指定Blender路径
"C:\Program Files\Blender Foundation\Blender 3.6\blender.exe" --background --python generate_all_modules.py
```

### 方法3：在Blender GUI中批量生成

1. 打开Blender
2. 切换到 **Scripting** 工作区
3. 打开 `generate_all_modules.py`
4. 点击 **运行脚本**

---

## 输出文件

生成的GLB文件将保存到：
```
d:\AI\ygszls\web\models\
├── module_1_reactor.glb        # 小型反应釜
├── module_2_compressor.glb     # 压缩机组
├── module_3_main_reactor.glb   # 主反应器
├── module_4_storage_tanks.glb  # 双球罐储存
└── module_5_heat_exchanger.glb # 换热器
```

---

## 场景布局配置

生成模型后，布局位置在 `web/config/industrial-scene-config.json` 中定义：

```json
{
  "modules": [
    {
      "id": "module_1",
      "position": { "x": 0, "y": -4, "z": 0 },    // 前方
      "rotation": { "y": 0 }
    },
    {
      "id": "module_2", 
      "position": { "x": -6, "y": 2, "z": 0 },    // 左侧
      "rotation": { "y": 45 }
    },
    {
      "id": "module_3",
      "position": { "x": 6, "y": 2, "z": 0 },     // 右后方
      "rotation": { "y": -30 }
    },
    {
      "id": "module_4",
      "position": { "x": -4, "y": 6, "z": 0 },    // 左后方
      "rotation": { "y": 60 }
    },
    {
      "id": "module_5",
      "position": { "x": 2, "y": 4, "z": 0 },     // 中间
      "rotation": { "y": 15 }
    }
  ]
}
```

**调整布局**：修改 `position` 和 `rotation` 值即可改变模型位置。

---

## 查看数字孪生效果

```bash
cd d:\AI\ygszls\web
python -m http.server 9000
```

浏览器访问：**http://localhost:9000/index-industrial.html**

---

## 自定义修改

### 修改模型细节

编辑对应的 `module_X_xxx.py` 文件，修改：
- 几何参数（尺寸、位置）
- 材质颜色
- 部件数量

### 修改交互数据

编辑 `web/config/industrial-scene-config.json` 中的 `data` 字段：
```json
"data": {
  "设备编号": "RCT-001",
  "类型": "反应釜",
  "当前温度": "156°C",
  "当前压力": "1.8 MPa"
}
```

---

## 注意事项

1. **Blender版本**：需要 Blender 3.0+ （推荐3.6 LTS）
2. **导出格式**：使用GLB（二进制glTF），体积小加载快
3. **坐标系**：Blender使用Z轴向上，Three.js使用Y轴向上，导出时自动转换
4. **原点位置**：所有模型原点设在底部中心，便于摆放
