"""
地理环境与地形模型生成器
对应数据：LiDAR/倾斜摄影地形特征模块、InSAR地表形变评估模块

功能：承载管道的"地面"。使用低多边形或点云风格，展示地形起伏
交互：当地表形变数据（InSAR）异常时，地形网格发生微小位移或变色，模拟滑坡风险
"""

import bpy
import bmesh
from mathutils import Vector, noise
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


class GeoTerrainGenerator(ModelGenerator):
    """地理环境与地形模型生成器"""
    
    def __init__(self):
        super().__init__("GeoTerrain")
    
    def create_terrain_base(self, size=20, resolution=64, height_variation=2):
        """创建基础地形"""
        self.clear_scene()
        
        # 创建网格平面
        bpy.ops.mesh.primitive_grid_add(
            size=size,
            x_subdivisions=resolution,
            y_subdivisions=resolution,
            location=(0, 0, 0)
        )
        
        terrain = bpy.context.active_object
        terrain.name = "Terrain_Base"
        
        # 进入编辑模式生成地形高度
        bpy.context.view_layer.objects.active = terrain
        bpy.ops.object.mode_set(mode='EDIT')
        
        # 获取网格数据
        bm = bmesh.from_mesh(terrain.data)
        
        # 为每个顶点生成高度噪声
        for vert in bm.verts:
            x, y = vert.co.x, vert.co.y
            
            # 多层噪声
            height = 0
            # 大尺度地形起伏
            height += noise.noise((x * 0.1, y * 0.1), noise_basis='PERLIN_ORIGINAL') * height_variation
            # 中等细节
            height += noise.noise((x * 0.3, y * 0.3), noise_basis='PERLIN_ORIGINAL') * height_variation * 0.3
            # 小细节
            height += noise.noise((x * 0.8, y * 0.8), noise_basis='PERLIN_ORIGINAL') * height_variation * 0.1
            
            vert.co.z = height
        
        # 更新网格
        bmesh.update_edit_mesh(terrain.data)
        bpy.ops.object.mode_set(mode='OBJECT')
        
        return terrain
    
    def create_pipeline_trench(self, terrain, trench_length=12, trench_width=1.5, trench_depth=1.5):
        """在地形中创建管道沟槽"""
        # 创建沟槽形状
        bpy.ops.mesh.primitive_cube_add(
            size=2,
            location=(0, 0, -trench_depth/2)
        )
        trench_cutter = bpy.context.active_object
        trench_cutter.scale = (trench_length/2, trench_width/2, trench_depth/2)
        trench_cutter.name = "Trench_Cutter"
        
        # 使用布尔修饰符创建沟槽
        bool_mod = terrain.modifiers.new(name="Trench_Boolean", type='BOOLEAN')
        bool_mod.operation = 'DIFFERENCE'
        bool_mod.object = trench_cutter
        
        # 隐藏切割对象
        trench_cutter.hide_set(True)
        
        return trench_cutter
    
    def create_geological_layers(self, size=20, layer_count=5):
        """创建地质分层"""
        layers = []
        layer_thickness = 0.5
        
        for i in range(layer_count):
            z_offset = -i * layer_thickness - layer_thickness/2
            
            # 创建每一层
            bpy.ops.mesh.primitive_cube_add(
                size=size,
                location=(0, 0, z_offset)
            )
            layer = bpy.context.active_object
            layer.scale = (1, 1, layer_thickness/2)
            layer.name = f"Geological_Layer_{i+1}"
            
            # 添加噪声变形
            noise_mod = layer.modifiers.new(name="LayerNoise", type='DISPLACE')
            
            # 创建噪声纹理
            noise_texture = bpy.data.textures.new(f"LayerNoise_{i}", type='CLOUDS')
            noise_texture.noise_scale = 0.5 + i * 0.2
            noise_mod.texture = noise_texture
            noise_mod.strength = 0.1 + i * 0.05
            
            layers.append(layer)
        
        return layers
    
    def create_contour_lines(self, terrain, line_count=10, size=20):
        """创建等高线"""
        contour_lines = []
        
        # 分析地形高度范围
        bpy.context.view_layer.objects.active = terrain
        bpy.ops.object.mode_set(mode='EDIT')
        bm = bmesh.from_mesh(terrain.data)
        
        min_z = min(vert.co.z for vert in bm.verts)
        max_z = max(vert.co.z for vert in bm.verts)
        
        bpy.ops.object.mode_set(mode='OBJECT')
        
        # 创建等高线
        for i in range(line_count):
            height = min_z + (max_z - min_z) * i / (line_count - 1)
            
            # 创建环形等高线
            angle_step = math.pi / 16
            radius_base = 3 + i * 0.8
            
            curve_data = bpy.data.curves.new(name=f"Contour_{i}", type='CURVE')
            curve_data.dimensions = '3D'
            curve_data.fill_mode = 'FULL'
            curve_data.bevel_depth = 0.02
            curve_data.bevel_resolution = 4
            
            spline = curve_data.splines.new(type='NURBS')
            points_count = 32
            spline.points.add(points_count - 1)
            
            for j in range(points_count):
                angle = 2 * math.pi * j / points_count
                radius = radius_base + noise.noise((angle * 2, height * 0.5)) * 0.5
                x = radius * math.cos(angle)
                y = radius * math.sin(angle)
                spline.points[j].co = (x, y, height + 0.1, 1)
            
            spline.use_cyclic_u = True
            
            # 创建对象
            contour_obj = bpy.data.objects.new(f"Contour_Line_{i}", curve_data)
            bpy.context.collection.objects.link(contour_obj)
            contour_lines.append(contour_obj)
        
        return contour_lines
    
    def create_survey_markers(self, count=8, terrain_size=20):
        """创建测量标记点"""
        markers = []
        
        for i in range(count):
            # 随机位置
            x = random.uniform(-terrain_size/3, terrain_size/3)
            y = random.uniform(-terrain_size/3, terrain_size/3)
            z = 1.5  # 高于地面
            
            # 测量桩
            stake = self.create_cylinder(
                radius=0.05,
                depth=3,
                location=(x, y, z - 1.5)
            )
            stake.name = f"Survey_Stake_{i+1}"
            
            # 标记牌
            marker_plate = self.create_cube(
                size=0.3,
                location=(x, y, z + 0.8)
            )
            marker_plate.scale = (0.1, 1, 0.6)
            marker_plate.name = f"Survey_Marker_{i+1}"
            
            # 反射器
            reflector = self.create_sphere(
                radius=0.08,
                location=(x, y, z + 1.2)
            )
            reflector.name = f"Survey_Reflector_{i+1}"
            
            markers.extend([stake, marker_plate, reflector])
        
        return markers
    
    def create_lidar_scan_points(self, count=1000, scan_area=15):
        """创建LiDAR扫描点云效果"""
        # 创建点实例对象
        bpy.ops.mesh.primitive_ico_sphere_add(radius=0.02, location=(0, 0, 0))
        point_template = bpy.context.active_object
        point_template.name = "LiDAR_Point_Template"
        
        # 创建空对象作为点云容器
        bpy.ops.object.empty_add(location=(0, 0, 0))
        point_cloud = bpy.context.active_object
        point_cloud.name = "LiDAR_PointCloud"
        
        # 使用粒子系统创建点云
        particle_mod = point_cloud.modifiers.new(name="PointCloud", type='PARTICLE_SYSTEM')
        particle_settings = particle_mod.particle_system.settings
        
        particle_settings.type = 'HAIR'
        particle_settings.count = count
        particle_settings.hair_length = 0
        particle_settings.emit_from = 'VOLUME'
        particle_settings.render_type = 'OBJECT'
        particle_settings.instance_object = point_template
        particle_settings.use_rotation_instance = True
        particle_settings.size_random = 0.3
        
        # 设置发射体积
        point_cloud.scale = (scan_area, scan_area, 4)
        
        return point_cloud, point_template
    
    def create_insar_deformation_zones(self, terrain, zone_count=3):
        """创建InSAR地表形变区域"""
        deformation_zones = []
        
        for i in range(zone_count):
            # 随机位置和大小
            x = random.uniform(-8, 8)
            y = random.uniform(-8, 8)
            radius = random.uniform(2, 4)
            
            # 创建形变区域标记
            zone_marker = self.create_cylinder(
                radius=radius,
                depth=0.1,
                location=(x, y, 0.05)
            )
            zone_marker.name = f"InSAR_Zone_{i+1}"
            
            # 设置透明度以显示覆盖效果
            zone_marker.display_type = 'WIRE'
            
            # 添加形变动画关键帧（可选）
            zone_marker.location = (x, y, 0.05)
            zone_marker.keyframe_insert(data_path="location", frame=1)
            
            # 模拟轻微下沉
            zone_marker.location = (x, y, -0.02)
            zone_marker.keyframe_insert(data_path="location", frame=100)
            
            deformation_zones.append(zone_marker)
        
        return deformation_zones
    
    def create_pipeline_crossing_markers(self, positions=[(-6, 0, 0.2), (0, 0, 0.2), (6, 0, 0.2)]):
        """创建管道穿越标记"""
        crossing_markers = []
        
        for i, pos in enumerate(positions):
            # 里程桩
            milestone = self.create_cylinder(
                radius=0.1,
                depth=1.5,
                location=(pos[0], pos[1], pos[2] - 0.75)
            )
            milestone.name = f"Pipeline_Milestone_{i+1}"
            
            # 标识牌
            sign = self.create_cube(
                size=0.6,
                location=(pos[0], pos[1] + 0.4, pos[2] + 0.3)
            )
            sign.scale = (0.1, 1, 0.8)
            sign.name = f"Pipeline_Sign_{i+1}"
            
            # 警示灯
            warning_light = self.create_sphere(
                radius=0.06,
                location=(pos[0], pos[1] + 0.45, pos[2] + 0.7)
            )
            warning_light.name = f"Warning_Light_{i+1}"
            
            crossing_markers.extend([milestone, sign, warning_light])
        
        return crossing_markers
    
    def create_materials(self):
        """创建地形材质"""
        materials = {}
        
        # 土壤材质
        soil_mat = self.create_material(
            name="Soil_Material",
            color=(0.4, 0.3, 0.2, 1.0),
            metallic=0.0,
            roughness=0.9
        )
        materials['soil'] = soil_mat
        
        # 地质分层材质
        layer_colors = [
            (0.5, 0.4, 0.3, 1.0),  # 表土层
            (0.6, 0.5, 0.4, 1.0),  # 粘土层
            (0.7, 0.6, 0.5, 1.0),  # 砂土层
            (0.4, 0.4, 0.4, 1.0),  # 岩石层
            (0.3, 0.3, 0.3, 1.0),  # 基岩层
        ]
        
        for i, color in enumerate(layer_colors):
            layer_mat = self.create_material(
                name=f"Geological_Layer_{i+1}",
                color=color,
                metallic=0.1,
                roughness=0.8
            )
            materials[f'layer_{i+1}'] = layer_mat
        
        # 等高线材质（全息效果）
        contour_mat = create_wireframe_material(
            color=(0.0, 0.8, 1.0, 1.0),
            line_width=0.03
        )
        materials['contour'] = contour_mat
        
        # 测量标记材质
        survey_mat = self.create_material(
            name="Survey_Marker",
            color=(1.0, 0.5, 0.0, 1.0),
            metallic=0.2,
            roughness=0.6
        )
        materials['survey'] = survey_mat
        
        # 反射器材质
        reflector_mat = self.create_material(
            name="Reflector_Material",
            color=(0.9, 0.9, 0.9, 1.0),
            metallic=0.8,
            roughness=0.0
        )
        materials['reflector'] = reflector_mat
        
        # LiDAR点材质
        lidar_mat = self.create_material(
            name="LiDAR_Point",
            color=(0.0, 1.0, 0.5, 1.0),
            metallic=0.0,
            roughness=0.1
        )
        # 添加发光效果
        lidar_mat.node_tree.nodes['Principled BSDF'].inputs['Emission'].default_value = (0, 0.8, 0.3, 1)
        lidar_mat.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.0
        materials['lidar'] = lidar_mat
        
        # InSAR形变区域材质
        insar_mat = self.create_material(
            name="InSAR_Deformation",
            color=(1.0, 0.2, 0.0, 0.5),  # 半透明红色
            metallic=0.0,
            roughness=0.3
        )
        # 设置透明度
        insar_mat.blend_method = 'BLEND'
        materials['insar'] = insar_mat
        
        # 管道穿越标记材质
        crossing_mat = self.create_material(
            name="Pipeline_Crossing",
            color=(0.9, 0.9, 0.0, 1.0),
            metallic=0.3,
            roughness=0.5
        )
        materials['crossing'] = crossing_mat
        
        # 警示灯材质
        warning_mat = self.create_material(
            name="Warning_Light",
            color=(1.0, 0.0, 0.0, 1.0),
            metallic=0.0,
            roughness=0.1
        )
        warning_mat.node_tree.nodes['Principled BSDF'].inputs['Emission'].default_value = (1, 0, 0, 1)
        warning_mat.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 3.0
        materials['warning'] = warning_mat
        
        return materials
    
    def apply_materials(self, components, materials):
        """应用材质到各个组件"""
        terrain, layers, contour_lines, survey_markers, point_cloud, point_template, deform_zones, crossing_markers = components
        
        # 地形
        terrain.data.materials.append(materials['soil'])
        
        # 地质分层
        for i, layer in enumerate(layers):
            layer.data.materials.append(materials[f'layer_{i+1}'])
        
        # 等高线
        for contour in contour_lines:
            contour.data.materials.append(materials['contour'])
        
        # 测量标记
        for i, marker in enumerate(survey_markers):
            if "Reflector" in marker.name:
                marker.data.materials.append(materials['reflector'])
            else:
                marker.data.materials.append(materials['survey'])
        
        # LiDAR点云
        if point_template:
            point_template.data.materials.append(materials['lidar'])
        
        # InSAR形变区域
        for zone in deform_zones:
            zone.data.materials.append(materials['insar'])
        
        # 管道穿越标记
        for i, marker in enumerate(crossing_markers):
            if "Warning_Light" in marker.name:
                marker.data.materials.append(materials['warning'])
            else:
                marker.data.materials.append(materials['crossing'])
    
    def add_terrain_details(self, terrain):
        """添加地形细节"""
        details = []
        
        # 添加一些石头
        for i in range(15):
            x = random.uniform(-8, 8)
            y = random.uniform(-8, 8)
            z = 0.2
            
            rock = self.create_sphere(
                radius=random.uniform(0.1, 0.3),
                location=(x, y, z)
            )
            rock.scale = (1, random.uniform(0.6, 1.4), random.uniform(0.5, 0.8))
            rock.rotation_euler = (random.uniform(0, 6.28), random.uniform(0, 6.28), random.uniform(0, 6.28))
            rock.name = f"Rock_{i+1}"
            details.append(rock)
        
        # 添加植被标记（简化的小灌木丛）
        for i in range(20):
            x = random.uniform(-9, 9)
            y = random.uniform(-9, 9)
            z = 0.3
            
            if abs(x) > 2 or abs(y) > 1:  # 避开管道区域
                bush = self.create_sphere(
                    radius=random.uniform(0.2, 0.5),
                    location=(x, y, z)
                )
                bush.scale = (1, 1, 0.8)
                bush.name = f"Vegetation_{i+1}"
                details.append(bush)
        
        return details
    
    def generate_model(self, export_path="../output/geo_terrain.glb"):
        """生成完整的地理环境与地形模型"""
        print("开始生成地理环境与地形模型...")
        
        # 创建基础地形
        terrain = self.create_terrain_base(size=20, resolution=64, height_variation=1.5)
        
        # 创建管道沟槽
        trench_cutter = self.create_pipeline_trench(terrain)
        
        # 创建地质分层
        geo_layers = self.create_geological_layers()
        
        # 创建等高线
        contour_lines = self.create_contour_lines(terrain)
        
        # 创建测量标记
        survey_markers = self.create_survey_markers()
        
        # 创建LiDAR点云
        point_cloud, point_template = self.create_lidar_scan_points()
        
        # 创建InSAR形变区域
        deform_zones = self.create_insar_deformation_zones(terrain)
        
        # 创建管道穿越标记
        crossing_markers = self.create_pipeline_crossing_markers()
        
        # 添加地形细节
        terrain_details = self.add_terrain_details(terrain)
        
        # 创建材质
        materials = self.create_materials()
        
        # 应用材质
        components = (terrain, geo_layers, contour_lines, survey_markers,
                     point_cloud, point_template, deform_zones, crossing_markers)
        self.apply_materials(components, materials)
        
        # 地形细节材质
        rock_mat = self.create_material(
            name="Rock_Material",
            color=(0.5, 0.5, 0.5, 1.0),
            metallic=0.1,
            roughness=0.8
        )
        
        vegetation_mat = self.create_material(
            name="Vegetation_Material",
            color=(0.2, 0.6, 0.2, 1.0),
            metallic=0.0,
            roughness=0.9
        )
        
        for detail in terrain_details:
            if "Rock" in detail.name:
                detail.data.materials.append(rock_mat)
            elif "Vegetation" in detail.name:
                detail.data.materials.append(vegetation_mat)
        
        # 设置平滑着色
        all_objects = ([terrain] + geo_layers + survey_markers + 
                      deform_zones + crossing_markers + terrain_details)
        
        for obj in all_objects:
            if obj.type == 'MESH':
                self.set_smooth_shading(obj)
        
        # 选择所有对象准备导出（除了隐藏的切割器）
        bpy.ops.object.select_all(action='DESELECT')
        export_objects = (all_objects + contour_lines + [point_cloud])
        
        for obj in export_objects:
            if obj and not obj.hide_get():
                obj.select_set(True)
        
        # 导出GLB
        if self.export_glb(export_path, selected_only=True):
            print(f"地理环境与地形模型已导出到: {export_path}")
        else:
            print("导出失败!")
        
        return terrain


def main():
    """主函数"""
    generator = GeoTerrainGenerator()
    generator.generate_model()


if __name__ == "__main__":
    main()
