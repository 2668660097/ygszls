"""
测试脚本 - 验证所有模块是否可以正确导入
在没有Blender环境时用于验证代码结构
"""

import sys
import os

# 添加models目录到Python路径
models_dir = os.path.join(os.path.dirname(__file__), 'models')
sys.path.append(models_dir)

def test_import(module_name, class_name):
    """测试模块导入"""
    try:
        module = __import__(module_name)
        if hasattr(module, class_name):
            print(f"✅ {module_name}.{class_name} - 导入成功")
            return True
        else:
            print(f"❌ {module_name}.{class_name} - 类不存在")
            return False
    except ImportError as e:
        print(f"❌ {module_name} - 导入失败: {e}")
        return False
    except Exception as e:
        print(f"⚠️  {module_name} - 其他错误: {e}")
        return False

def main():
    print("=" * 50)
    print("🧪 模块导入测试")
    print("=" * 50)
    
    # 测试配置
    test_modules = [
        ("base_utils", "ModelGenerator"),
        ("pipeline_base", "PipelineBaseGenerator"),
        ("smart_sensor", "SmartSensorGenerator"), 
        ("geo_terrain", "GeoTerrainGenerator"),
        ("fea_simulation", "FEASimulationGenerator"),
        ("cathodic_protection", "CathodicProtectionGenerator")
    ]
    
    success_count = 0
    total_count = len(test_modules)
    
    for module_name, class_name in test_modules:
        if test_import(module_name, class_name):
            success_count += 1
    
    print("\n" + "=" * 50)
    print(f"📊 测试结果: {success_count}/{total_count} 通过")
    
    if success_count == total_count:
        print("🎉 所有模块导入成功！可以开始生成模型。")
    else:
        print("⚠️  部分模块导入失败，请检查代码。")
    
    print("=" * 50)
    
    # 显示项目结构
    print("\n📁 项目文件结构:")
    for root, dirs, files in os.walk("."):
        # 跳过隐藏目录和__pycache__
        dirs[:] = [d for d in dirs if not d.startswith('.') and d != '__pycache__']
        
        level = root.replace(".", "").count(os.sep)
        indent = " " * 2 * level
        print(f"{indent}{os.path.basename(root)}/")
        
        sub_indent = " " * 2 * (level + 1)
        for file in files:
            if not file.startswith('.') and not file.endswith('.pyc'):
                print(f"{sub_indent}{file}")

if __name__ == "__main__":
    main()
