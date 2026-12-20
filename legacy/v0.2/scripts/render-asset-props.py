import bpy, os, math
from mathutils import Vector
root=os.path.abspath("work/assets");out=os.path.abspath("work/renders")
def ancestor(o, pred):
    while o:
        if pred(o.name):return True
        o=o.parent
    return False
jobs=[
("low_poly_isometric_rooms.glb","kitchen",lambda o: ancestor(o,lambda n:n=="Room4"),(1,-1,.7)),
("neon_moon_bedroom.glb","bed",lambda o:ancestor(o,lambda n:n.startswith(("Bed","Mattress","Pillows","Sheet","Top Sheet","End Tables","Carpet","Moon"))),(1,-1,.6)),
("abandoned_farm__psx_environment.glb","tree",lambda o:ancestor(o,lambda n:n=="Tree"),(1,-1,.35)),
("technical_difficulties.glb","tvs",lambda o:True,(.3,-1,.2)),
("low_poly_isometric_rooms.glb","lounge",lambda o:ancestor(o,lambda n:n=="Room3"),(1,-1,.6)),
("neon_moon_bedroom.glb","moon",lambda o:ancestor(o,lambda n:n=="Moon"),(.2,-1,.15)),
("abandoned_farm__psx_environment.glb","chairs",lambda o:ancestor(o,lambda n:n.startswith(("table_trpark","chair_trpark"))),(1,-1,.6))
]
for file,name,pred,direction in jobs:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(root,file))
    scene=bpy.context.scene
    meshes=[o for o in scene.objects if o.type=='MESH' and pred(o)]
    if not meshes: print("NO MESH",name,flush=True);continue
    for o in scene.objects:
        if o.type=='MESH':o.hide_render=o not in meshes
    corners=[o.matrix_world@Vector(v) for o in meshes for v in o.bound_box]
    lo=Vector(tuple(min(v[i] for v in corners) for i in range(3)));hi=Vector(tuple(max(v[i] for v in corners) for i in range(3)))
    cen=(lo+hi)/2;dim=hi-lo
    camdata=bpy.data.cameras.new("Camera");cam=bpy.data.objects.new("Camera",camdata);scene.collection.objects.link(cam)
    cam.location=cen+Vector(direction).normalized()*max(dim)*2
    cam.rotation_euler=(cen-cam.location).to_track_quat('-Z','Y').to_euler();camdata.type='ORTHO'
    q=cam.rotation_euler.to_quaternion().inverted();coords=[q@(v-cen) for v in corners]
    camdata.ortho_scale=max(max(v.x for v in coords)-min(v.x for v in coords),(max(v.y for v in coords)-min(v.y for v in coords))*1.2)*1.06
    camdata.clip_end=max(100,max(dim)*10);scene.camera=cam
    scene.render.engine='BLENDER_WORKBENCH';sh=scene.display.shading;sh.light='STUDIO';sh.studio_light='paint.sl';sh.color_type='TEXTURE';sh.show_shadows=True;sh.show_cavity=True;sh.cavity_type='BOTH'
    scene.view_settings.view_transform='Standard';scene.view_settings.exposure=.8
    scene.render.film_transparent=True;scene.render.resolution_x=720;scene.render.resolution_y=600;scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.filepath=os.path.join(out,name+'.png')
    bpy.ops.render.render(write_still=True);print("DONE",name,len(meshes),flush=True)
