"""char.py <boy|waiter>  → out/<who>.blend : posed, dressed, skinned character (own frame, metres, facing -Y)."""
import sys,os,math,human as H,numpy as np,bpy,bmesh
from mathutils import Vector,Matrix,Quaternion
from scipy.spatial import cKDTree
bpy.ops.wm.read_factory_settings(use_empty=True)
who=sys.argv[1]; exec(open('cfg.py').read()); c=CFG[who]; boy=who=='boy'
P=H.body(c['age'],c['eth'],mods=c['mods'],**c['mac']); B=H.toB(P); R=H.BA['regions']
ARM=H.armature('rig',P)
# --- keep a compact skeleton
bpy.context.view_layer.objects.active=ARM; bpy.ops.object.mode_set(mode='EDIT')
E=ARM.data.edit_bones
for b in list(E):
    if b.name in H.KEEP and b.parent: b.parent=E[H.up(b.parent.name)]
for b in list(E):
    if b.name not in H.KEEP: E.remove(b)
bpy.ops.object.mode_set(mode='OBJECT')
def red(W):
    o=[]
    for ws in W:
        d={}
        for b,w in ws:
            n=H.up(H.NB[b]) if not isinstance(b,str) else b; d[n]=d.get(n,0)+w
        d=sorted(d.items(),key=lambda x:-x[1])[:4]; s=sum(x[1] for x in d) or 1
        o.append([(n,w/s) for n,w in d])
    return o
BW=red([H.baseW(i) for i in range(len(B))])
# --- pose
pb=ARM.pose.bones; dg=lambda: bpy.context.view_layer.update()
def aim(bone,ref,tgt,roll=0):
    """rotate `bone` so that (bone.head→ref.head) points at tgt"""
    b=pb[bone]; dg(); h=b.head.copy(); cur=(pb[ref].head if isinstance(ref,str) else b.tail)-h; q=cur.rotation_difference(Vector(tgt)-h)
    if roll: q=Quaternion((Vector(tgt)-h).normalized(),math.radians(roll))@q
    b.matrix=Matrix.Translation(h)@q.to_matrix().to_4x4()@Matrix.Translation(-h)@b.matrix; dg()
def rot(bone,ax,deg):
    b=pb[bone]; dg(); h=b.head.copy(); b.matrix=Matrix.Translation(h)@Matrix.Rotation(math.radians(deg),4,ax)@Matrix.Translation(-h)@b.matrix; dg()
def curl(s,amt,spread=0):
    for i in range(2,6):
        for j in (1,2,3):
            b=pb[f'finger{i}-{j}.{s}']; dg()
            # palm axis: across knuckles
            k=(pb[f'finger2-1.{s}'].head-pb[f'finger5-1.{s}'].head).normalized()
            rot(b.name,k,amt[j-1]*(1 if s=='L' else -1))
def pose():
    for s,sg in (('L',1),('R',-1)):
        q=c['pose'][s]
        aim(f'upperarm01.{s}',f'lowerarm01.{s}',q['elbow']); aim(f'lowerarm01.{s}',f'wrist.{s}',q['wrist'])
        aim(f'wrist.{s}',f'finger3-1.{s}',Vector(q['wrist'])+Vector(q['hand']),q.get('roll',0)); curl(s,q['curl'])
    for b,ax,d in c['pose'].get('rot',[]): rot(b,ax,d)
for b in pb: b.rotation_mode='QUATERNION'
if '--rest' not in sys.argv: pose()
dg(); final={b.name:b.matrix.copy() for b in pb}
restM={b.name:b.bone.matrix_local.copy() for b in pb}
M={n:np.array(final[n]@restM[n].inverted()) for n in final}
def lbs(V,W):
    V=np.asarray(V,float); out=np.zeros_like(V); h=np.c_[V,np.ones(len(V))]
    WM={n:None for n in M}
    for i,x in enumerate(W):
        for n,w in x:
            if WM[n] is None: WM[n]=np.zeros(len(V))
            WM[n][i]+=w
    for n in M:
        w=WM[n]
        if w is not None: out+=(h@M[n][:3].T)*w[:,None]
    return out
# --- animated collider + garment sim
objs=[]
def loc(b): b.keyframe_insert('rotation_quaternion',frame=bpy.context.scene.frame_current); b.keyframe_insert('location',frame=bpy.context.scene.frame_current)
sc=bpy.context.scene
posed={b.name:(b.rotation_quaternion.copy(),b.location.copy()) for b in pb}
def animate():
    sc.frame_set(1)
    for b in pb: b.rotation_quaternion=(1,0,0,0); b.location=(0,0,0); loc(b)
    sc.frame_set(30)
    for b in pb: b.rotation_quaternion,b.location=posed[b.name]; loc(b)
def torso(q):  # jilet qöl bilan tortilmaydi
    o={}
    for n,w in q.items():
        n2='spine01' if n[:-2] in('clavicle','shoulder01','upperarm01','upperarm02','lowerarm01') else n; o[n2]=o.get(n2,0)+w
    return o
def armuv(v,g):
    s=1. if v[0]>0 else -1.; J=[np.array([s*p[0],p[1],p[2]]) for p in (g['sh'],g['el'],g['wr'])]; best=None; acc=0
    for a,b in zip(J,J[1:]):
        d=b-a; L=np.linalg.norm(d); d/=L; t=(v-a)@d; tc=min(max(t,0),L) if a is not J[0] else min(t,L); 
        if a is J[1]: tc=max(t,0)
        q=v-a-d*tc; D=np.linalg.norm(q)
        if best is None or D<best[0]: best=(D,acc+tc)
        acc+=L
    d=(J[2]-J[0]); d/=np.linalg.norm(d); e=np.cross(d,[0,1,0]); e/=np.linalg.norm(e); h=np.cross(d,e)
    # burçak: eng yaqin nuqtadan
    t=best[1]; L1=np.linalg.norm(J[1]-J[0]); p=J[0]+(J[1]-J[0])/L1*t if t<L1 else J[1]+(J[2]-J[1])/np.linalg.norm(J[2]-J[1])*(t-L1)
    q=v-p; return t,math.atan2(q@e,q@h)
def garment(name,cfg):
    """robe/vest from body faces: offset, open front, cloth-simulate into pose. returns posed verts, rest verts, faces, weights, matidx"""
    keep=(np.isin(R,cfg['regions'])|(np.isin(R,[4])&(np.abs(B[:,0])<cfg.get('shx',0))))&(np.arange(len(B))<13380)&(B[:,2]>cfg['zmin'])
    N=np.zeros_like(B); fv=H.BA['faceVerts'].reshape(-1,4); F=[f for f in fv if keep[f].all()]
    allF=fv[(fv<13380).all(1)]; n=np.cross(B[allF[:,2]]-B[allF[:,0]],B[allF[:,3]]-B[allF[:,1]])
    for k in range(4): np.add.at(N,allF[:,k],n)
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    ax=np.abs(B[:,0]); off=np.interp(ax,cfg['offx'],cfg['off'])
    V=B+N*off[:,None]
    used=np.unique(np.array(F)); mp={v:i for i,v in enumerate(used)}
    V=V[used]; F=[[mp[i] for i in f] for f in F]
    # smooth away anatomy
    adj=[set() for _ in V]
    for f in F:
        for i in range(4): adj[f[i]].add(f[(i+1)%4]); adj[f[(i+1)%4]].add(f[i])
    cnt={}
    for f in F:
        for i in range(4): e=tuple(sorted((f[i],f[(i+1)%4]))); cnt[e]=cnt.get(e,0)+1
    bd={i for e,k in cnt.items() if k==1 for i in e}
    ba={}
    for (i,j),k in cnt.items():
        if k==1: ba.setdefault(i,[]).append(j); ba.setdefault(j,[]).append(i)
    for it in range(cfg.get('bsm',14)):
        Q=V.copy()
        for i,nn in ba.items(): Q[i]=(V[i]*2+V[nn].sum(0))/(2+len(nn))
        V=Q
    for it in range(cfg['smooth']*2):
        lam=.5 if it%2==0 else -.52
        A=np.array([V[list(a)].mean(0) for a in adj]); d=(A-V)*lam
        for i in bd: d[i]*=0
        V=V+d
    if cfg.get('push'):  # sleeves keep clear of the body
        V[:,2]+=0
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V],[],F); ob=bpy.data.objects.new(name,me); sc.collection.objects.link(ob)
    bm=bmesh.new(); bm.from_mesh(me)
    if cfg.get('side'):
        (xa,za),(xb,zb)=cfg['side']
        for sg in (1,-1):
            d=Vector((sg*(xb-xa),0,zb-za)).normalized(); nn=Vector((d.z,0,-d.x))*sg; nn=nn if nn.x*sg>0 else -nn
            bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=Vector((sg*xa,0,za)),plane_no=nn,clear_outer=True)
    # clean V-shaped front opening + parallel trim strip
    z0,w0,z1,w1=cfg['open']
    for sg in (1,-1):
        d=Vector((sg*(w1-w0),0,z1-z0)).normalized(); nn=Vector((d.z,0,-d.x))*sg
        for t,rm in ((0,True),(cfg['trim'],False)):
            geom=[f for f in bm.faces if f.calc_center_median().y<cfg['yfront'] and abs(f.calc_center_median().x)<.14 and f.calc_center_median().x*sg>-.02]
            es={e for f in geom for e in f.edges}; vs={v for f in geom for v in f.verts}
            bmesh.ops.bisect_plane(bm,geom=list(vs)+list(es)+geom,plane_co=Vector((sg*(w0+t),0,z0)),plane_no=nn)
        dele=[f for f in bm.faces if f.calc_center_median().y<cfg['yfront'] and (f.calc_center_median()-Vector((sg*w0,0,z0))).dot(nn)<0 and f.calc_center_median().x*sg>-1e-4]
        bmesh.ops.delete(bm,geom=dele,context='FACES')
    bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
    bm.to_mesh(me); bm.free()
    m=ob.modifiers.new('s','SUBSURF'); m.levels=1; m.subdivision_type='SIMPLE' if False else 'CATMULL_CLARK'; bpy.context.view_layer.objects.active=ob; ob.select_set(True); bpy.ops.object.modifier_apply(modifier='s')
    V=np.array([v.co for v in me.vertices]); body=np.where((np.arange(len(B))<13380)&np.isin(R,cfg['regions']+[1]))[0]
    dd,ii=cKDTree(B[body]).query(V,k=4); W=[]
    for d,i in zip(dd,ii):
        q={}
        for x,k in zip(1/(d+1e-4),i):
            for n,w in BW[body[k]]: q[n]=q.get(n,0)+w*x
        q=q if cfg.get('sim',True) else torso(q); s=sum(q.values()); W.append(sorted(((n,w/s) for n,w in q.items()),key=lambda x:-x[1])[:4])
    H.skin(ob,W,ARM)
    # trim material index
    mi=[]
    for p in me.polygons:
        q=p.center; t=0
        if q.y<cfg['yfront']:
            sg=1 if q.x>0 else -1; d=Vector((sg*(w1-w0),0,z1-z0)).normalized(); nn=Vector((d.z,0,-d.x))*sg
            if (q-Vector((sg*w0,0,z0))).dot(nn)<cfg['trim']: t=1
        if abs(q.x)>cfg.get('armx',9) and armuv(np.array(q),cfg)[0]>cfg['cuff']: t=1
        if q.z<cfg['zmin']+.02: t=1
        mi.append(t)
    rest=V.copy()
    if cfg.get('sim',True):
        g=ob.vertex_groups.new(name='pin')
        for i,v in enumerate(V):
            w=0
            if v[2]>cfg['pinz']: w=min(1,(v[2]-cfg['pinz'])/.03)
            if v[2]<cfg.get('waist',-9)+.02: w=max(w,1)
            if w: g.add([i],w,'REPLACE')
        cl=ob.modifiers.new('cloth','CLOTH'); s=cl.settings; s.quality=8; s.mass=.25; s.tension_stiffness=s.compression_stiffness=25; s.shear_stiffness=8; s.bending_stiffness=cfg.get('bend',.6); s.vertex_group_mass='pin'; s.air_damping=2
        cl.collision_settings.distance_min=.004; cl.collision_settings.collision_quality=4; cl.point_cache.frame_end=62
        s.use_pressure=False
        for f in range(1,63): sc.frame_set(f)
        ev=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); V=np.array([v.co for v in ev.data.vertices])
        ob.modifiers.remove(cl)
    else: V=lbs(V,W)
    faces=[list(p.vertices) for p in me.polygons]; bpy.data.objects.remove(ob)
    return V,rest,faces,W,mi
# collider: body slightly inflated
def collider():
    me=H.mesh('col',B,4,H.BA['faceVerts'],keep=(np.arange(len(B))<13380)&np.isin(R,[1,2,3,4,5]))
    H.skin(me,BW,ARM); d=me.modifiers.new('d','DISPLACE'); d.strength=.007; d.mid_level=0; col=me.modifiers.new('c','COLLISION'); me.collision.thickness_outer=.004; me.collision.cloth_friction=15; return me
def add(name,V,faces,W,uv=None,mi=None,mats=1,morph=None):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V],[],faces); 
    if uv is not None: L=me.uv_layers.new(name='UVMap'); L.data.foreach_set('uv',np.asarray(uv,np.float32).ravel())
    for k in range(mats): me.materials.append(bpy.data.materials.get(f'{name}{k or ""}') or bpy.data.materials.new(f'{name}{k or ""}'))
    if mi is not None: me.polygons.foreach_set('material_index',mi)
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.update()
    ob=bpy.data.objects.new(name,me); sc.collection.objects.link(ob)
    if morph:
        ob.shape_key_add(name='Basis')
        for n,Q in morph.items():
            k=ob.shape_key_add(name=n); k.value=0; k.data.foreach_set('co',np.asarray(Q,np.float32).ravel())
    H.skin(ob,W,ARM); objs.append(ob); return ob
def loops(sizes,fv,fuv,keep):
    faces=[];u=[];p=0
    for n in map(int,sizes):
        f,g=fv[p:p+n],fuv[p:p+n]; p+=n
        if keep is not None and not keep[f].all(): continue
        q=[];r=[]
        for i,j in zip(f,g):
            if int(i) not in q: q.append(int(i)); r.append(int(j))
        if len(q)>2: faces.append(q); u+=r
    return faces,u
def compact(V,faces,W,morph=None):
    us=sorted({i for f in faces for i in f}); mp={v:i for i,v in enumerate(us)}
    return V[us],[[mp[i] for i in f] for f in faces],[W[i] for i in us],({k:v[us] for k,v in morph.items()} if morph else None)
exec(open('dress.py').read())
