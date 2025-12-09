"""
模块4: 双球罐储存区
位置: 左后方
包含: 两个大型球形储罐、立式圆筒罐、管道系统、底座
"""

import bpy
import math
import os

def clear_scene():
    for obj in list(bpy.data.objects):
        try:
            obj.hide_set(False)
        except Exception:
            pass
        obj.select_set(True)
    bpy.ops.object.delete(use_global=False)
    for block in bpy.data.meshes:
        if block.users == 0:
            bpy.data.meshes.remove(block)
    for block in bpy.data.materials:
        if block.users == 0:
            bpy.data.materials.remove(block)

def remove_objects_by_prefixes(prefixes):
    for obj in list(bpy.data.objects):
        for p in prefixes:
            if obj.name.startswith(p):
                bpy.data.objects.remove(obj, do_unlink=True)
                break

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
    remove_objects_by_prefixes([
        "Base_Frame_",
        "Connect_Pipe",
        "Main_Inlet",
        "Main_Outlet",
        "Valve_",
        "Pressure_Gauge_",
        "Vent",
        "Safety",
        "Sphere1_Top_Nozzle",
        "Sphere2_Top_Nozzle"
    ])
    
    # 材质 - 科技风配色（带青色/蓝色调）
    mat_steel = create_material("Steel_Cyan", (0.45, 0.52, 0.55), 0.92, 0.2)      # 青灰钢材
    mat_tank = create_material("Tank_Tech", (0.5, 0.55, 0.6), 0.88, 0.22)         # 科技蓝灰罐体
    mat_pipe = create_material("Pipe_Glow", (0.3, 0.45, 0.5), 0.85, 0.25)         # 青色管道
    mat_valve = create_material("Valve_Accent", (0.2, 0.35, 0.4), 0.75, 0.35)     # 深青阀门
    mat_base = create_material("Base_Dark", (0.15, 0.2, 0.25), 0.7, 0.4)          # 深色底座
    mat_frame = create_material("Frame_Tech", (0.25, 0.32, 0.38), 0.8, 0.3)       # 科技框架
    
    all_objects = []
    
    # ===== 底座平台 =====
    base = create_cube("Base_Platform", 1, (0, 0, 0.05), (3.5, 2.2, 0.1))
    base.data.materials.append(mat_base)
    all_objects.append(base)
    
    # 底座边框（按需求移除，防止出现类似“管”的视觉效果）
    
    # ===== 大型球罐1（后方） =====
    sphere_tank1 = create_sphere("Sphere_Tank_1", 0.65, (-0.5, 0.3, 1.0))
    sphere_tank1.data.materials.append(mat_tank)
    all_objects.append(sphere_tank1)
    
    # 球罐1赤道加强环
    ring1 = create_torus("Sphere1_Ring", 0.67, 0.025, (-0.5, 0.3, 1.0))
    ring1.data.materials.append(mat_steel)
    all_objects.append(ring1)
    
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
    
    # （已移除所有外延管道、阀门、仪表）
    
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
