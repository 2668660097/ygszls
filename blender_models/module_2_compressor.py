"""
模块2: 压缩机组
位置: 左侧
包含: 主压缩机、卧式储罐、发动机、管道系统、底座
"""

import bpy
import math
import os

def clear_scene():
    """清空场景"""
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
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

def create_module_2():
    """创建模块2: 压缩机组"""
    clear_scene()
    
    # 材质 - 科技风配色（青蓝色调）
    mat_steel = create_material("Steel_Cyan", (0.4, 0.5, 0.55), 0.92, 0.2)         # 青蓝钢材
    mat_engine = create_material("Engine_Tech", (0.2, 0.3, 0.38), 0.85, 0.3)       # 深蓝发动机
    mat_pipe = create_material("Pipe_Glow", (0.25, 0.42, 0.52), 0.88, 0.25)        # 青色管道
    mat_valve = create_material("Valve_Accent", (0.15, 0.28, 0.38), 0.75, 0.35)    # 深青阀门
    mat_base = create_material("Base_Dark", (0.1, 0.15, 0.2), 0.7, 0.4)            # 深色底座
    mat_tank = create_material("Tank_Tech", (0.45, 0.55, 0.62), 0.88, 0.22)        # 科技蓝罐体
    
    all_objects = []
    
    # ===== 底座平台 =====
    base = create_cube("Base_Platform", 1, (0, 0, 0.05), (3.5, 2.0, 0.1))
    base.data.materials.append(mat_base)
    all_objects.append(base)
    
    # 底座工字钢框架
    for i in range(3):
        x_pos = -1.2 + i * 1.2
        beam = create_cube(f"Base_Beam_{i}", 0.08, (x_pos, 0, -0.1), (1, 22, 1))
        beam.data.materials.append(mat_base)
        all_objects.append(beam)
    
    # ===== 主压缩机/发动机组 =====
    # 发动机主体
    engine_body = create_cube("Engine_Body", 1, (-0.8, 0.3, 0.55), (1.4, 0.8, 0.8))
    engine_body.data.materials.append(mat_engine)
    all_objects.append(engine_body)
    
    # 发动机散热片
    for i in range(8):
        z_pos = 0.25 + i * 0.08
        fin = create_cube(f"Engine_Fin_{i}", 0.02, (-0.8, 0.72, z_pos), (12, 1, 3))
        fin.data.materials.append(mat_engine)
        all_objects.append(fin)
    
    # 发动机气缸盖
    for i in range(4):
        x_pos = -1.3 + i * 0.35
        cylinder_head = create_cylinder(f"Cylinder_Head_{i}", 0.08, 0.15, (x_pos, 0.3, 1.0))
        cylinder_head.data.materials.append(mat_engine)
        all_objects.append(cylinder_head)
    
    # ===== 卧式储罐（上方） =====
    # 主罐体
    h_tank = create_cylinder("Horizontal_Tank", 0.35, 1.4, (-0.8, 0.3, 1.5), (0, math.pi/2, 0))
    h_tank.data.materials.append(mat_tank)
    all_objects.append(h_tank)
    
    # 储罐端盖（两端）
    for i, x in enumerate([-1.55, -0.05]):
        end_cap = create_sphere(f"Tank_EndCap_{i}", 0.35, (x, 0.3, 1.5))
        end_cap.scale = (0.3, 1, 1)
        end_cap.data.materials.append(mat_tank)
        all_objects.append(end_cap)
    
    # 储罐支撑架
    for i, x in enumerate([-1.2, -0.4]):
        support = create_cube(f"Tank_Support_{i}", 0.1, (x, 0.3, 1.1), (1, 4, 1))
        support.data.materials.append(mat_base)
        all_objects.append(support)
    
    # ===== 压缩机单元（右侧） =====
    # 压缩机主体
    compressor = create_cylinder("Compressor_Main", 0.25, 0.5, (0.8, 0.3, 0.45), (math.pi/2, 0, 0))
    compressor.data.materials.append(mat_steel)
    all_objects.append(compressor)
    
    # 压缩机飞轮
    flywheel = create_cylinder("Flywheel", 0.3, 0.08, (0.8, -0.1, 0.45), (math.pi/2, 0, 0))
    flywheel.data.materials.append(mat_engine)
    all_objects.append(flywheel)
    
    # 皮带轮
    pulley = create_cylinder("Pulley", 0.15, 0.05, (-0.1, -0.1, 0.55), (math.pi/2, 0, 0))
    pulley.data.materials.append(mat_engine)
    all_objects.append(pulley)
    
    # ===== 管道系统 =====
    # 主进气管（垂直）
    inlet_pipe_v = create_cylinder("Inlet_Pipe_V", 0.06, 0.8, (-1.5, 0.3, 0.9))
    inlet_pipe_v.data.materials.append(mat_pipe)
    all_objects.append(inlet_pipe_v)
    
    # 进气管顶部弯头
    inlet_elbow = create_torus("Inlet_Elbow", 0.15, 0.06, (-1.5, 0.3, 1.35), (0, math.pi/2, 0))
    inlet_elbow.data.materials.append(mat_pipe)
    all_objects.append(inlet_elbow)
    
    # 主出气管
    outlet_pipe = create_cylinder("Outlet_Pipe", 0.06, 0.6, (1.2, 0.3, 0.8))
    outlet_pipe.data.materials.append(mat_pipe)
    all_objects.append(outlet_pipe)
    
    # 连接管道
    connect_pipe = create_cylinder("Connect_Pipe", 0.05, 1.2, (0, 0.3, 0.45), (0, math.pi/2, 0))
    connect_pipe.data.materials.append(mat_pipe)
    all_objects.append(connect_pipe)
    
    # ===== 阀门组 =====
    valve_positions = [(-1.5, 0.3, 0.5), (-1.5, 0.3, 1.3), (1.2, 0.3, 0.5)]
    for i, pos in enumerate(valve_positions):
        valve_body = create_cube(f"Valve_{i}", 0.12, pos, (1, 1.2, 1))
        valve_body.data.materials.append(mat_valve)
        all_objects.append(valve_body)
        
        # 阀门手轮
        wheel_pos = (pos[0], pos[1] + 0.12, pos[2])
        wheel = create_torus(f"Valve_Wheel_{i}", 0.06, 0.012, wheel_pos, (math.pi/2, 0, 0))
        wheel.data.materials.append(mat_valve)
        all_objects.append(wheel)
    
    # ===== 仪表盘 =====
    gauge_panel = create_cube("Gauge_Panel", 0.3, (0.2, 0.75, 0.7), (1, 0.1, 1.5))
    gauge_panel.data.materials.append(mat_engine)
    all_objects.append(gauge_panel)
    
    # 仪表（3个）
    for i in range(3):
        z_pos = 0.5 + i * 0.15
        gauge = create_cylinder(f"Gauge_{i}", 0.04, 0.02, (0.2, 0.78, z_pos), (math.pi/2, 0, 0))
        gauge.data.materials.append(mat_valve)
        all_objects.append(gauge)
    
    # ===== 电机/泵 =====
    motor = create_cylinder("Motor", 0.15, 0.35, (0.5, -0.5, 0.3), (0, math.pi/2, 0))
    motor.data.materials.append(mat_engine)
    all_objects.append(motor)
    
    # 电机底座
    motor_base = create_cube("Motor_Base", 0.2, (0.5, -0.5, 0.1), (2, 1, 0.5))
    motor_base.data.materials.append(mat_base)
    all_objects.append(motor_base)
    
    # 应用变换
    bpy.ops.object.select_all(action='DESELECT')
    for obj in all_objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = all_objects[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    
    print(f"模块2创建完成，共 {len(all_objects)} 个对象")
    return all_objects

def export_glb(filepath):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=filepath, use_selection=True, export_format='GLB', export_apply=True)
    print(f"已导出: {filepath}")

if __name__ == "__main__":
    create_module_2()
    output_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    output_path = os.path.join(output_dir, "web", "models", "module_2_compressor.glb")
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    export_glb(output_path)
    print("模块2: 压缩机组 - 完成!")
