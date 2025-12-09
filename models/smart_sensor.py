"""
智能感知节点模型生成器
对应数据：管道应力监测/工况特征模块

功能：管道上的特殊"高亮段"，带有传感器盒子、天线或压力表。用于挂载实时的压力、流速、温度数据
交互：模型的指示灯颜色随stress_level数据变化（正常绿->预警黄->报警红）
"""

import bpy
import bmesh
from mathutils import Vector
import math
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
        
        # 清除默认节点
        nodes.clear()
        
        # 添加principled BSDF
        principled = nodes.new(type='ShaderNodeBsdfPrincipled')
        principled.location = (0, 0)
        principled.inputs['Base Color'].default_value = color
        principled.inputs['Metallic'].default_value = metallic
        principled.inputs['Roughness'].default_value = roughness
        
        # 添加输出节点
        output = nodes.new(type='ShaderNodeOutputMaterial')
        output.location = (300, 0)
        
        # 连接节点
        mat.node_tree.links.new(principled.outputs['BSDF'], output.inputs['Surface'])
        
        return mat
    
    def create_cylinder(self, radius=1, depth=2, location=(0, 0, 0), segments=32):
        """创建圆柱体"""
        bpy.ops.mesh.primitive_cylinder_add(
            radius=radius,
            depth=depth,
            location=location,
            vertices=segments
        )
        return bpy.context.active_object
    
    def create_cube(self, size=2, location=(0, 0, 0)):
        """创建立方体"""
        bpy.ops.mesh.primitive_cube_add(size=size, location=location)
        return bpy.context.active_object
    
    def create_sphere(self, radius=1, location=(0, 0, 0), subdivisions=2):
        """创建球体"""
        bpy.ops.mesh.primitive_uv_sphere_add(
            radius=radius,
            location=location
        )
        obj = bpy.context.active_object
        
        # 添加细分修饰符
        modifier = obj.modifiers.new(name="Subdivision", type='SUBSURF')
        modifier.levels = subdivisions
        
        return obj
    
    def create_torus(self, major_radius=1, minor_radius=0.25, location=(0, 0, 0)):
        """创建圆环"""
        bpy.ops.mesh.primitive_torus_add(
            major_radius=major_radius,
            minor_radius=minor_radius,
            location=location
        )
        return bpy.context.active_object
    
    def add_bevel_modifier(self, obj, width=0.02, segments=2):
        """添加倒角修饰符"""
        modifier = obj.modifiers.new(name="Bevel", type='BEVEL')
        modifier.width = width
        modifier.segments = segments
        modifier.limit_method = 'ANGLE'
        modifier.angle_limit = 1.0472  # 60度
        return modifier
    
    def export_glb(self, filepath, selected_only=False):
        """导出GLB文件"""
        try:
            bpy.ops.export_scene.gltf(
                filepath=filepath,
                export_format='GLB',
                use_selection=selected_only,
                export_draco_mesh_compression_enable=True,
                export_draco_mesh_compression_level=6,
                export_texture_dir="",
                export_materials='EXPORT'
            )
            return True
        except Exception as e:
            print(f"导出GLB失败: {str(e)}")
            return False
    
    def set_smooth_shading(self, obj):
        """设置平滑着色"""
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.shade_smooth()
    
    def apply_transforms(self, obj):
        """应用变换"""
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


class SmartSensorGenerator(ModelGenerator):
    """智能感知节点模型生成器"""
    
    def __init__(self):
        super().__init__("SmartSensor")
        
    def create_sensor_pipeline_segment(self, length=2, diameter=0.6):
        """创建传感器管道段（带高亮效果）"""
        self.clear_scene()
        
        # 主管道段
        pipe_segment = self.create_cylinder(
            radius=diameter/2,
            depth=length,
            location=(0, 0, 0)
        )
        pipe_segment.name = "SensorPipe_Segment"
        pipe_segment.rotation_euler = (0, 1.5708, 0)  # 沿X轴
        
        # 添加细分修饰符以便后续变形
        subdiv_mod = pipe_segment.modifiers.new(name="Subdivision", type='SUBSURF')
        subdiv_mod.levels = 2
        
        return pipe_segment
    
    def create_sensor_housing(self, location=(0, 0, 0.4)):
        """创建传感器外壳"""
        # 主传感器盒子
        sensor_box = self.create_cube(size=0.3, location=location)
        sensor_box.scale = (1.2, 0.8, 0.6)
        sensor_box.name = "Sensor_Housing"
        
        # 添加圆角
        self.add_bevel_modifier(sensor_box, width=0.02, segments=3)
        
        # 传感器盖子
        lid = self.create_cube(size=0.32, location=(location[0], location[1], location[2] + 0.1))
        lid.scale = (1.15, 0.75, 0.2)
        lid.name = "Sensor_Lid"
        self.add_bevel_modifier(lid, width=0.015, segments=2)
        
        return sensor_box, lid
    
    def create_antenna_system(self, base_location=(0.2, 0, 0.6)):
        """创建天线系统"""
        antennas = []
        
        # 主天线杆
        main_antenna = self.create_cylinder(
            radius=0.01,
            depth=0.8,
            location=base_location
        )
        main_antenna.name = "Main_Antenna"
        antennas.append(main_antenna)
        
        # 天线基座
        antenna_base = self.create_cylinder(
            radius=0.04,
            depth=0.06,
            location=(base_location[0], base_location[1], base_location[2] - 0.35)
        )
        antenna_base.name = "Antenna_Base"
        antennas.append(antenna_base)
        
        # 天线顶部
        antenna_tip = self.create_sphere(
            radius=0.02,
            location=(base_location[0], base_location[1], base_location[2] + 0.35)
        )
        antenna_tip.name = "Antenna_Tip"
        antennas.append(antenna_tip)
        
        # 辅助天线（多根小天线）
        for i in range(3):
            angle = (2 * math.pi * i) / 3
            x_offset = 0.06 * math.cos(angle)
            y_offset = 0.06 * math.sin(angle)
            
            aux_antenna = self.create_cylinder(
                radius=0.005,
                depth=0.3,
                location=(base_location[0] + x_offset, base_location[1] + y_offset, base_location[2])
            )
            aux_antenna.name = f"Aux_Antenna_{i+1}"
            antennas.append(aux_antenna)
        
        return antennas
    
    def create_pressure_gauge(self, location=(-0.3, 0, 0.35)):
        """创建压力表"""
        # 表盘
        gauge_face = self.create_cylinder(
            radius=0.12,
            depth=0.02,
            location=location
        )
        gauge_face.name = "Pressure_Gauge_Face"
        gauge_face.rotation_euler = (1.5708, 0, 0)  # 面向前方
        
        # 表盘边框
        gauge_rim = self.create_torus(
            major_radius=0.12,
            minor_radius=0.02,
            location=location
        )
        gauge_rim.name = "Pressure_Gauge_Rim"
        gauge_rim.rotation_euler = (1.5708, 0, 0)
        
        # 指针
        pointer = self.create_cube(size=0.08)
        pointer.location = (location[0], location[1] + 0.01, location[2])
        pointer.scale = (0.02, 0.02, 1.2)
        pointer.rotation_euler = (1.5708, 0, 0.5)  # 45度角
        pointer.name = "Pressure_Pointer"
        
        # 连接管
        connection_pipe = self.create_cylinder(
            radius=0.02,
            depth=0.3,
            location=(location[0], location[1] - 0.15, location[2] - 0.15)
        )
        connection_pipe.name = "Gauge_Connection"
        connection_pipe.rotation_euler = (0.5, 0, 0)  # 倾斜连接
        
        return [gauge_face, gauge_rim, pointer, connection_pipe]
    
    def create_status_lights(self, sensor_location=(0, 0, 0.4)):
        """创建状态指示灯"""
        lights = []
        
        # LED指示灯阵列
        for i in range(3):
            for j in range(2):
                light_x = sensor_location[0] + (i - 1) * 0.08
                light_y = sensor_location[1] + 0.16
                light_z = sensor_location[2] + (j - 0.5) * 0.06
                
                led = self.create_sphere(
                    radius=0.015,
                    location=(light_x, light_y, light_z)
                )
                led.name = f"Status_LED_{i}_{j}"
                lights.append(led)
        
        # 主状态指示灯（大）
        main_status = self.create_sphere(
            radius=0.025,
            location=(sensor_location[0], sensor_location[1] + 0.2, sensor_location[2])
        )
        main_status.name = "Main_Status_Light"
        lights.append(main_status)
        
        return lights
    
    def create_cable_system(self, sensor_location=(0, 0, 0.4)):
        """创建线缆系统"""
        cables = []
        
        # 主电缆
        main_cable_path = [
            (sensor_location[0] - 0.15, sensor_location[1] - 0.12, sensor_location[2] - 0.1),
            (sensor_location[0] - 0.3, sensor_location[1] - 0.2, sensor_location[2] - 0.2),
            (-0.8, -0.3, -0.3),
            (-1.2, -0.4, -0.5)
        ]
        
        main_cable = self.create_cable_curve(main_cable_path, radius=0.02)
        main_cable.name = "Main_Cable"
        cables.append(main_cable)
        
        # 电源线
        power_cable_path = [
            (sensor_location[0] + 0.15, sensor_location[1] - 0.12, sensor_location[2] - 0.05),
            (0.4, -0.25, 0.2),
            (0.6, -0.35, 0.3)
        ]
        
        power_cable = self.create_cable_curve(power_cable_path, radius=0.015)
        power_cable.name = "Power_Cable"
        cables.append(power_cable)
        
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
        spline = curve_data.splines.new(type='NURBS')
        spline.points.add(len(points) - 1)
        
        for i, point in enumerate(points):
            spline.points[i].co = (point[0], point[1], point[2], 1)
        
        # 创建对象
        curve_obj = bpy.data.objects.new("Cable", curve_data)
        bpy.context.collection.objects.link(curve_obj)
        
        return curve_obj
    
    def create_digital_display(self, location=(0, 0.18, 0.35)):
        """创建数字显示屏"""
        # 显示屏面板
        display_panel = self.create_cube(size=0.2, location=location)
        display_panel.scale = (0.8, 0.1, 0.6)
        display_panel.name = "Digital_Display"
        
        # 显示屏边框
        display_frame = self.create_cube(size=0.21, location=location)
        display_frame.scale = (0.85, 0.12, 0.65)
        display_frame.name = "Display_Frame"
        
        # 显示内容（作为单独的面）
        bpy.ops.mesh.primitive_plane_add(
            size=0.15,
            location=(location[0], location[1] + 0.011, location[2])
        )
        display_content = bpy.context.active_object
        display_content.name = "Display_Content"
        display_content.rotation_euler = (1.5708, 0, 0)
        
        return [display_panel, display_frame, display_content]
    
    def create_materials(self):
        """创建材质"""
        materials = {}
        
        # 传感器外壳材质（科技蓝）
        sensor_mat = self.create_material(
            name="Sensor_Housing",
            color=(0.1, 0.3, 0.6, 1.0),
            metallic=0.7,
            roughness=0.2
        )
        materials['sensor'] = sensor_mat
        
        # 天线材质（银色金属）
        antenna_mat = self.create_material(
            name="Antenna_Metal",
            color=(0.8, 0.8, 0.85, 1.0),
            metallic=0.9,
            roughness=0.1
        )
        materials['antenna'] = antenna_mat
        
        # 压力表材质
        gauge_mat = self.create_material(
            name="Pressure_Gauge",
            color=(0.9, 0.9, 0.9, 1.0),
            metallic=0.3,
            roughness=0.4
        )
        materials['gauge'] = gauge_mat
        
        # LED材质（发光）
        led_green_mat = self.create_material(
            name="LED_Green",
            color=(0.0, 1.0, 0.2, 1.0),
            metallic=0.0,
            roughness=0.1
        )
        # 添加发光效果
        led_green_mat.node_tree.nodes['Principled BSDF'].inputs['Emission'].default_value = (0, 0.8, 0.1, 1)
        led_green_mat.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 2.0
        materials['led_green'] = led_green_mat
        
        # 黄色LED
        led_yellow_mat = self.create_material(
            name="LED_Yellow",
            color=(1.0, 0.8, 0.0, 1.0),
            metallic=0.0,
            roughness=0.1
        )
        led_yellow_mat.node_tree.nodes['Principled BSDF'].inputs['Emission'].default_value = (1, 0.7, 0, 1)
        led_yellow_mat.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 2.0
        materials['led_yellow'] = led_yellow_mat
        
        # 红色LED
        led_red_mat = self.create_material(
            name="LED_Red",
            color=(1.0, 0.1, 0.0, 1.0),
            metallic=0.0,
            roughness=0.1
        )
        led_red_mat.node_tree.nodes['Principled BSDF'].inputs['Emission'].default_value = (1, 0.1, 0, 1)
        led_red_mat.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 2.5
        materials['led_red'] = led_red_mat
        
        # 线缆材质
        cable_mat = self.create_material(
            name="Cable_Material",
            color=(0.1, 0.1, 0.1, 1.0),
            metallic=0.0,
            roughness=0.8
        )
        materials['cable'] = cable_mat
        
        # 显示屏材质
        display_mat = self.create_material(
            name="Digital_Display",
            color=(0.0, 0.2, 0.0, 1.0),
            metallic=0.0,
            roughness=0.1
        )
        display_mat.node_tree.nodes['Principled BSDF'].inputs['Emission'].default_value = (0, 0.3, 0, 1)
        display_mat.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0.5
        materials['display'] = display_mat
        
        # 高亮管道材质
        highlight_pipe_mat = self.create_material(
            name="Highlighted_Pipe",
            color=(0.4, 0.5, 0.8, 1.0),
            metallic=0.8,
            roughness=0.2
        )
        # 添加微弱的发光
        highlight_pipe_mat.node_tree.nodes['Principled BSDF'].inputs['Emission'].default_value = (0.2, 0.3, 0.5, 1)
        highlight_pipe_mat.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0.3
        materials['highlight_pipe'] = highlight_pipe_mat
        
        return materials
    
    def apply_materials(self, components, materials):
        """应用材质到各个组件"""
        pipe_segment, sensor_housing, antennas, gauge_parts, status_lights, cables, display_parts = components
        
        # 高亮管道
        pipe_segment.data.materials.append(materials['highlight_pipe'])
        
        # 传感器外壳
        for housing in sensor_housing:
            housing.data.materials.append(materials['sensor'])
        
        # 天线系统
        for antenna in antennas:
            antenna.data.materials.append(materials['antenna'])
        
        # 压力表
        for gauge in gauge_parts:
            gauge.data.materials.append(materials['gauge'])
        
        # 状态灯（默认绿色）
        for light in status_lights:
            light.data.materials.append(materials['led_green'])
        
        # 线缆
        for cable in cables:
            cable.data.materials.append(materials['cable'])
        
        # 显示屏
        for display in display_parts:
            if "Content" in display.name:
                display.data.materials.append(materials['display'])
            else:
                display.data.materials.append(materials['sensor'])
    
    def add_sensor_mounting_clamps(self, pipe_segment):
        """添加传感器安装夹具"""
        clamps = []
        
        # 环形夹具
        for i in range(2):
            clamp_location = ((i - 0.5) * 1.5, 0, 0)
            
            clamp_ring = self.create_torus(
                major_radius=0.32,
                minor_radius=0.03,
                location=clamp_location
            )
            clamp_ring.rotation_euler = (0, 1.5708, 0)
            clamp_ring.name = f"Sensor_Clamp_{i+1}"
            
            # 夹具螺栓
            bolt = self.create_cylinder(
                radius=0.015,
                depth=0.15,
                location=(clamp_location[0], 0.35, clamp_location[2])
            )
            bolt.name = f"Clamp_Bolt_{i+1}"
            
            clamps.extend([clamp_ring, bolt])
        
        return clamps
    
    def generate_model(self, export_path="../output/smart_sensor.glb"):
        """生成完整的智能感知节点模型"""
        print("开始生成智能感知节点模型...")
        
        # 创建管道段
        pipe_segment = self.create_sensor_pipeline_segment()
        
        # 创建传感器外壳
        sensor_housing = self.create_sensor_housing()
        
        # 创建天线系统
        antennas = self.create_antenna_system()
        
        # 创建压力表
        gauge_parts = self.create_pressure_gauge()
        
        # 创建状态指示灯
        status_lights = self.create_status_lights()
        
        # 创建线缆系统
        cables = self.create_cable_system()
        
        # 创建数字显示屏
        display_parts = self.create_digital_display()
        
        # 创建安装夹具
        clamps = self.add_sensor_mounting_clamps(pipe_segment)
        
        # 创建材质
        materials = self.create_materials()
        
        # 应用材质
        components = (pipe_segment, sensor_housing, antennas, gauge_parts, 
                     status_lights, cables, display_parts)
        self.apply_materials(components, materials)
        
        # 应用夹具材质
        for clamp in clamps:
            clamp.data.materials.append(materials['antenna'])
        
        # 设置平滑着色和倒角
        all_objects = ([pipe_segment] + list(sensor_housing) + antennas + 
                      gauge_parts + status_lights + display_parts + clamps)
        
        for obj in all_objects:
            if obj.type == 'MESH':
                self.set_smooth_shading(obj)
                if "LED" not in obj.name and "Display" not in obj.name:
                    self.add_bevel_modifier(obj, width=0.005)
        
        # 选择所有对象准备导出
        bpy.ops.object.select_all(action='DESELECT')
        for obj in all_objects + cables:
            if obj:
                obj.select_set(True)
        
        # 导出GLB
        if self.export_glb(export_path, selected_only=True):
            print(f"智能感知节点模型已导出到: {export_path}")
        else:
            print("导出失败!")
        
        return pipe_segment


def main():
    """主函数"""
    generator = SmartSensorGenerator()
    generator.generate_model()


if __name__ == "__main__":
    main()
