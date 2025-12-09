"""
基础工具模块 - 提供3D模型生成的通用功能
"""
import bpy
import bmesh
import mathutils
from mathutils import Vector, Matrix
import os
import numpy as np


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
    
    def add_array_modifier(self, obj, count=3, offset_x=2, offset_y=0, offset_z=0):
        """添加阵列修饰符"""
        modifier = obj.modifiers.new(name="Array", type='ARRAY')
        modifier.count = count
        modifier.relative_offset_displace[0] = offset_x
        modifier.relative_offset_displace[1] = offset_y
        modifier.relative_offset_displace[2] = offset_z
        return modifier
    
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


def create_text_geometry(text, size=1, extrude=0.1, location=(0, 0, 0)):
    """创建3D文字"""
    bpy.ops.object.text_add(location=location)
    text_obj = bpy.context.active_object
    text_obj.data.body = text
    text_obj.data.size = size
    text_obj.data.extrude = extrude
    
    # 转换为网格
    bpy.ops.object.convert(target='MESH')
    return text_obj


def create_wireframe_material(color=(0, 0.8, 1, 1), line_width=0.02):
    """创建线框材质"""
    mat = bpy.data.materials.new(name="Wireframe")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    nodes.clear()
    
    # 线框节点
    wireframe = nodes.new(type='ShaderNodeWireframe')
    wireframe.location = (-200, 0)
    wireframe.inputs['Size'].default_value = line_width
    
    # 发射节点
    emission = nodes.new(type='ShaderNodeEmission')
    emission.location = (0, 0)
    emission.inputs['Color'].default_value = color
    emission.inputs['Strength'].default_value = 2.0
    
    # 输出节点
    output = nodes.new(type='ShaderNodeOutputMaterial')
    output.location = (300, 0)
    
    # 连接
    mat.node_tree.links.new(wireframe.outputs['Fac'], emission.inputs['Strength'])
    mat.node_tree.links.new(emission.outputs['Emission'], output.inputs['Surface'])
    
    return mat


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
    
    # 发射
    emission = nodes.new(type='ShaderNodeEmission')
    emission.location = (200, 100)
    emission.inputs['Strength'].default_value = 0.5
    
    # 混合
    mix = nodes.new(type='ShaderNodeMixShader')
    mix.location = (400, 0)
    mix.inputs['Fac'].default_value = 0.3
    
    # 输出
    output = nodes.new(type='ShaderNodeOutputMaterial')
    output.location = (600, 0)
    
    # 连接
    mat.node_tree.links.new(tex_coord.outputs['Object'], separate_xyz.inputs['Vector'])
    mat.node_tree.links.new(separate_xyz.outputs['Z'], color_ramp.inputs['Fac'])
    mat.node_tree.links.new(color_ramp.outputs['Color'], principled.inputs['Base Color'])
    mat.node_tree.links.new(color_ramp.outputs['Color'], emission.inputs['Color'])
    mat.node_tree.links.new(principled.outputs['BSDF'], mix.inputs[1])
    mat.node_tree.links.new(emission.outputs['Emission'], mix.inputs[2])
    mat.node_tree.links.new(mix.outputs['Shader'], output.inputs['Surface'])
    
    return mat
