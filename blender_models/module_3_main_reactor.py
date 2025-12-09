"""
模块3: 主反应器系统
位置: 右后方
包含: 大型双罐体、立式管道系统、阀门塔、控制箱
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

def create_module_3():
    """创建模块3: 主反应器系统"""
    clear_scene()
    
    # 材质 - 科技风配色（红橙色调）
    mat_steel = create_material("Steel_Warm", (0.55, 0.45, 0.42), 0.92, 0.2)       # 暖灰钢材
    mat_tank = create_material("Tank_Tech", (0.58, 0.5, 0.48), 0.88, 0.22)         # 科技暖色罐体
    mat_pipe = create_material("Pipe_Glow", (0.5, 0.35, 0.3), 0.88, 0.25)          # 红棕管道
    mat_valve = create_material("Valve_Accent", (0.4, 0.25, 0.2), 0.75, 0.35)      # 深红阀门
    mat_base = create_material("Base_Dark", (0.18, 0.12, 0.1), 0.7, 0.4)           # 深色底座
    mat_box = create_material("Control_Box", (0.35, 0.28, 0.25), 0.65, 0.4)        # 控制箱
    
    all_objects = []
    
    # ===== 底座平台 =====
    base = create_cube("Base_Platform", 1, (0, 0, 0.05), (3.0, 2.5, 0.1))
    base.data.materials.append(mat_base)
    all_objects.append(base)
    
    # 加强筋
    for i in range(4):
        y_pos = -0.9 + i * 0.6
        rib = create_cube(f"Base_Rib_{i}", 0.05, (0, y_pos, -0.08), (28, 1, 1))
        rib.data.materials.append(mat_base)
        all_objects.append(rib)
    
    # ===== 主反应罐（大） =====
    # 主圆柱体
    main_tank = create_cylinder("Main_Reactor", 0.55, 2.0, (-0.4, 0, 1.3))
    main_tank.data.materials.append(mat_tank)
    all_objects.append(main_tank)
    
    # 顶部封头
    top_dome = create_sphere("Main_Top_Dome", 0.55, (-0.4, 0, 2.35))
    top_dome.scale = (1, 1, 0.35)
    top_dome.data.materials.append(mat_tank)
    all_objects.append(top_dome)
    
    # 底部封头
    bottom_dome = create_sphere("Main_Bottom_Dome", 0.55, (-0.4, 0, 0.25))
    bottom_dome.scale = (1, 1, 0.35)
    bottom_dome.data.materials.append(mat_tank)
    all_objects.append(bottom_dome)
    
    # 主罐加强环
    for i in range(4):
        z_pos = 0.6 + i * 0.5
        ring = create_torus(f"Main_Ring_{i}", 0.58, 0.025, (-0.4, 0, z_pos))
        ring.data.materials.append(mat_steel)
        all_objects.append(ring)
    
    # ===== 副反应罐（上方小罐） =====
    sub_tank = create_cylinder("Sub_Reactor", 0.25, 0.6, (-0.4, 0, 2.9))
    sub_tank.data.materials.append(mat_tank)
    all_objects.append(sub_tank)
    
    # 副罐顶部封头
    sub_dome = create_sphere("Sub_Top_Dome", 0.25, (-0.4, 0, 3.25))
    sub_dome.scale = (1, 1, 0.3)
    sub_dome.data.materials.append(mat_tank)
    all_objects.append(sub_dome)
    
    # ===== 立式管道塔（右侧） =====
    # 主立管
    main_riser = create_cylinder("Main_Riser", 0.08, 2.8, (0.8, 0.3, 1.6))
    main_riser.data.materials.append(mat_pipe)
    all_objects.append(main_riser)
    
    # 管道支架
    for i in range(5):
        z_pos = 0.5 + i * 0.6
        bracket = create_cube(f"Pipe_Bracket_{i}", 0.08, (0.55, 0.3, z_pos), (4, 1, 0.5))
        bracket.data.materials.append(mat_base)
        all_objects.append(bracket)
    
    # 横向连接管
    for i in range(3):
        z_pos = 0.8 + i * 0.7
        h_pipe = create_cylinder(f"Horizontal_Pipe_{i}", 0.05, 0.8, (0.2, 0.3, z_pos), (0, math.pi/2, 0))
        h_pipe.data.materials.append(mat_pipe)
        all_objects.append(h_pipe)
    
    # ===== 阀门塔顶部 =====
    # 顶部阀门组
    for i in range(3):
        valve_z = 2.8 + i * 0.25
        valve = create_cube(f"Top_Valve_{i}", 0.1, (0.8, 0.3, valve_z), (1, 1.2, 1))
        valve.data.materials.append(mat_valve)
        all_objects.append(valve)
        
        # 阀门手轮
        wheel = create_torus(f"Top_Valve_Wheel_{i}", 0.05, 0.01, (0.8, 0.45, valve_z), (math.pi/2, 0, 0))
        wheel.data.materials.append(mat_valve)
        all_objects.append(wheel)
    
    # 顶部排放管
    vent_pipe = create_cylinder("Vent_Pipe", 0.04, 0.5, (0.8, 0.3, 3.55))
    vent_pipe.data.materials.append(mat_pipe)
    all_objects.append(vent_pipe)
    
    # ===== 侧面管道和仪表 =====
    # 主罐侧面进料管
    side_inlet = create_cylinder("Side_Inlet", 0.06, 0.4, (-0.9, 0, 1.0), (0, math.pi/2, 0))
    side_inlet.data.materials.append(mat_pipe)
    all_objects.append(side_inlet)
    
    # 主罐侧面出料管
    side_outlet = create_cylinder("Side_Outlet", 0.06, 0.4, (-0.9, 0, 1.8), (0, math.pi/2, 0))
    side_outlet.data.materials.append(mat_pipe)
    all_objects.append(side_outlet)
    
    # 液位计
    level_gauge = create_cylinder("Level_Gauge", 0.03, 1.0, (0.05, 0, 1.3))
    level_gauge.data.materials.append(mat_pipe)
    all_objects.append(level_gauge)
    
    # 压力表（多个）
    gauge_positions = [(-0.4, 0.58, 2.0), (0.8, 0.45, 1.5), (-0.4, 0.58, 1.2)]
    for i, pos in enumerate(gauge_positions):
        gauge = create_cylinder(f"Pressure_Gauge_{i}", 0.05, 0.025, pos, (math.pi/2, 0, 0))
        gauge.data.materials.append(mat_valve)
        all_objects.append(gauge)
    
    # ===== 控制箱 =====
    control_box = create_cube("Control_Box", 0.4, (1.1, -0.8, 0.35), (1, 1.5, 1.2))
    control_box.data.materials.append(mat_box)
    all_objects.append(control_box)
    
    # 控制箱门
    box_door = create_cube("Control_Door", 0.38, (1.1, -0.5, 0.35), (0.05, 1.4, 1.1))
    box_door.data.materials.append(mat_steel)
    all_objects.append(box_door)
    
    # ===== 支撑结构 =====
    # 主罐支撑腿（4个）
    leg_angles = [0, math.pi/2, math.pi, 3*math.pi/2]
    for i, angle in enumerate(leg_angles):
        x = -0.4 + 0.45 * math.cos(angle)
        y = 0.45 * math.sin(angle)
        leg = create_cylinder(f"Main_Leg_{i}", 0.04, 0.25, (x, y, 0.12))
        leg.data.materials.append(mat_base)
        all_objects.append(leg)
    
    # 应用变换
    bpy.ops.object.select_all(action='DESELECT')
    for obj in all_objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = all_objects[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    
    print(f"模块3创建完成，共 {len(all_objects)} 个对象")
    return all_objects

def export_glb(filepath):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=filepath, use_selection=True, export_format='GLB', export_apply=True)
    print(f"已导出: {filepath}")

if __name__ == "__main__":
    create_module_3()
    output_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    output_path = os.path.join(output_dir, "web", "models", "module_3_main_reactor.glb")
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    export_glb(output_path)
    print("模块3: 主反应器系统 - 完成!")
