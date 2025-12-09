"""
阴极保护系统模型生成器
对应数据：阴极保护模块

功能：展示埋在地下的牺牲阳极（Anode）和辅助阳极床，以及连接线和测试桩
交互：显示电位差数据。如果阴极保护失效（电位不足），模型上的"电流线"特效消失或变暗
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
    
    def export_glb(self, filepath, selected_only=False):
        """导出GLB文件"""
        try:
            bpy.ops.export_scene.gltf(
                filepath=filepath, export_format='GLB', use_selection=selected_only)
            return True
        except Exception as e:
            print(f"导出GLB失败: {str(e)}")
            return False


class CathodicProtectionGenerator(ModelGenerator):
    """阴极保护系统模型生成器"""
    
    def __init__(self):
        super().__init__("CathodicProtection")
    
    def create_pipeline_section(self, length=12, diameter=0.6):
        """创建管道段（作为阴极保护的对象）"""
        self.clear_scene()
        
        # 主管道
        pipeline = self.create_cylinder(
            radius=diameter/2,
            depth=length,
            location=(0, 0, -1.5)  # 埋在地下
        )
        pipeline.name = "Protected_Pipeline"
        pipeline.rotation_euler = (0, 1.5708, 0)  # 沿X轴
        
        return pipeline
    
    def create_sacrificial_anodes(self, pipeline, anode_count=4):
        """创建牺牲阳极"""
        anodes = []
        pipeline_length = pipeline.dimensions.x
        
        # 沿管道分布牺牲阳极
        for i in range(anode_count):
            x_pos = -pipeline_length/2 + (pipeline_length * (i + 1) / (anode_count + 1))
            
            # 镁阳极（主要）
            if i % 2 == 0:
                anode = self.create_cylinder(
                    radius=0.15,
                    depth=1.2,
                    location=(x_pos, -2.5, -2)
                )
                anode.name = f"Mg_Anode_{i+1}"
            else:
                # 锌阳极
                anode = self.create_cylinder(
                    radius=0.12,
                    depth=1.0,
                    location=(x_pos, 2.5, -2)
                )
                anode.name = f"Zn_Anode_{i+1}"
            
            # 阳极支架
            anode_bracket = self.create_cube(size=0.3)
            anode_bracket.location = (anode.location.x, anode.location.y, anode.location.z - 0.7)
            anode_bracket.scale = (0.8, 0.8, 0.2)
            anode_bracket.name = f"Anode_Bracket_{i+1}"
            
            anodes.extend([anode, anode_bracket])
        
        return anodes
    
    def create_anode_bed_system(self, center_location=(8, 0, -2.5)):
        """创建阳极床系统"""
        anode_bed_components = []
        
        # 深井阳极床
        for i in range(6):
            angle = (2 * math.pi * i) / 6
            radius = 3
            x_pos = center_location[0] + radius * math.cos(angle)
            y_pos = center_location[1] + radius * math.sin(angle)
            
            # 深井阳极
            deep_anode = self.create_cylinder(
                radius=0.08,
                depth=4,
                location=(x_pos, y_pos, -4)
            )
            deep_anode.name = f"Deep_Anode_{i+1}"
            anode_bed_components.append(deep_anode)
            
            # 阳极井管
            anode_casing = self.create_cylinder(
                radius=0.12,
                depth=4.5,
                location=(x_pos, y_pos, -4.25)
            )
            anode_casing.name = f"Anode_Casing_{i+1}"
            anode_bed_components.append(anode_casing)
        
        # 中央配电箱
        distribution_box = self.create_cube(size=1.5)
        distribution_box.location = center_location
        distribution_box.scale = (1, 0.8, 1.2)
        distribution_box.name = "Anode_Distribution_Box"
        anode_bed_components.append(distribution_box)
        
        return anode_bed_components
    
    def create_connection_cables(self, pipeline, anodes):
        """创建连接电缆"""
        cables = []
        
        # 管道到阳极的连接线
        pipeline_pos = pipeline.location
        
        for anode in anodes:
            if "Anode_" in anode.name and "Bracket" not in anode.name:
                # 创建电缆路径
                cable_points = [
                    (pipeline_pos.x, pipeline_pos.y, pipeline_pos.z),
                    (pipeline_pos.x, anode.location.y * 0.5, pipeline_pos.z - 0.2),
                    (anode.location.x, anode.location.y * 0.8, anode.location.z + 0.3),
                    (anode.location.x, anode.location.y, anode.location.z)
                ]
                
                cable = self.create_cable_curve(cable_points, radius=0.03)
                cable.name = f"Connection_Cable_{anode.name}"
                cables.append(cable)
        
        return cables
    
    def create_cable_curve(self, points, radius=0.02):
        """创建曲线电缆"""
        # 创建曲线
        curve_data = bpy.data.curves.new(name="Cable_Curve", type='CURVE')
        curve_data.dimensions = '3D'
        curve_data.fill_mode = 'FULL'
        curve_data.bevel_depth = radius
        curve_data.bevel_resolution = 8
        
        # 创建样条
        spline = curve_data.splines.new(type='BEZIER')
        spline.bezier_points.add(len(points) - 1)
        
        for i, point in enumerate(points):
            bp = spline.bezier_points[i]
            bp.co = point
            bp.handle_left_type = 'AUTO'
            bp.handle_right_type = 'AUTO'
        
        # 创建对象
        curve_obj = bpy.data.objects.new("Cable", curve_data)
        bpy.context.collection.objects.link(curve_obj)
        
        return curve_obj
    
    def create_test_posts(self, pipeline, post_count=5):
        """创建测试桩"""
        test_posts = []
        pipeline_length = pipeline.dimensions.x
        
        for i in range(post_count):
            x_pos = -pipeline_length/2 + (pipeline_length * i / (post_count - 1))
            y_offset = 1.5 if i % 2 == 0 else -1.5
            
            # 测试桩主体（地上部分）
            post_above = self.create_cylinder(
                radius=0.08,
                depth=1.5,
                location=(x_pos, y_offset, 0.75)
            )
            post_above.name = f"Test_Post_Above_{i+1}"
            
            # 测试桩基础（地下部分）
            post_below = self.create_cylinder(
                radius=0.1,
                depth=2,
                location=(x_pos, y_offset, -1)
            )
            post_below.name = f"Test_Post_Below_{i+1}"
            
            # 测试桩顶部标识牌
            sign = self.create_cube(size=0.4)
            sign.location = (x_pos, y_offset, 1.7)
            sign.scale = (0.1, 1.2, 0.8)
            sign.name = f"Test_Post_Sign_{i+1}"
            
            # 测试接线盒
            test_box = self.create_cube(size=0.25)
            test_box.location = (x_pos, y_offset + 0.15, 1.2)
            test_box.scale = (0.8, 0.6, 0.4)
            test_box.name = f"Test_Box_{i+1}"
            
            test_posts.extend([post_above, post_below, sign, test_box])
        
        return test_posts
    
    def create_current_flow_visualization(self, pipeline, anodes):
        """创建电流流动可视化"""
        current_flows = []
        
        # 电流流线（从阳极到管道）
        for anode in anodes:
            if "Anode_" in anode.name and "Bracket" not in anode.name:
                # 创建电流流线
                flow_count = 5
                for j in range(flow_count):
                    # 从阳极到管道的路径
                    start_pos = anode.location
                    end_pos = pipeline.location
                    
                    # 添加一些随机性
                    mid_pos = Vector((
                        (start_pos.x + end_pos.x) / 2 + random.uniform(-0.3, 0.3),
                        (start_pos.y + end_pos.y) / 2 + random.uniform(-0.3, 0.3),
                        (start_pos.z + end_pos.z) / 2 + random.uniform(-0.2, 0.2)
                    ))
                    
                    # 创建电流指示器（小球）
                    current_indicator = self.create_sphere(
                        radius=0.03,
                        location=mid_pos
                    )
                    current_indicator.name = f"Current_Flow_{anode.name}_{j}"
                    current_flows.append(current_indicator)
        
        return current_flows
    
    def create_electrical_field_lines(self, pipeline, anodes):
        """创建电场线可视化"""
        field_lines = []
        
        # 围绕管道和阳极创建电场线
        for i in range(20):
            angle = (2 * math.pi * i) / 20
            radius = 4
            
            x_center = pipeline.location.x
            y_center = pipeline.location.y
            z_center = pipeline.location.z
            
            # 电场线路径
            field_points = []
            for j in range(8):
                t = j / 7.0
                current_radius = radius * (1 - t * 0.3)  # 向内收敛
                
                x = x_center + current_radius * math.cos(angle)
                y = y_center + current_radius * math.sin(angle)
                z = z_center + math.sin(t * math.pi) * 0.5
                
                field_points.append((x, y, z))
            
            # 创建电场线
            field_line = self.create_cable_curve(field_points, radius=0.01)
            field_line.name = f"Electric_Field_Line_{i}"
            field_lines.append(field_line)
        
        return field_lines
    
    def create_rectifier_system(self, location=(12, 0, 0)):
        """创建整流器系统（外加电流系统）"""
        rectifier_components = []
        
        # 整流器柜
        rectifier_cabinet = self.create_cube(size=2)
        rectifier_cabinet.location = location
        rectifier_cabinet.scale = (0.8, 1, 1.5)
        rectifier_cabinet.name = "Rectifier_Cabinet"
        rectifier_components.append(rectifier_cabinet)
        
        # 控制面板
        control_panel = self.create_cube(size=0.8)
        control_panel.location = (location[0], location[1] + 0.6, location[2] + 0.3)
        control_panel.scale = (0.9, 0.1, 0.7)
        control_panel.name = "Control_Panel"
        rectifier_components.append(control_panel)
        
        # 输出端子箱
        terminal_box = self.create_cube(size=0.5)
        terminal_box.location = (location[0], location[1] - 0.8, location[2] - 0.5)
        terminal_box.scale = (0.8, 0.6, 0.4)
        terminal_box.name = "Terminal_Box"
        rectifier_components.append(terminal_box)
        
        # 散热器
        for i in range(3):
            heat_sink = self.create_cube(size=0.15)
            heat_sink.location = (location[0] + (i - 1) * 0.3, location[1] + 0.5, location[2] + 0.8)
            heat_sink.scale = (0.8, 0.3, 2)
            heat_sink.name = f"Heat_Sink_{i+1}"
            rectifier_components.append(heat_sink)
        
        return rectifier_components
    
    def create_monitoring_equipment(self):
        """创建监测设备"""
        monitoring_devices = []
        
        # 便携式电位测试仪
        tester_locations = [(2, 3, 0.5), (-3, -2.5, 0.5), (7, -3, 0.5)]
        
        for i, loc in enumerate(tester_locations):
            # 测试仪主体
            tester = self.create_cube(size=0.3)
            tester.location = loc
            tester.scale = (1.5, 1, 0.4)
            tester.name = f"Potential_Tester_{i+1}"
            monitoring_devices.append(tester)
            
            # 测试探头
            probe = self.create_cylinder(
                radius=0.02,
                depth=0.8,
                location=(loc[0], loc[1] + 0.2, loc[2] - 0.4)
            )
            probe.name = f"Test_Probe_{i+1}"
            monitoring_devices.append(probe)
        
        # 数据记录器
        data_logger = self.create_cube(size=0.4)
        data_logger.location = (0, 0, 2)
        data_logger.scale = (2, 1.5, 0.3)
        data_logger.name = "Data_Logger"
        monitoring_devices.append(data_logger)
        
        return monitoring_devices
    
    def create_reference_electrodes(self, count=3):
        """创建参比电极"""
        ref_electrodes = []
        
        positions = [(-4, 0, -0.5), (0, 0, -0.5), (4, 0, -0.5)]
        
        for i, pos in enumerate(positions[:count]):
            # 参比电极主体
            electrode = self.create_cylinder(
                radius=0.05,
                depth=0.6,
                location=pos
            )
            electrode.name = f"Reference_Electrode_{i+1}"
            
            # 电极导线
            wire_end = (pos[0], pos[1], pos[2] + 1.5)
            wire = self.create_cable_curve([pos, wire_end], radius=0.01)
            wire.name = f"Reference_Wire_{i+1}"
            
            ref_electrodes.extend([electrode, wire])
        
        return ref_electrodes
    
    def create_materials(self):
        """创建阴极保护系统材质"""
        materials = {}
        
        # 管道材质（被保护对象）
        pipeline_mat = self.create_material(
            name="Protected_Pipeline",
            color=(0.3, 0.3, 0.35, 1.0),
            metallic=0.8,
            roughness=0.3
        )
        materials['pipeline'] = pipeline_mat
        
        # 镁阳极材质
        mg_anode_mat = self.create_material(
            name="Magnesium_Anode",
            color=(0.8, 0.8, 0.8, 1.0),
            metallic=0.7,
            roughness=0.4
        )
        materials['mg_anode'] = mg_anode_mat
        
        # 锌阳极材质
        zn_anode_mat = self.create_material(
            name="Zinc_Anode",
            color=(0.6, 0.65, 0.7, 1.0),
            metallic=0.8,
            roughness=0.2
        )
        materials['zn_anode'] = zn_anode_mat
        
        # 电缆材质
        cable_mat = self.create_material(
            name="Protection_Cable",
            color=(0.1, 0.1, 0.1, 1.0),
            metallic=0.0,
            roughness=0.8
        )
        materials['cable'] = cable_mat
        
        # 测试桩材质
        test_post_mat = self.create_material(
            name="Test_Post",
            color=(0.9, 0.9, 0.0, 1.0),
            metallic=0.2,
            roughness=0.6
        )
        materials['test_post'] = test_post_mat
        
        # 电流流动指示器材质（发光蓝色）
        current_flow_mat = self.create_material(
            name="Current_Flow",
            color=(0.0, 0.5, 1.0, 1.0),
            metallic=0.0,
            roughness=0.1
        )
        current_flow_mat.node_tree.nodes['Principled BSDF'].inputs['Emission'].default_value = (0, 0.5, 1, 1)
        current_flow_mat.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 2.0
        materials['current_flow'] = current_flow_mat
        
        # 电场线材质（发光绿色）
        field_line_mat = self.create_material(
            name="Electric_Field",
            color=(0.0, 1.0, 0.3, 1.0),
            metallic=0.0,
            roughness=0.0
        )
        field_line_mat.node_tree.nodes['Principled BSDF'].inputs['Emission'].default_value = (0, 0.8, 0.2, 1)
        field_line_mat.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.5
        materials['field_line'] = field_line_mat
        
        # 整流器材质
        rectifier_mat = self.create_material(
            name="Rectifier_Equipment",
            color=(0.4, 0.4, 0.4, 1.0),
            metallic=0.6,
            roughness=0.3
        )
        materials['rectifier'] = rectifier_mat
        
        # 监测设备材质
        monitoring_mat = self.create_material(
            name="Monitoring_Device",
            color=(0.2, 0.4, 0.8, 1.0),
            metallic=0.7,
            roughness=0.2
        )
        materials['monitoring'] = monitoring_mat
        
        # 参比电极材质
        reference_mat = self.create_material(
            name="Reference_Electrode",
            color=(0.7, 0.3, 0.3, 1.0),
            metallic=0.5,
            roughness=0.4
        )
        materials['reference'] = reference_mat
        
        return materials
    
    def apply_materials(self, components, materials):
        """应用材质到各组件"""
        (pipeline, anodes, anode_bed, cables, test_posts, current_flows,
         field_lines, rectifier, monitoring, ref_electrodes) = components
        
        # 管道
        pipeline.data.materials.append(materials['pipeline'])
        
        # 阳极
        for anode in anodes:
            if "Mg_Anode" in anode.name:
                anode.data.materials.append(materials['mg_anode'])
            elif "Zn_Anode" in anode.name:
                anode.data.materials.append(materials['zn_anode'])
            else:  # 支架
                anode.data.materials.append(materials['rectifier'])
        
        # 阳极床
        for component in anode_bed:
            if "Anode" in component.name:
                component.data.materials.append(materials['mg_anode'])
            else:
                component.data.materials.append(materials['rectifier'])
        
        # 电缆
        for cable in cables:
            cable.data.materials.append(materials['cable'])
        
        # 测试桩
        for post in test_posts:
            post.data.materials.append(materials['test_post'])
        
        # 电流流动
        for flow in current_flows:
            flow.data.materials.append(materials['current_flow'])
        
        # 电场线
        for field in field_lines:
            field.data.materials.append(materials['field_line'])
        
        # 整流器
        for rect in rectifier:
            rect.data.materials.append(materials['rectifier'])
        
        # 监测设备
        for monitor in monitoring:
            monitor.data.materials.append(materials['monitoring'])
        
        # 参比电极
        for ref in ref_electrodes:
            if "Electrode" in ref.name:
                ref.data.materials.append(materials['reference'])
            else:  # 导线
                ref.data.materials.append(materials['cable'])
    
    def generate_model(self, export_path="../output/cathodic_protection.glb"):
        """生成完整的阴极保护系统模型"""
        print("开始生成阴极保护系统模型...")
        
        # 创建被保护的管道
        pipeline = self.create_pipeline_section()
        
        # 创建牺牲阳极
        anodes = self.create_sacrificial_anodes(pipeline)
        
        # 创建阳极床系统
        anode_bed = self.create_anode_bed_system()
        
        # 创建连接电缆
        cables = self.create_connection_cables(pipeline, anodes)
        
        # 创建测试桩
        test_posts = self.create_test_posts(pipeline)
        
        # 创建电流流动可视化
        current_flows = self.create_current_flow_visualization(pipeline, anodes)
        
        # 创建电场线
        field_lines = self.create_electrical_field_lines(pipeline, anodes)
        
        # 创建整流器系统
        rectifier = self.create_rectifier_system()
        
        # 创建监测设备
        monitoring = self.create_monitoring_equipment()
        
        # 创建参比电极
        ref_electrodes = self.create_reference_electrodes()
        
        # 创建材质
        materials = self.create_materials()
        
        # 应用材质
        components = (pipeline, anodes, anode_bed, cables, test_posts,
                     current_flows, field_lines, rectifier, monitoring, ref_electrodes)
        self.apply_materials(components, materials)
        
        # 设置平滑着色
        all_objects = ([pipeline] + anodes + anode_bed + test_posts + 
                      current_flows + rectifier + monitoring)
        
        # 添加参比电极中的网格对象
        for obj in ref_electrodes:
            if obj.type == 'MESH':
                all_objects.append(obj)
        
        for obj in all_objects:
            if obj.type == 'MESH':
                self.set_smooth_shading(obj)
        
        # 选择所有对象准备导出
        bpy.ops.object.select_all(action='DESELECT')
        export_objects = all_objects + cables + field_lines
        
        # 添加曲线对象中的参比电极导线
        for obj in ref_electrodes:
            if obj not in export_objects:
                export_objects.append(obj)
        
        for obj in export_objects:
            if obj:
                obj.select_set(True)
        
        # 导出GLB
        if self.export_glb(export_path, selected_only=True):
            print(f"阴极保护系统模型已导出到: {export_path}")
        else:
            print("导出失败!")
        
        return pipeline


def main():
    """主函数"""
    generator = CathodicProtectionGenerator()
    generator.generate_model()


if __name__ == "__main__":
    main()
