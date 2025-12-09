"""
模块5: 换热器单元
位置: 中间区域
包含: 翅片式换热器、管束、阀门、管道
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

def create_module_5():
    """创建模块5: 换热器单元"""
    clear_scene()
    
    # 材质 - 科技风配色（紫色调）
    mat_steel = create_material("Steel_Purple", (0.48, 0.42, 0.55), 0.92, 0.2)     # 紫灰钢材
    mat_fin = create_material("Fin_Tech", (0.45, 0.4, 0.52), 0.88, 0.28)           # 科技紫翅片
    mat_pipe = create_material("Pipe_Glow", (0.38, 0.3, 0.48), 0.88, 0.25)         # 紫色管道
    mat_valve = create_material("Valve_Accent", (0.28, 0.2, 0.38), 0.75, 0.35)     # 深紫阀门
    mat_base = create_material("Base_Dark", (0.12, 0.1, 0.18), 0.7, 0.4)           # 深色底座
    mat_copper = create_material("Copper_Tech", (0.55, 0.4, 0.5), 0.9, 0.22)       # 科技紫铜
    
    all_objects = []
    
    # ===== 底座平台 =====
    base = create_cube("Base_Platform", 1, (0, 0, 0.05), (2.0, 1.5, 0.1))
    base.data.materials.append(mat_base)
    all_objects.append(base)
    
    # 底座支撑架
    for i in range(2):
        x_pos = -0.6 + i * 1.2
        support = create_cube(f"Base_Support_{i}", 0.1, (x_pos, 0, 0.2), (0.8, 10, 2))
        support.data.materials.append(mat_base)
        all_objects.append(support)
    
    # ===== 主换热器壳体 =====
    # 主圆筒
    main_shell = create_cylinder("Main_Shell", 0.35, 1.2, (0, 0, 0.7), (0, math.pi/2, 0))
    main_shell.data.materials.append(mat_steel)
    all_objects.append(main_shell)
    
    # 端盖（两端）
    for i, x in enumerate([-0.65, 0.65]):
        end_cap = create_cylinder(f"End_Cap_{i}", 0.38, 0.08, (x, 0, 0.7), (0, math.pi/2, 0))
        end_cap.data.materials.append(mat_steel)
        all_objects.append(end_cap)
        
        # 端盖法兰
        flange = create_torus(f"End_Flange_{i}", 0.4, 0.025, (x, 0, 0.7), (0, math.pi/2, 0))
        flange.data.materials.append(mat_steel)
        all_objects.append(flange)
    
    # ===== 翅片散热器 =====
    # 翅片组（顶部）
    fin_count = 15
    for i in range(fin_count):
        x_pos = -0.55 + i * (1.1 / (fin_count - 1))
        fin = create_cube(f"Cooling_Fin_{i}", 0.02, (x_pos, 0, 1.15), (1, 15, 6))
        fin.data.materials.append(mat_fin)
        all_objects.append(fin)
    
    # 翅片框架（两侧）
    for i in range(2):
        y_pos = -0.32 + i * 0.64
        frame = create_cube(f"Fin_Frame_{i}", 0.05, (0, y_pos, 1.15), (24, 1, 6))
        frame.data.materials.append(mat_base)
        all_objects.append(frame)
    
    # ===== 管束（内部可见部分） =====
    tube_positions = [
        (0, 0.15, 0.7), (0, -0.15, 0.7),
        (0, 0.08, 0.85), (0, -0.08, 0.85),
        (0, 0.08, 0.55), (0, -0.08, 0.55),
    ]
    for i, pos in enumerate(tube_positions):
        tube = create_cylinder(f"Tube_{i}", 0.025, 1.4, pos, (0, math.pi/2, 0))
        tube.data.materials.append(mat_copper)
        all_objects.append(tube)
    
    # ===== 进出口管道 =====
    # 壳程进口（底部侧面）
    shell_inlet = create_cylinder("Shell_Inlet", 0.06, 0.25, (-0.3, 0, 0.32), (math.pi/2, 0, 0))
    shell_inlet.data.materials.append(mat_pipe)
    all_objects.append(shell_inlet)
    
    # 壳程出口（顶部侧面）
    shell_outlet = create_cylinder("Shell_Outlet", 0.06, 0.25, (0.3, 0, 1.08), (math.pi/2, 0, 0))
    shell_outlet.data.materials.append(mat_pipe)
    all_objects.append(shell_outlet)
    
    # 管程进口（端盖）
    tube_inlet = create_cylinder("Tube_Inlet", 0.05, 0.2, (-0.8, 0, 0.7), (0, math.pi/2, 0))
    tube_inlet.data.materials.append(mat_pipe)
    all_objects.append(tube_inlet)
    
    # 管程出口（另一端盖）
    tube_outlet = create_cylinder("Tube_Outlet", 0.05, 0.2, (0.8, 0, 0.7), (0, math.pi/2, 0))
    tube_outlet.data.materials.append(mat_pipe)
    all_objects.append(tube_outlet)
    
    # ===== 立式管道延伸 =====
    # 进口立管
    inlet_riser = create_cylinder("Inlet_Riser", 0.06, 0.5, (-0.3, -0.3, 0.5))
    inlet_riser.data.materials.append(mat_pipe)
    all_objects.append(inlet_riser)
    
    # 弯头
    inlet_elbow = create_torus("Inlet_Elbow", 0.1, 0.06, (-0.3, -0.15, 0.32), (math.pi/2, 0, 0))
    inlet_elbow.data.materials.append(mat_pipe)
    all_objects.append(inlet_elbow)
    
    # 出口立管
    outlet_riser = create_cylinder("Outlet_Riser", 0.06, 0.4, (0.3, 0.25, 1.3))
    outlet_riser.data.materials.append(mat_pipe)
    all_objects.append(outlet_riser)
    
    # ===== 阀门 =====
    valve_configs = [
        ((-0.3, -0.3, 0.2), (1, 1.2, 1)),    # 进口阀
        ((0.3, 0.25, 1.55), (1, 1.2, 1)),    # 出口阀
        ((-0.95, 0, 0.7), (1.2, 1, 1)),      # 管程进口阀
        ((0.95, 0, 0.7), (1.2, 1, 1)),       # 管程出口阀
    ]
    for i, (pos, scale) in enumerate(valve_configs):
        valve = create_cube(f"Valve_{i}", 0.1, pos, scale)
        valve.data.materials.append(mat_valve)
        all_objects.append(valve)
        
        # 阀门手轮
        if i < 2:
            wheel_pos = (pos[0], pos[1] + 0.1, pos[2])
            wheel_rot = (math.pi/2, 0, 0)
        else:
            wheel_pos = (pos[0], pos[1], pos[2] + 0.1)
            wheel_rot = (0, 0, 0)
        wheel = create_torus(f"Valve_Wheel_{i}", 0.05, 0.01, wheel_pos, wheel_rot)
        wheel.data.materials.append(mat_valve)
        all_objects.append(wheel)
    
    # ===== 仪表 =====
    # 温度计
    thermo1 = create_cylinder("Thermometer_In", 0.015, 0.1, (-0.4, 0.2, 0.7), (0, 0, math.pi/4))
    thermo1.data.materials.append(mat_pipe)
    all_objects.append(thermo1)
    
    thermo2 = create_cylinder("Thermometer_Out", 0.015, 0.1, (0.4, -0.2, 0.7), (0, 0, -math.pi/4))
    thermo2.data.materials.append(mat_pipe)
    all_objects.append(thermo2)
    
    # 压力表
    for i, x in enumerate([-0.5, 0.5]):
        gauge = create_cylinder(f"Pressure_Gauge_{i}", 0.04, 0.02, (x, 0.38, 0.7), (math.pi/2, 0, 0))
        gauge.data.materials.append(mat_valve)
        all_objects.append(gauge)
    
    # ===== 鞍座支撑 =====
    for i, x in enumerate([-0.35, 0.35]):
        saddle = create_cube(f"Saddle_{i}", 0.2, (x, 0, 0.35), (1, 3, 1))
        saddle.data.materials.append(mat_base)
        all_objects.append(saddle)
        
        # 鞍座弧形顶部
        saddle_top = create_cylinder(f"Saddle_Top_{i}", 0.36, 0.1, (x, 0, 0.45), (0, math.pi/2, 0))
        saddle_top.scale = (1, 1, 0.5)
        saddle_top.data.materials.append(mat_base)
        all_objects.append(saddle_top)
    
    # ===== 排污阀 =====
    drain = create_cylinder("Drain_Valve", 0.03, 0.1, (0, 0, 0.3))
    drain.data.materials.append(mat_valve)
    all_objects.append(drain)
    
    # 应用变换
    bpy.ops.object.select_all(action='DESELECT')
    for obj in all_objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = all_objects[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    
    print(f"模块5创建完成，共 {len(all_objects)} 个对象")
    return all_objects

def export_glb(filepath):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=filepath, use_selection=True, export_format='GLB', export_apply=True)
    print(f"已导出: {filepath}")

if __name__ == "__main__":
    create_module_5()
    output_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    output_path = os.path.join(output_dir, "web", "models", "module_5_heat_exchanger.glb")
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    export_glb(output_path)
    print("模块5: 换热器单元 - 完成!")
