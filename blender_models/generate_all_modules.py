"""
批量生成所有5个模块的GLB文件
在Blender中运行此脚本
"""

import bpy
import os
import sys

# 添加当前目录到路径
current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.append(current_dir)

# 导入各模块
from module_1_reactor import create_module_1
from module_2_compressor import create_module_2
from module_3_main_reactor import create_module_3
from module_4_storage_tanks import create_module_4
from module_5_heat_exchanger import create_module_5

def export_glb(filepath):
    """导出为GLB格式"""
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        use_selection=True,
        export_format='GLB',
        export_apply=True
    )
    print(f"已导出: {filepath}")

def generate_all():
    """生成所有模块"""
    # 输出目录
    output_dir = os.path.join(os.path.dirname(current_dir), "web", "models")
    os.makedirs(output_dir, exist_ok=True)
    
    modules = [
        ("module_1_reactor.glb", create_module_1, "小型反应釜单元"),
        ("module_2_compressor.glb", create_module_2, "压缩机组"),
        ("module_3_main_reactor.glb", create_module_3, "主反应器系统"),
        ("module_4_storage_tanks.glb", create_module_4, "双球罐储存区"),
        ("module_5_heat_exchanger.glb", create_module_5, "换热器单元"),
    ]
    
    print("=" * 60)
    print("开始批量生成工业设备模块")
    print("=" * 60)
    
    for filename, create_func, name in modules:
        print(f"\n[生成中] {name}...")
        try:
            create_func()
            filepath = os.path.join(output_dir, filename)
            export_glb(filepath)
            print(f"[完成] {name}")
        except Exception as e:
            print(f"[错误] {name}: {str(e)}")
    
    print("\n" + "=" * 60)
    print("所有模块生成完成!")
    print(f"输出目录: {output_dir}")
    print("=" * 60)

if __name__ == "__main__":
    generate_all()
