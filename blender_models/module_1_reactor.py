"""
模块1: 小型反应釜单元
位置: 前方中央
包含: 主反应釜、支架、管道、阀门
"""

import bpy
import math
import os

def clear_scene():
    """清空场景"""
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    
    # 清理孤立数据
    for block in bpy.data.meshes:
        if block.users == 0:
            bpy.data.meshes.remove(block)
    for block in bpy.data.materials:
        if block.users == 0:
            bpy.data.materials.remove(block)

def create_material(name, color, metallic=0.8, roughness=0.3):
    """创建金属材质"""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    principled = nodes.get('Principled BSDF')
    if principled:
        principled.inputs['Base Color'].default_value = (*color, 1.0)
        principled.inputs['Metallic'].default_value = metallic
        principled.inputs['Roughness'].default_value = roughness
    return mat

def create_cylinder(name, radius, depth, location, rotation=(0,0,0)):
    """创建圆柱体"""
    bpy.ops.mesh.primitive_cylinder_add(
        radius=radius,
        depth=depth,
        location=location,
        rotation=rotation
    )
    obj = bpy.context.active_object
    obj.name = name
    return obj

def create_sphere(name, radius, location):
    """创建球体"""
    bpy.ops.mesh.primitive_uv_sphere_add(
        radius=radius,
        location=location,
        segments=32,
        ring_count=16
    )
    obj = bpy.context.active_object
    obj.name = name
    return obj

def create_cube(name, size, location, scale=(1,1,1)):
    """创建立方体"""
    bpy.ops.mesh.primitive_cube_add(
        size=size,
        location=location
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    return obj

def create_torus(name, major_radius, minor_radius, location, rotation=(0,0,0)):
    """创建圆环"""
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major_radius,
        minor_radius=minor_radius,
        location=location,
        rotation=rotation
    )
    obj = bpy.context.active_object
    obj.name = name
    return obj

def create_module_1():
    """创建模块1: 小型反应釜单元"""
    clear_scene()
    
    # 材质 - 科技风配色（绿色调）
    mat_steel = create_material("Steel_Green", (0.4, 0.52, 0.45), 0.92, 0.2)       # 青绿钢材
    mat_pipe = create_material("Pipe_Glow", (0.25, 0.45, 0.35), 0.88, 0.25)        # 绿色管道
    mat_valve = create_material("Valve_Accent", (0.15, 0.35, 0.25), 0.75, 0.35)    # 深绿阀门
    mat_base = create_material("Base_Dark", (0.12, 0.18, 0.15), 0.7, 0.4)          # 深色底座
    
    all_objects = []
    
    # ===== 底座平台 =====
    base = create_cube("Base_Platform", 1, (0, 0, 0.05), (2.0, 1.5, 0.1))
    base.data.materials.append(mat_base)
    all_objects.append(base)
    
    # 底座支撑腿 (4个)
    leg_positions = [(-0.8, -0.5, -0.15), (0.8, -0.5, -0.15), 
                     (-0.8, 0.5, -0.15), (0.8, 0.5, -0.15)]
    for i, pos in enumerate(leg_positions):
        leg = create_cube(f"Base_Leg_{i}", 0.1, pos, (1, 1, 3))
        leg.data.materials.append(mat_base)
        all_objects.append(leg)
    
    # ===== 主反应釜罐体 =====
    # 主圆柱体
    main_tank = create_cylinder("Main_Tank", 0.4, 1.2, (0, 0, 0.8))
    main_tank.data.materials.append(mat_steel)
    all_objects.append(main_tank)
    
    # 顶部球形封头
    top_dome = create_sphere("Top_Dome", 0.4, (0, 0, 1.45))
    top_dome.scale = (1, 1, 0.4)
    top_dome.data.materials.append(mat_steel)
    all_objects.append(top_dome)
    
    # 底部球形封头
    bottom_dome = create_sphere("Bottom_Dome", 0.4, (0, 0, 0.2))
    bottom_dome.scale = (1, 1, 0.3)
    bottom_dome.data.materials.append(mat_steel)
    all_objects.append(bottom_dome)
    
    # ===== 翅片/散热环 =====
    for i in range(5):
        z_pos = 0.4 + i * 0.2
        fin = create_torus(f"Cooling_Fin_{i}", 0.45, 0.02, (0, 0, z_pos))
        fin.data.materials.append(mat_pipe)
        all_objects.append(fin)
    
    # ===== 顶部管道和阀门 =====
    # 主出口管
    top_pipe = create_cylinder("Top_Pipe", 0.08, 0.4, (0, 0, 1.8))
    top_pipe.data.materials.append(mat_pipe)
    all_objects.append(top_pipe)
    
    # 顶部阀门体
    top_valve = create_cube("Top_Valve", 0.15, (0, 0, 2.05), (1, 1.5, 1))
    top_valve.data.materials.append(mat_valve)
    all_objects.append(top_valve)
    
    # 阀门手轮
    valve_wheel = create_torus("Valve_Wheel", 0.1, 0.015, (0, 0.15, 2.05), (math.pi/2, 0, 0))
    valve_wheel.data.materials.append(mat_valve)
    all_objects.append(valve_wheel)
    
    # ===== 侧面管道 =====
    # 进料管
    side_pipe1 = create_cylinder("Inlet_Pipe", 0.05, 0.5, (0.5, 0, 0.9), (0, math.pi/2, 0))
    side_pipe1.data.materials.append(mat_pipe)
    all_objects.append(side_pipe1)
    
    # 进料管弯头向下
    inlet_vertical = create_cylinder("Inlet_Vertical", 0.05, 0.4, (0.75, 0, 0.65))
    inlet_vertical.data.materials.append(mat_pipe)
    all_objects.append(inlet_vertical)
    
    # 出料管
    side_pipe2 = create_cylinder("Outlet_Pipe", 0.05, 0.4, (-0.45, 0, 0.5), (0, math.pi/2, 0))
    side_pipe2.data.materials.append(mat_pipe)
    all_objects.append(side_pipe2)
    
    # ===== 底部支撑架 =====
    # 支撑环
    support_ring = create_torus("Support_Ring", 0.5, 0.03, (0, 0, 0.12))
    support_ring.data.materials.append(mat_base)
    all_objects.append(support_ring)
    
    # 支撑立柱 (3个)
    for i in range(3):
        angle = i * 2 * math.pi / 3
        x = 0.45 * math.cos(angle)
        y = 0.45 * math.sin(angle)
        support = create_cylinder(f"Support_Leg_{i}", 0.03, 0.2, (x, y, 0.12))
        support.data.materials.append(mat_base)
        all_objects.append(support)
    
    # ===== 仪表和小部件 =====
    # 压力表
    gauge = create_cylinder("Pressure_Gauge", 0.06, 0.03, (0.42, 0, 1.1), (0, math.pi/2, 0))
    gauge.data.materials.append(mat_valve)
    all_objects.append(gauge)
    
    # 温度计套管
    thermo = create_cylinder("Thermometer", 0.02, 0.15, (0.3, 0.2, 0.7), (0.3, 0, 0))
    thermo.data.materials.append(mat_pipe)
    all_objects.append(thermo)
    
    # ===== 应用变换并设置原点 =====
    bpy.ops.object.select_all(action='DESELECT')
    for obj in all_objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = all_objects[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    
    # 合并为单个对象（可选，保持分离便于交互）
    # bpy.ops.object.join()
    
    print(f"模块1创建完成，共 {len(all_objects)} 个对象")
    return all_objects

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

if __name__ == "__main__":
    create_module_1()
    
    # 导出路径
    output_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    output_path = os.path.join(output_dir, "web", "models", "module_1_reactor.glb")
    
    # 确保目录存在
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    
    export_glb(output_path)
    print("模块1: 小型反应釜单元 - 完成!")
