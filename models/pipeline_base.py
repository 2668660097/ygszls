"""
基础管道架构模型生成器
对应数据：管道基础与设计属性模块、管道非结构化数据分析模块

功能：作为整个场景的骨架，展示管道的材质、管径、壁厚等静态属性
交互：点击模型弹出"设计属性面板"（展示PDF图纸、材质证书）
"""

import bpy
import bmesh
from mathutils import Vector
import os
import sys

# 动态添加models目录到Python路径
current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.append(current_dir)

# 确保能找到base_utils模块
try:
    from base_utils import ModelGenerator
except ImportError as e:
    print(f"导入错误: {e}")
    print(f"当前目录: {current_dir}")
    print(f"Python路径: {sys.path}")
    # 如果仍然无法导入，则内联定义基础类
    print("使用内联基础类定义...")
    
    class ModelGenerator:
        """简化的模型生成器基类"""
        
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


class PipelineBaseGenerator(ModelGenerator):
    """基础管道架构模型生成器"""
    
    def __init__(self):
        super().__init__("PipelineBase")
        
    def create_pipeline_segment(self, length=10, diameter=0.6, wall_thickness=0.05, segments=64):
        """创建管道段"""
        self.clear_scene()
        
        # 主管道 - 外壁
        outer_pipe = self.create_cylinder(
            radius=diameter/2, 
            depth=length, 
            location=(0, 0, 0),
            segments=segments
        )
        outer_pipe.name = "Pipeline_Outer"
        outer_pipe.rotation_euler = (0, 1.5708, 0)  # 沿X轴方向
        
        # 主管道 - 内壁（用于显示壁厚）
        inner_pipe = self.create_cylinder(
            radius=(diameter/2 - wall_thickness), 
            depth=length + 0.1, 
            location=(0, 0, 0),
            segments=segments
        )
        inner_pipe.name = "Pipeline_Inner"
        inner_pipe.rotation_euler = (0, 1.5708, 0)
        
        # 布尔运算创建空心管道
        bool_modifier = outer_pipe.modifiers.new(name="Boolean", type='BOOLEAN')
        bool_modifier.operation = 'DIFFERENCE'
        bool_modifier.object = inner_pipe
        
        # 隐藏内管道
        inner_pipe.hide_set(True)
        
        return outer_pipe, inner_pipe
    
    def add_flanges(self, pipe_obj, flange_diameter=1.0, flange_thickness=0.15, positions=[-4.5, 4.5]):
        """添加法兰"""
        flanges = []
        
        for pos in positions:
            flange = self.create_cylinder(
                radius=flange_diameter/2,
                depth=flange_thickness,
                location=(pos, 0, 0)
            )
            flange.name = f"Flange_{len(flanges)+1}"
            flange.rotation_euler = (0, 1.5708, 0)
            
            # 创建螺栓孔
            self.add_bolt_holes(flange, flange_diameter)
            flanges.append(flange)
            
        return flanges
    
    def add_bolt_holes(self, flange_obj, diameter, bolt_count=8, bolt_diameter=0.06):
        """在法兰上添加螺栓孔"""
        import math
        
        bolt_circle_radius = (diameter/2) * 0.8
        
        for i in range(bolt_count):
            angle = (2 * math.pi * i) / bolt_count
            x_pos = flange_obj.location.x
            y_pos = bolt_circle_radius * math.cos(angle)
            z_pos = bolt_circle_radius * math.sin(angle)
            
            bolt_hole = self.create_cylinder(
                radius=bolt_diameter/2,
                depth=0.2,
                location=(x_pos, y_pos, z_pos)
            )
            bolt_hole.name = f"BoltHole_{i+1}"
            bolt_hole.rotation_euler = (0, 1.5708, 0)
            
            # 布尔运算创建孔
            bool_modifier = flange_obj.modifiers.new(name=f"BoltHole_{i+1}", type='BOOLEAN')
            bool_modifier.operation = 'DIFFERENCE'
            bool_modifier.object = bolt_hole
            
            # 隐藏孔对象
            bolt_hole.hide_set(True)
    
    def add_bolts(self, flanges, bolt_count=8, bolt_length=0.12):
        """添加螺栓"""
        import math
        bolts = []
        
        for flange in flanges:
            flange_diameter = flange.dimensions.y
            bolt_circle_radius = flange_diameter * 0.4
            
            for i in range(bolt_count):
                angle = (2 * math.pi * i) / bolt_count
                x_pos = flange.location.x
                y_pos = bolt_circle_radius * math.cos(angle)
                z_pos = bolt_circle_radius * math.sin(angle)
                
                # 螺栓头
                bolt_head = self.create_cylinder(
                    radius=0.04,
                    depth=0.03,
                    location=(x_pos - bolt_length/2 - 0.015, y_pos, z_pos)
                )
                bolt_head.rotation_euler = (0, 1.5708, 0)
                
                # 螺栓杆
                bolt_shaft = self.create_cylinder(
                    radius=0.025,
                    depth=bolt_length,
                    location=(x_pos, y_pos, z_pos)
                )
                bolt_shaft.rotation_euler = (0, 1.5708, 0)
                
                # 螺母
                nut = self.create_cylinder(
                    radius=0.035,
                    depth=0.02,
                    location=(x_pos + bolt_length/2 + 0.01, y_pos, z_pos)
                )
                nut.rotation_euler = (0, 1.5708, 0)
                
                bolts.extend([bolt_head, bolt_shaft, nut])
                
        return bolts
    
    def add_support_brackets(self, pipe_obj, bracket_count=3):
        """添加支撑支架"""
        brackets = []
        pipe_length = pipe_obj.dimensions.x
        spacing = pipe_length / (bracket_count + 1)
        
        for i in range(bracket_count):
            x_pos = -pipe_length/2 + spacing * (i + 1)
            
            # 支架底座
            base = self.create_cube(size=0.4, location=(x_pos, 0, -0.5))
            base.scale = (0.8, 1.5, 0.2)
            base.name = f"Bracket_Base_{i+1}"
            
            # 支架立柱
            pillar = self.create_cube(size=0.2, location=(x_pos, 0, -0.3))
            pillar.scale = (0.8, 0.3, 1.0)
            pillar.name = f"Bracket_Pillar_{i+1}"
            
            # 管道夹具
            clamp_1 = self.create_cylinder(
                radius=0.35,
                depth=0.15,
                location=(x_pos - 0.075, 0, 0)
            )
            clamp_1.rotation_euler = (0, 1.5708, 0)
            clamp_1.name = f"Bracket_Clamp1_{i+1}"
            
            clamp_2 = self.create_cylinder(
                radius=0.35,
                depth=0.15,
                location=(x_pos + 0.075, 0, 0)
            )
            clamp_2.rotation_euler = (0, 1.5708, 0)
            clamp_2.name = f"Bracket_Clamp2_{i+1}"
            
            brackets.extend([base, pillar, clamp_1, clamp_2])
            
        return brackets
    
    def create_materials(self):
        """创建材质"""
        # 钢管材质
        steel_mat = self.create_material(
            name="Steel_Pipeline",
            color=(0.4, 0.4, 0.45, 1.0),
            metallic=0.8,
            roughness=0.3
        )
        
        # 法兰材质
        flange_mat = self.create_material(
            name="Steel_Flange",
            color=(0.35, 0.35, 0.4, 1.0),
            metallic=0.9,
            roughness=0.2
        )
        
        # 螺栓材质
        bolt_mat = self.create_material(
            name="Steel_Bolt",
            color=(0.3, 0.3, 0.35, 1.0),
            metallic=0.95,
            roughness=0.1
        )
        
        # 支架材质
        bracket_mat = self.create_material(
            name="Steel_Bracket",
            color=(0.45, 0.4, 0.35, 1.0),
            metallic=0.7,
            roughness=0.4
        )
        
        return {
            'steel': steel_mat,
            'flange': flange_mat,
            'bolt': bolt_mat,
            'bracket': bracket_mat
        }
    
    def apply_materials(self, pipe_obj, flanges, bolts, brackets, materials):
        """应用材质"""
        # 主管道
        pipe_obj.data.materials.append(materials['steel'])
        
        # 法兰
        for flange in flanges:
            flange.data.materials.append(materials['flange'])
            
        # 螺栓
        for bolt in bolts:
            bolt.data.materials.append(materials['bolt'])
            
        # 支架
        for bracket in brackets:
            bracket.data.materials.append(materials['bracket'])
    
    def add_pipeline_markings(self, pipe_obj):
        """添加管道标识"""
        # 流向箭头
        arrow = bpy.ops.mesh.primitive_cone_add(
            radius1=0.1, 
            depth=0.3, 
            location=(2, 0, 0.4)
        )
        arrow_obj = bpy.context.active_object
        arrow_obj.name = "Flow_Arrow"
        arrow_obj.rotation_euler = (0, 1.5708, 0)
        
        # 管道标识牌
        sign = self.create_cube(size=0.8, location=(-3, 0, 0.6))
        sign.scale = (0.1, 1.2, 0.6)
        sign.name = "Pipeline_Sign"
        
        # 创建标识材质
        sign_mat = self.create_material(
            name="Pipeline_Sign",
            color=(1.0, 0.8, 0.0, 1.0),
            metallic=0.1,
            roughness=0.7
        )
        sign.data.materials.append(sign_mat)
        
        # 箭头材质
        arrow_mat = self.create_material(
            name="Flow_Arrow",
            color=(0.0, 0.8, 0.2, 1.0),
            metallic=0.2,
            roughness=0.6
        )
        arrow_obj.data.materials.append(arrow_mat)
        
        return [arrow_obj, sign]
    
    def generate_model(self, export_path="../output/pipeline_base.glb"):
        """生成完整的基础管道模型"""
        print("开始生成基础管道架构模型...")
        
        # 创建主管道
        pipe_obj, inner_pipe = self.create_pipeline_segment(
            length=10, 
            diameter=0.6, 
            wall_thickness=0.05
        )
        
        # 添加法兰
        flanges = self.add_flanges(pipe_obj)
        
        # 添加螺栓
        bolts = self.add_bolts(flanges)
        
        # 添加支架
        brackets = self.add_support_brackets(pipe_obj)
        
        # 添加标识
        markings = self.add_pipeline_markings(pipe_obj)
        
        # 创建并应用材质
        materials = self.create_materials()
        self.apply_materials(pipe_obj, flanges, bolts, brackets, materials)
        
        # 设置平滑着色
        all_objects = [pipe_obj] + flanges + bolts + brackets + markings
        for obj in all_objects:
            if obj.type == 'MESH':
                self.set_smooth_shading(obj)
                self.add_bevel_modifier(obj, width=0.01)
        
        # 选择所有对象准备导出
        bpy.ops.object.select_all(action='DESELECT')
        for obj in all_objects:
            obj.select_set(True)
        
        # 导出GLB
        if self.export_glb(export_path, selected_only=True):
            print(f"基础管道模型已导出到: {export_path}")
        else:
            print("导出失败!")
        
        return pipe_obj


def main():
    """主函数"""
    generator = PipelineBaseGenerator()
    generator.generate_model()


if __name__ == "__main__":
    main()
