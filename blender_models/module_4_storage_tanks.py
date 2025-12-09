"""
模块4: 双球罐储存区
位置: 左后方
包含: 两个大型球形储罐、立式圆筒罐、管道系统、底座
"""

import bpy
import math
import os

def clear_scene():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for block in bpy.data.meshes:
        if block.users == 0:
            bpy.data.meshes.remove(block)
    for block in bpy.data.materials:
        if block.users == 0:
            bpy.data.materials.remove(block)

def create_material(name, color, metallic=0.8, roughness=0.3):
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
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    return obj

def create_cube(name, size, location, scale=(1,1,1)):
    bpy.ops.mesh.primitive_cube_add(size=size, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    return obj

def create_sphere(name, radius, location):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=location, segments=32, ring_count=16)
    obj = bpy.context.active_object
    obj.name = name
    return obj

def create_torus(name, major_radius, minor_radius, location, rotation=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major_radius, minor_radius=minor_radius, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    return obj

def create_module_4():
    """创建模块4: 双球罐储存区"""
    clear_scene()
    
    # 材质
    mat_steel = create_material("Steel_Gray", (0.5, 0.5, 0.52), 0.9, 0.25)
    mat_tank = create_material("Tank_Light", (0.55, 0.55, 0.58), 0.85, 0.28)
    mat_pipe = create_material("Pipe_Metal", (0.45, 0.45, 0.48), 0.85, 0.3)
    mat_valve = create_material("Valve_Dark", (0.3, 0.3, 0.32), 0.7, 0.4)
    mat_base = create_material("Base_Gray", (0.4, 0.4, 0.42), 0.6, 0.5)
    mat_frame = create_material("Frame_Dark", (0.35, 0.35, 0.38), 0.7, 0.4)
    
    all_objects = []
    
    # ===== 底座平台 =====
    base = create_cube("Base_Platform", 1, (0, 0, 0.05), (3.5, 2.2, 0.1))
    base.data.materials.append(mat_base)
    all_objects.append(base)
    
    # 底座边框
    frame_positions = [
        (-1.7, 0, 0.1), (1.7, 0, 0.1),  # 左右边
        (0, -1.05, 0.1), (0, 1.05, 0.1)  # 前后边
    ]
    frame_scales = [
        (0.1, 22, 0.15), (0.1, 22, 0.15),
        (34, 0.1, 0.15), (34, 0.1, 0.15)
    ]
    for i, (pos, scale) in enumerate(zip(frame_positions, frame_scales)):
        frame = create_cube(f"Base_Frame_{i}", 0.5, pos, scale)
        frame.data.materials.append(mat_frame)
        all_objects.append(frame)
    
    # ===== 大型球罐1（后方） =====
    sphere_tank1 = create_sphere("Sphere_Tank_1", 0.65, (-0.5, 0.3, 1.0))
    sphere_tank1.data.materials.append(mat_tank)
    all_objects.append(sphere_tank1)
    
    # 球罐1赤道加强环
    ring1 = create_torus("Sphere1_Ring", 0.67, 0.025, (-0.5, 0.3, 1.0))
    ring1.data.materials.append(mat_steel)
    all_objects.append(ring1)
    
    # 球罐1顶部管道接口
    top_nozzle1 = create_cylinder("Sphere1_Top_Nozzle", 0.08, 0.2, (-0.5, 0.3, 1.7))
    top_nozzle1.data.materials.append(mat_pipe)
    all_objects.append(top_nozzle1)
    
    # 球罐1支撑腿（4个）
    for i in range(4):
        angle = i * math.pi / 2 + math.pi / 4
        x = -0.5 + 0.5 * math.cos(angle)
        y = 0.3 + 0.5 * math.sin(angle)
        leg = create_cylinder(f"Sphere1_Leg_{i}", 0.04, 0.7, (x, y, 0.35), (0.15 * math.cos(angle), 0.15 * math.sin(angle), 0))
        leg.data.materials.append(mat_frame)
        all_objects.append(leg)
    
    # ===== 大型球罐2（前方） =====
    sphere_tank2 = create_sphere("Sphere_Tank_2", 0.55, (-0.5, -0.5, 0.85))
    sphere_tank2.data.materials.append(mat_tank)
    all_objects.append(sphere_tank2)
    
    # 球罐2赤道加强环
    ring2 = create_torus("Sphere2_Ring", 0.57, 0.02, (-0.5, -0.5, 0.85))
    ring2.data.materials.append(mat_steel)
    all_objects.append(ring2)
    
    # 球罐2顶部管道
    top_nozzle2 = create_cylinder("Sphere2_Top_Nozzle", 0.06, 0.15, (-0.5, -0.5, 1.45))
    top_nozzle2.data.materials.append(mat_pipe)
    all_objects.append(top_nozzle2)
    
    # 球罐2支撑腿
    for i in range(4):
        angle = i * math.pi / 2 + math.pi / 4
        x = -0.5 + 0.4 * math.cos(angle)
        y = -0.5 + 0.4 * math.sin(angle)
        leg = create_cylinder(f"Sphere2_Leg_{i}", 0.035, 0.55, (x, y, 0.27), (0.12 * math.cos(angle), 0.12 * math.sin(angle), 0))
        leg.data.materials.append(mat_frame)
        all_objects.append(leg)
    
    # ===== 立式圆筒罐 =====
    vertical_tank = create_cylinder("Vertical_Tank", 0.3, 1.2, (0.8, 0, 0.8))
    vertical_tank.data.materials.append(mat_tank)
    all_objects.append(vertical_tank)
    
    # 圆筒罐顶盖
    tank_top = create_cylinder("Vertical_Tank_Top", 0.32, 0.05, (0.8, 0, 1.42))
    tank_top.data.materials.append(mat_steel)
    all_objects.append(tank_top)
    
    # 圆筒罐底部锥形
    cone_bottom = create_cylinder("Tank_Cone_Bottom", 0.3, 0.2, (0.8, 0, 0.15))
    cone_bottom.scale = (1, 1, 0.5)
    cone_bottom.data.materials.append(mat_tank)
    all_objects.append(cone_bottom)
    
    # ===== 管道系统 =====
    # 球罐间连接管（水平）
    connect_pipe1 = create_cylinder("Connect_Pipe_Spheres", 0.05, 0.8, (-0.5, -0.1, 1.5), (math.pi/2, 0, 0))
    connect_pipe1.data.materials.append(mat_pipe)
    all_objects.append(connect_pipe1)
    
    # 到圆筒罐的连接管
    connect_pipe2 = create_cylinder("Connect_Pipe_To_Tank", 0.05, 1.0, (0.15, 0.15, 1.3), (0, math.pi/2, math.pi/6))
    connect_pipe2.data.materials.append(mat_pipe)
    all_objects.append(connect_pipe2)
    
    # 主进料管（垂直）
    inlet_main = create_cylinder("Main_Inlet", 0.06, 1.5, (-1.3, 0, 0.95))
    inlet_main.data.materials.append(mat_pipe)
    all_objects.append(inlet_main)
    
    # 主出料管
    outlet_main = create_cylinder("Main_Outlet", 0.06, 0.8, (0.8, 0, 0.1), (0, math.pi/2, 0))
    outlet_main.data.materials.append(mat_pipe)
    all_objects.append(outlet_main)
    
    # ===== 阀门 =====
    valve_positions = [
        (-0.5, 0.3, 1.85),   # 球罐1顶部
        (-0.5, -0.5, 1.58),  # 球罐2顶部
        (-1.3, 0, 0.5),      # 主进料管
        (0.8, -0.5, 1.0),    # 圆筒罐侧面
    ]
    for i, pos in enumerate(valve_positions):
        valve = create_cube(f"Valve_{i}", 0.1, pos, (1, 1.2, 1))
        valve.data.materials.append(mat_valve)
        all_objects.append(valve)
        
        # 阀门手轮
        wheel_offset = (0, 0.1, 0) if i < 2 else (0.1, 0, 0)
        wheel_rot = (math.pi/2, 0, 0) if i < 2 else (0, math.pi/2, 0)
        wheel_pos = (pos[0] + wheel_offset[0], pos[1] + wheel_offset[1], pos[2] + wheel_offset[2])
        wheel = create_torus(f"Valve_Wheel_{i}", 0.05, 0.01, wheel_pos, wheel_rot)
        wheel.data.materials.append(mat_valve)
        all_objects.append(wheel)
    
    # ===== 仪表和传感器 =====
    # 液位计（球罐侧面）
    level_gauge1 = create_cylinder("Level_Gauge_1", 0.025, 0.6, (-0.5 + 0.67, 0.3, 1.0), (0, 0, math.pi/6))
    level_gauge1.data.materials.append(mat_pipe)
    all_objects.append(level_gauge1)
    
    # 压力表
    for i, pos in enumerate([(-0.5, 0.98, 1.0), (0.8, 0.35, 1.2)]):
        gauge = create_cylinder(f"Pressure_Gauge_{i}", 0.04, 0.02, pos, (math.pi/2, 0, 0))
        gauge.data.materials.append(mat_valve)
        all_objects.append(gauge)
    
    # ===== 安全泄放阀 =====
    safety_valve = create_cylinder("Safety_Valve", 0.04, 0.2, (-0.5, 0.3, 1.9))
    safety_valve.data.materials.append(mat_valve)
    all_objects.append(safety_valve)
    
    # 泄放管
    vent = create_cylinder("Vent_Stack", 0.03, 0.3, (-0.5, 0.3, 2.15))
    vent.data.materials.append(mat_pipe)
    all_objects.append(vent)
    
    # 应用变换
    bpy.ops.object.select_all(action='DESELECT')
    for obj in all_objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = all_objects[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    
    print(f"模块4创建完成，共 {len(all_objects)} 个对象")
    return all_objects

def export_glb(filepath):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=filepath, use_selection=True, export_format='GLB', export_apply=True)
    print(f"已导出: {filepath}")

if __name__ == "__main__":
    create_module_4()
    output_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    output_path = os.path.join(output_dir, "web", "models", "module_4_storage_tanks.glb")
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    export_glb(output_path)
    print("模块4: 双球罐储存区 - 完成!")
