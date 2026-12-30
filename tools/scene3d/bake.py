import json
part=sys.argv[2]; O=bpy.data.objects
def sel(obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active=obs[0]
for n in ('cup','soup'): O[n].hide_render=True
hid=[o for o in room if o.name.split('.')[0] in ('ceil','wf','wr','beam','leg')]; vis=[o for o in room if o not in hid]
for o in vis:  # modifikator va masştab
    sel([o]); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
for o in vis:  # naysimon qismlar normallari taşqariga (veb orqa yuzani çizmaydi)
    if o.name.split('.')[0] in ('st','chair','rod','ch'): b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(o.data); b.free()
sel(vis); bpy.ops.object.join(); R=bpy.context.view_layer.objects.active; R.name='room'; R.data.name='room'
bm=bmesh.new(); bm.from_mesh(R.data)  # kamera hech qaçon körmaydigan yuzalar
bmesh.ops.delete(bm,geom=[f for f in bm.faces if (f.calc_center_median().y<-1.2) or (f.normal.z<-.9 and f.calc_center_median().z<.05) or (f.normal.y>.75 and f.calc_center_median().y>BY-.06) or f.calc_center_median().x<WL-.2],context='FACES'); bm.to_mesh(R.data); bm.free()
lm=R.data.uv_layers.new(name='LM'); R.data.uv_layers.active=lm; sel([R]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.0016,area_weight=0); bpy.ops.object.mode_set(mode='OBJECT')
def bake(o,n,w,h,spp):
    img=bpy.data.images.new(n,w,h,float_buffer=True)
    for m in o.data.materials:
        t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=img; m.node_tree.nodes.active=t
    sc.cycles.samples=spp; b=sc.render.bake; b.margin=6; b.use_pass_glossy=False; b.use_pass_transmission=False; b.use_pass_direct=b.use_pass_indirect=b.use_pass_diffuse=b.use_pass_emit=True
    sel([o]); bpy.ops.object.bake(type='COMBINED'); a=np.array(img.pixels[:],np.float32).reshape(h,w,4)[::-1,:,:3]; np.save(f'out/bk_{n}.npy',a); print('baked',n,np.percentile(a,[50,90,99,99.9]))
if part=='room': bake(R,'room',int(os.environ.get('SZ','2048')),int(os.environ.get('SZ','2048')),int(os.environ.get('SP','64')))
if part=='cloth': bake(cloth,'cloth',2048,1024,int(os.environ.get('SP','96')))
if part=='env':
    for obs in CHAR.values():
        for o in obs: o.hide_render=True
    for o in PR.values(): o.hide_render=True
    cam.location=(.0,.05,1.22); cam.rotation_euler=(pi/2,0,0); cam.data.type='PANO'; cam.data.panorama_type='EQUIRECTANGULAR'; sc.render.resolution_x=512; sc.render.resolution_y=256; sc.render.resolution_percentage=100; sc.cycles.samples=256
    sc.render.image_settings.media_type='IMAGE' if hasattr(sc.render.image_settings,'media_type') else None; sc.render.image_settings.file_format='HDR'; sc.render.filepath=AB('out/env.hdr'); bpy.ops.render.render(write_still=True)
if part=='glb':
    for m in list(R.data.uv_layers): 
        if m.name!='LM': R.data.uv_layers.remove(m)
    R.data.materials.clear()
    def exp(n,obs):
        sel(obs); bpy.ops.export_scene.gltf(filepath=AB(f'out/{n}.glb'),use_selection=True,export_yup=True,export_animations=False,export_materials='EXPORT',export_image_format='NONE',export_morph_normal=False,export_apply=False,export_skins=True,export_all_influences=False,export_def_bones=False)
    exp('room',[R,cloth])
    s=PR['menu']; sel([s]); bpy.ops.object.modifier_apply(modifier='s'); exp('props',list(PR.values()))
    for w,obs in CHAR.items():
        for o in obs:
            k=o.name.split('_')[-1]; r={'robe':.45,'doppi':.45}.get(k)
            if r: d=o.modifiers.new('d','DECIMATE'); d.ratio=r; sel([o]); bpy.ops.object.modifier_move_to_index(modifier='d',index=0); bpy.ops.object.modifier_apply(modifier='d')
        exp(w,obs)
    print({o.name:sum(len(p.vertices)-2 for p in o.data.polygons) for o in bpy.data.objects if o.type=='MESH' and (o in (R,cloth) or o in PR.values() or any(o in q for q in CHAR.values()))})

if part=='view':  # deraza ortidagi bog' (HDRI)
    for o in bpy.data.objects:
        if o.type in('MESH','LIGHT'): o.hide_render=True
    cam.location=(0,-2.3,1.44); cam.rotation_euler=(pi/2,0,0); cam.data.type='PERSP'; cam.data.dof.use_dof=False; cam.data.shift_y=cam.data.shift_x=0; cam.data.sensor_fit='HORIZONTAL'; cam.data.angle=math.radians(90); sc.render.film_transparent=False; sc.render.resolution_x=1024; sc.render.resolution_y=512; sc.render.resolution_percentage=100; sc.cycles.samples=64
    sc.render.image_settings.media_type='IMAGE' if hasattr(sc.render.image_settings,'media_type') else None; sc.render.image_settings.file_format='HDR'; sc.render.filepath=AB('out/view.hdr'); bpy.ops.render.render(write_still=True)
