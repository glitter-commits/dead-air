import bpy, os, sys, math
from mathutils import Vector
root=os.path.abspath("work/assets")
out=os.path.abspath("work/renders")
os.makedirs(out,exist_ok=True)
models=[
("technical_difficulties.glb","control", (1,-1,.65)),
("modular_vintage_living_room_-_game_ready_pbr.glb","snack", (1,-1,.7)),
("neon_moon_bedroom.glb","sleep", (1,-1,.65)),
("abandoned_farm__psx_environment.glb","garden", (1,-1,.7)),
("abandoned_metro_station_-_backrooms_subway.glb","lobby", (1,-1,.6)),
("hypno_disco.glb","disco",(1,-1,.6))
]
for file, name, direction in models:
    try:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=os.path.join(root,file))
        scene=bpy.context.scene
        meshes=[o for o in scene.objects if o.type=='MESH']
        corners=[o.matrix_world@Vector(v) for o in meshes for v in o.bound_box]
        lo=Vector(tuple(min(v[i] for v in corners) for i in range(3)))
        hi=Vector(tuple(max(v[i] for v in corners) for i in range(3)))
        cen=(lo+hi)/2
        dim=hi-lo
        print("BOUNDS",name,lo,hi,flush=True)
        # Orthographic studio / set design view, framed exactly by mesh projections.
        dir=Vector(direction).normalized()
        camdata=bpy.data.cameras.new("Camera")
        cam=bpy.data.objects.new("Camera",camdata); scene.collection.objects.link(cam)
        cam.location=cen+dir*max(dim)*2
        cam.rotation_euler=(cen-cam.location).to_track_quat('-Z','Y').to_euler()
        camdata.type='ORTHO'
        q=cam.rotation_euler.to_quaternion().inverted()
        coords=[q@(v-cen) for v in corners]
        camdata.ortho_scale=max(max(v.x for v in coords)-min(v.x for v in coords),(max(v.y for v in coords)-min(v.y for v in coords))*1.5)*1.12
        camdata.clip_end=max(100,max(dim)*10)
        scene.camera=cam
        scene.render.engine='BLENDER_WORKBENCH'
        sh=scene.display.shading
        sh.light='STUDIO'; sh.studiolight_rotate_z=.5; sh.color_type='TEXTURE'; sh.show_shadows=True; sh.show_cavity=True; sh.cavity_type='BOTH'; sh.show_specular_highlight=True
        sh.background_type='WORLD'
        scene.world=bpy.data.worlds.new('Night');scene.world.color=(.025,.015,.045)
        scene.render.film_transparent=True
        scene.render.resolution_x=1080;scene.render.resolution_y=720;scene.render.resolution_percentage=100
        scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
        scene.render.filepath=os.path.join(out,name+'.png')
        bpy.ops.render.render(write_still=True)
        print("DONE",name,flush=True)
    except Exception as e: print("ERROR",name,repr(e),flush=True)
