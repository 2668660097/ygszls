"""
应力云图仿真模型生成器
对应数据：有限元管道应力位移分析模块

功能：这是一个特殊的"替身模型"。平时隐藏，当用户开启"仿真模式"时显示。它不是真实的金属色，而是五颜六色的热力图
交互：后端传回FEA分析结果（应力分布数组），前端根据数值动态渲染这个模型表面的颜色梯度（红=高应力，蓝=低应力）
"""

import bpy
import bmesh
from mathutils import Vector
import math
import random
import os
import sys

# 内联ModelGenerator基类定义，避免导入问题
class ModelGenerator:
    """3D模型生成器基类"""
    
    def __init__(self, name="Model"):
        self.name = name
        self.mesh_objects = []
        
    def clear_scene(self):
        """清空当前场景"""
        bpy.ops.object.select_all(action='SELECT')
        bpy.ops.object.delete(use_global=False)
        
    def create_material(self, name, color=(0.8, 0.8, 0.8, 1.0), metallic=0.5, roughness=0.5):
        """创建PBR材质"""
        mat = bpy.data.materials.new(name=name)
        mat.use_nodes = True
        nodes = mat.node_tree.nodes
        nodes.clear()
        
        principled = nodes.new(type='ShaderNodeBsdfPrincipled')
        principled.location = (0, 0)
        principled.inputs['Base Color'].default_value = color
        principled.inputs['Metallic'].default_value = metallic
        principled.inputs['Roughness'].default_value = roughness
        
        output = nodes.new(type='ShaderNodeOutputMaterial')
        output.location = (300, 0)
        mat.node_tree.links.new(principled.outputs['BSDF'], output.inputs['Surface'])
        
        return mat
    
    def create_cylinder(self, radius=1, depth=2, location=(0, 0, 0), segments=32):
        """创建圆柱体"""
        bpy.ops.mesh.primitive_cylinder_add(
            radius=radius, depth=depth, location=location, vertices=segments)
        return bpy.context.active_object
    
    def create_cube(self, size=2, location=(0, 0, 0)):
        """创建立方体"""
        bpy.ops.mesh.primitive_cube_add(size=size, location=location)
        return bpy.context.active_object
    
    def create_sphere(self, radius=1, location=(0, 0, 0), subdivisions=2):
        """创建球体"""
        bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=location)
        obj = bpy.context.active_object
        modifier = obj.modifiers.new(name="Subdivision", type='SUBSURF')
        modifier.levels = subdivisions
        return obj
    
    def set_smooth_shading(self, obj):
        """设置平滑着色"""
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.shade_smooth()
    
    def add_bevel_modifier(self, obj, width=0.02, segments=2):
        """添加倒角修饰符"""
        modifier = obj.modifiers.new(name="Bevel", type='BEVEL')
        modifier.width = width
        modifier.segments = segments
        return modifier
    
    def export_glb(self, filepath, selected_only=False):
        """导出GLB文件"""
        try:
            bpy.ops.export_scene.gltf(
                filepath=filepath, export_format='GLB', use_selection=selected_only)
            return True
        except Exception as e:
            print(f"导出GLB失败: {str(e)}")
            return False

def create_gradient_material(name, color1=(0, 0, 1, 1), color2=(1, 0, 0, 1)):
    """创建渐变材质（用于应力云图）"""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    nodes.clear()
    
    # 纹理坐标
    tex_coord = nodes.new(type='ShaderNodeTexCoord')
    tex_coord.location = (-600, 0)
    
    # 分离XYZ
    separate_xyz = nodes.new(type='ShaderNodeSeparateXYZ')
    separate_xyz.location = (-400, 0)
    
    # 颜色渐变
    color_ramp = nodes.new(type='ShaderNodeValToRGB')
    color_ramp.location = (-200, 0)
    color_ramp.color_ramp.elements[0].color = color1
    color_ramp.color_ramp.elements[1].color = color2
    
    # Principled BSDF
    principled = nodes.new(type='ShaderNodeBsdfPrincipled')
    principled.location = (0, 0)
    principled.inputs['Metallic'].default_value = 0.0
    principled.inputs['Roughness'].default_value = 0.3
    
    # 输出
    output = nodes.new(type='ShaderNodeOutputMaterial')
    output.location = (200, 0)
    
    # 连接
    mat.node_tree.links.new(tex_coord.outputs['Object'], separate_xyz.inputs['Vector'])
    mat.node_tree.links.new(separate_xyz.outputs['Z'], color_ramp.inputs['Fac'])
    mat.node_tree.links.new(color_ramp.outputs['Color'], principled.inputs['Base Color'])
    mat.node_tree.links.new(principled.outputs['BSDF'], output.inputs['Surface'])
    
    return mat

def create_wireframe_material(color=(0.2, 0.2, 0.2, 1.0), line_width=0.01):
    """创建线框材质"""
    mat = bpy.data.materials.new(name="Wireframe")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    nodes.clear()
    
    wireframe = nodes.new(type='ShaderNodeWireframe')
    wireframe.inputs['Size'].default_value = line_width
    
    emission = nodes.new(type='ShaderNodeEmission')
    emission.inputs['Color'].default_value = color
    emission.inputs['Strength'].default_value = 1.0
    
    output = nodes.new(type='ShaderNodeOutputMaterial')
    
    mat.node_tree.links.new(wireframe.outputs['Fac'], emission.inputs['Strength'])
    mat.node_tree.links.new(emission.outputs['Emission'], output.inputs['Surface'])
    
    return mat


class FEASimulationGenerator(ModelGenerator):
    """应力云图仿真模型生成器"""
    
    def __init__(self):
        super().__init__("FEASimulation")
    
    def create_fea_pipeline_mesh(self, length=8, diameter=0.6, mesh_resolution=16):
        """创建有限元网格管道（简化版本）"""
        print("创建FEA管道网格...")
        
        # 创建基础圆柱体（进一步简化）
        fea_pipe = self.create_cylinder(
            radius=diameter/2, 
            depth=length, 
            location=(0, 0, 0),
            segments=mesh_resolution  # 降低到16
        )
        fea_pipe.name = "FEA_Pipeline_Mesh"
        fea_pipe.rotation_euler = (0, 1.5708, 0)  # 沿X轴
        
        print(f"✓ FEA管道创建成功: {fea_pipe.name}")
        return fea_pipe
    
    def create_mesh_wireframe_overlay(self, base_mesh):
        """创建网格线框覆盖层"""
        # 复制基础网格
        wireframe_mesh = base_mesh.copy()
        wireframe_mesh.data = base_mesh.data.copy()
        wireframe_mesh.name = "FEA_Wireframe"
        bpy.context.collection.objects.link(wireframe_mesh)
        
        # 添加线框修饰符
        wireframe_mod = wireframe_mesh.modifiers.new(name="Wireframe", type='WIREFRAME')
        wireframe_mod.thickness = 0.005
        wireframe_mod.use_boundary = True
        wireframe_mod.use_replace = False
        
        # 稍微放大以避免Z-fighting
        wireframe_mesh.scale = (1.002, 1.002, 1.002)
        
        return wireframe_mesh
    
    def create_stress_visualization_points(self, count=8, spread=8):
        """创建应力可视化点（简化版本）"""
        print("生成应力可视化点...")
        stress_points = []
        
        # 简化的应力点位置定义
        stress_locations = [
            (-3, 0, 0.3),   # 左端高应力
            (-1, 0, -0.3),  # 左中低应力
            (1, 0, 0.3),    # 右中高应力
            (3, 0, -0.3),   # 右端中应力
            (-2, 0.2, 0),   # 弯曲应力
            (2, -0.2, 0),   # 扭转应力
            (0, 0, 0.3),    # 顶部压力
            (0, 0, -0.3),   # 底部压力
        ]
        
        stress_levels = ["high", "low", "critical", "medium", "high", "medium", "critical", "low"]
        colors = [
            (1, 0, 0, 1),    # 红色-高应力
            (0, 0, 1, 1),    # 蓝色-低应力
            (1, 0.5, 0, 1),  # 橙色-临界应力
            (1, 1, 0, 1),    # 黄色-中等应力
        ]
        
        for i, location in enumerate(stress_locations[:count]):
            # 创建应力标记点
            stress_marker = self.create_sphere(
                radius=0.05,
                location=location,
                subdivisions=1  # 降低细分
            )
            stress_marker.name = f"Stress_Point_{i+1}"
            stress_points.append(stress_marker)
        
        return stress_points
    
    def create_displacement_field(self, pipe_mesh):
        """创建位移场可视化（简化版本）"""
        displacement_objects = []
        
        # 简化的位移点位置（手动定义，避免复杂计算）
        displacement_locations = [
            (-3.5, 0, 0.1),   # 左端位移
            (-1.5, 0, -0.08), # 左中位移
            (1.5, 0, 0.12),   # 右中位移
            (3.5, 0, -0.06),  # 右端位移
        ]
        
        for i, location in enumerate(displacement_locations):
            # 创建简单的位移指示器
            disp_marker = self.create_cylinder(
                radius=0.02,
                depth=0.15,
                location=location,
                segments=8  # 降低分辨率
            )
            disp_marker.name = f"Displacement_{i+1}"
            disp_marker.rotation_euler = (1.5708, 0, 0)  # 垂直方向
            displacement_objects.append(disp_marker)
        
        return displacement_objects
    
    def create_strain_gauge_overlay(self, pipe_mesh, gauge_count=4):
        """创建应变片覆盖层（简化版本）"""
        strain_gauges = []
        
        # 简化的应变片位置
        gauge_positions = [
            (-3, 0, 0.32),   # 左端顶部
            (-1, 0.32, 0),   # 左中侧面
            (1, 0, -0.32),   # 右中底部
            (3, -0.32, 0),   # 右端侧面
        ]
        
        for i, location in enumerate(gauge_positions):
            # 创建简化的应变片
            gauge = self.create_cube(size=0.15)
            gauge.location = location
            gauge.scale = (0.4, 0.15, 0.03)
            gauge.name = f"Strain_Gauge_{i+1}"
            strain_gauges.append(gauge)
        
        return strain_gauges
    
    def create_fea_analysis_legend(self, location=(6, 0, 2)):
        """创建有限元分析图例"""
        legend_objects = []
        
        # 色标条
        color_bar = self.create_cube(size=2)
        color_bar.location = location
        color_bar.scale = (0.1, 0.3, 1.5)
        color_bar.name = "FEA_ColorBar"
        legend_objects.append(color_bar)
        
        # 刻度标记
        stress_values = [0, 50, 100, 150, 200, 250, 300]  # MPa
        for i, value in enumerate(stress_values):
            z_offset = -1.2 + (2.4 * i / (len(stress_values) - 1))
            
            # 刻度线
            tick_mark = self.create_cube(size=0.05)
            tick_mark.location = (location[0] + 0.1, location[1], location[2] + z_offset)
            tick_mark.scale = (0.4, 0.1, 0.1)
            tick_mark.name = f"ColorBar_Tick_{i}"
            legend_objects.append(tick_mark)
            
            # 数值标签（用简单几何体表示）
            label_cube = self.create_cube(size=0.08)
            label_cube.location = (location[0] + 0.3, location[1], location[2] + z_offset)
            label_cube.scale = (0.6, 0.2, 0.15)
            label_cube.name = f"ColorBar_Label_{value}MPa"
            legend_objects.append(label_cube)
        
        return legend_objects
    
    def create_load_application_points(self, pipe_mesh):
        """创建载荷施加点"""
        load_points = []
        
        # 定义载荷类型和位置
        loads = [
            {"type": "pressure", "location": (0, 0, 0), "direction": (0, 0, 1)},
            {"type": "bending", "location": (-3, 0, 0), "direction": (0, 1, 0)},
            {"type": "tension", "location": (-5, 0, 0), "direction": (1, 0, 0)},
            {"type": "torsion", "location": (3, 0, 0), "direction": (0, 0, 1)},
        ]
        
        for i, load in enumerate(loads):
            # 载荷点
            load_point = self.create_sphere(
                radius=0.06,
                location=load["location"]
            )
            load_point.name = f"Load_Point_{load['type']}"
            
            # 载荷方向指示器
            direction_vector = Vector(load["direction"])
            arrow_location = Vector(load["location"]) + direction_vector * 0.3
            
            bpy.ops.mesh.primitive_cone_add(
                radius1=0.05,
                radius2=0,
                depth=0.15,
                location=arrow_location
            )
            load_arrow = bpy.context.active_object
            load_arrow.name = f"Load_Arrow_{load['type']}"
            
            # 定向载荷箭头
            load_arrow.rotation_euler = direction_vector.to_track_quat('Z', 'Y').to_euler()
            
            load_points.extend([load_point, load_arrow])
        
        return load_points
    
    def create_boundary_conditions(self, pipe_mesh):
        """创建边界条件标记"""
        boundary_objects = []
        pipe_length = pipe_mesh.dimensions.x
        
        # 固定端
        fixed_end_marker = self.create_cube(size=0.8)
        fixed_end_marker.location = (-pipe_length/2 - 0.2, 0, 0)
        fixed_end_marker.scale = (0.2, 1.2, 1.2)
        fixed_end_marker.name = "Fixed_Boundary"
        boundary_objects.append(fixed_end_marker)
        
        # 自由端
        free_end_marker = self.create_cube(size=0.6)
        free_end_marker.location = (pipe_length/2 + 0.2, 0, 0)
        free_end_marker.scale = (0.1, 1.0, 1.0)
        free_end_marker.name = "Free_Boundary"
        boundary_objects.append(free_end_marker)
        
        # 支承点
        support_points = [-2, 0, 2]
        for i, x_pos in enumerate(support_points):
            support = self.create_cylinder(
                radius=0.15,
                depth=0.3,
                location=(x_pos, 0, -0.5)
            )
            support.name = f"Support_Point_{i+1}"
            boundary_objects.append(support)
        
        return boundary_objects
    
    def create_materials(self):
        """创建仿真分析材质"""
        materials = {}
        
        # 主要的应力云图材质
        stress_gradient = create_gradient_material(
            name="Stress_Gradient",
            color1=(0.0, 0.0, 1.0, 1.0),  # 蓝色（低应力）
            color2=(1.0, 0.0, 0.0, 1.0)   # 红色（高应力）
        )
        materials['stress_gradient'] = stress_gradient
        
        # 网格线框材质
        wireframe_mat = create_wireframe_material(
            color=(0.2, 0.2, 0.2, 1.0),
            line_width=0.01
        )
        materials['wireframe'] = wireframe_mat
        
        # 应力点材质（高应力-红色发光）
        high_stress_mat = self.create_material(
            name="High_Stress_Point",
            color=(1.0, 0.0, 0.0, 1.0),
            metallic=0.0,
            roughness=0.1
        )
        high_stress_mat.node_tree.nodes['Principled BSDF'].inputs['Emission'].default_value = (1, 0, 0, 1)
        high_stress_mat.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 3.0
        materials['high_stress'] = high_stress_mat
        
        # 中等应力材质（黄色发光）
        medium_stress_mat = self.create_material(
            name="Medium_Stress_Point",
            color=(1.0, 1.0, 0.0, 1.0),
            metallic=0.0,
            roughness=0.1
        )
        medium_stress_mat.node_tree.nodes['Principled BSDF'].inputs['Emission'].default_value = (1, 1, 0, 1)
        medium_stress_mat.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 2.0
        materials['medium_stress'] = medium_stress_mat
        
        # 低应力材质（绿色发光）
        low_stress_mat = self.create_material(
            name="Low_Stress_Point",
            color=(0.0, 1.0, 0.0, 1.0),
            metallic=0.0,
            roughness=0.1
        )
        low_stress_mat.node_tree.nodes['Principled BSDF'].inputs['Emission'].default_value = (0, 1, 0, 1)
        low_stress_mat.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.5
        materials['low_stress'] = low_stress_mat
        
        # 位移场材质
        displacement_mat = self.create_material(
            name="Displacement_Field",
            color=(0.0, 0.8, 1.0, 1.0),
            metallic=0.2,
            roughness=0.3
        )
        materials['displacement'] = displacement_mat
        
        # 应变片材质
        strain_gauge_mat = self.create_material(
            name="Strain_Gauge",
            color=(0.9, 0.9, 0.9, 1.0),
            metallic=0.8,
            roughness=0.1
        )
        materials['strain_gauge'] = strain_gauge_mat
        
        # 图例材质
        legend_mat = self.create_material(
            name="Legend_Material",
            color=(0.8, 0.8, 0.8, 1.0),
            metallic=0.1,
            roughness=0.7
        )
        materials['legend'] = legend_mat
        
        # 载荷点材质
        load_mat = self.create_material(
            name="Load_Point",
            color=(1.0, 0.5, 0.0, 1.0),
            metallic=0.3,
            roughness=0.4
        )
        materials['load'] = load_mat
        
        # 边界条件材质
        boundary_mat = self.create_material(
            name="Boundary_Condition",
            color=(0.5, 0.5, 0.5, 1.0),
            metallic=0.7,
            roughness=0.2
        )
        materials['boundary'] = boundary_mat
        
        return materials
    
    def apply_materials(self, components, materials):
        """应用材质到各组件"""
        (fea_mesh, wireframe_mesh, stress_points, displacement_field, 
         strain_gauges, legend_objects, load_points, boundary_objects) = components
        
        # FEA管道网格 - 应力云图材质
        fea_mesh.data.materials.append(materials['stress_gradient'])
        
        # 线框覆盖
        wireframe_mesh.data.materials.append(materials['wireframe'])
        
        # 应力点 - 根据名称分配不同颜色
        for point in stress_points:
            if "Stress_Point" in point.name:
                # 模拟不同的应力等级
                stress_level = hash(point.name) % 3
                if stress_level == 0:
                    point.data.materials.append(materials['low_stress'])
                elif stress_level == 1:
                    point.data.materials.append(materials['medium_stress'])
                else:
                    point.data.materials.append(materials['high_stress'])
            else:  # Vector arrows
                point.data.materials.append(materials['high_stress'])
        
        # 位移场
        for disp in displacement_field:
            disp.data.materials.append(materials['displacement'])
        
        # 应变片
        for gauge in strain_gauges:
            gauge.data.materials.append(materials['strain_gauge'])
        
        # 图例
        for legend in legend_objects:
            if "ColorBar" in legend.name and "Label" not in legend.name and "Tick" not in legend.name:
                legend.data.materials.append(materials['stress_gradient'])
            else:
                legend.data.materials.append(materials['legend'])
        
        # 载荷点
        for load in load_points:
            load.data.materials.append(materials['load'])
        
        # 边界条件
        for boundary in boundary_objects:
            boundary.data.materials.append(materials['boundary'])
    
    def add_analysis_annotations(self):
        """添加分析注释"""
        annotations = []
        
        # 最大应力标注
        max_stress_text = self.create_cube(size=0.3)
        max_stress_text.location = (2, 2, 1)
        max_stress_text.name = "Max_Stress_Annotation"
        annotations.append(max_stress_text)
        
        return annotations

# 超级简化的FEA模型生成函数
def main():
    """主函数 - 生成超级简化FEA模型"""
    print("🚀 开始生成超级简化FEA应力仿真模型...")
    
    # 清空场景
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    print("✓ 场景已清空")
    
    objects_created = []
    
    try:
        # 1. 创建主管道
        print("1/4 创建主管道...")
        bpy.ops.mesh.primitive_cylinder_add(
            radius=0.3, 
            depth=6, 
            location=(0, 0, 0),
            vertices=12
        )
        main_pipe = bpy.context.active_object
        main_pipe.name = "FEA_Pipeline"
        main_pipe.rotation_euler = (0, 1.5708, 0)
        objects_created.append(main_pipe)
        
        # 2. 创建应力点 
        print("2/4 创建应力点...")
        stress_colors = [(1,0,0,1), (1,1,0,1), (0,1,0,1), (0,0,1,1)]
        stress_positions = [(-2, 0, 0.4), (-0.5, 0, -0.3), (0.5, 0, 0.4), (2, 0, -0.3)]
        
        for i, (pos, color) in enumerate(zip(stress_positions, stress_colors)):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.08, location=pos)
            stress_point = bpy.context.active_object
            stress_point.name = f"Stress_Point_{i+1}"
            objects_created.append(stress_point)
        
        # 3. 创建分析网格
        print("3/4 创建分析网格...")
        bpy.ops.mesh.primitive_grid_add(
            x_subdivisions=6, 
            y_subdivisions=3, 
            size=4, 
            location=(0, 0, -0.6)
        )
        analysis_grid = bpy.context.active_object
        analysis_grid.name = "FEA_Analysis_Grid"
        objects_created.append(analysis_grid)
        
        # 4. 创建图例
        print("4/4 创建图例...")
        bpy.ops.mesh.primitive_cube_add(size=1, location=(4, 0, 0))
        legend = bpy.context.active_object
        legend.name = "FEA_Legend"
        legend.scale = (0.2, 1, 2)
        objects_created.append(legend)
        
        # 设置平滑着色
        for obj in objects_created:
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.shade_smooth()
        
        # 全选对象
        bpy.ops.object.select_all(action='DESELECT')
        for obj in objects_created:
            obj.select_set(True)
        
        print(f"✅ 超级简化FEA模型生成完成！")
        print(f"📊 共创建 {len(objects_created)} 个对象：")
        for obj in objects_created:
            print(f"   - {obj.name}")
        print("💡 现在可以导出GLB文件了！")
        
    except Exception as e:
        print(f"❌ 生成过程中出现错误: {str(e)}")
        print("🔧 创建最基础的管道...")
        
        # 应急方案
        bpy.ops.mesh.primitive_cylinder_add(radius=0.3, depth=4, vertices=8)
        backup_pipe = bpy.context.active_object
        backup_pipe.name = "FEA_Backup_Pipeline"
        backup_pipe.rotation_euler = (0, 1.5708, 0)
        print("✓ 基础管道创建成功")


if __name__ == "__main__":
    main()
