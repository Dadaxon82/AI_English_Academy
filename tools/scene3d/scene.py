"""Sahna: xona + dasturxon + buyumlar + qahramonlar. scene.py preview|bake"""
import sys,os,math,bpy,bmesh,numpy as np
from mathutils import Vector,Matrix
exec(open('cfg.py').read()); mode=sys.argv[1]; AB=os.path.abspath; pi=math.pi
REPO='/home/claude/ai_english_academy/public/textures/world/'
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
import mats
def link(o,c=None): sc.collection.objects.link(o); return o
def M(n,col=(.8,.8,.8),tex=None,rough=.6,metal=0,nor=None,ns=.6,rep=None,noise=0,emit=None,trans=0,ior=1.45,alpha=1):
    m=bpy.data.materials.new(n); nt=m.node_tree; b=nt.nodes['Principled BSDF']; I=b.inputs; I['Base Color'].default_value=(*col,1); I['Roughness'].default_value=rough; I['Metallic'].default_value=metal; I['Transmission Weight'].default_value=trans; I['IOR'].default_value=ior
    def img(p,nc=False):
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(AB(p) if p[0]!='/' else p,check_existing=True)
        if nc: t.image.colorspace_settings.name='Non-Color'
        if rep: u=nt.nodes.new('ShaderNodeUVMap'); u.uv_map='UVMap'; mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs[3].default_value=(*rep,1); nt.links.new(u.outputs[0],mp.inputs[0]); nt.links.new(mp.outputs[0],t.inputs[0])
        return t
    if tex: nt.links.new(img(tex).outputs[0],I['Base Color'])
    if nor: k=nt.nodes.new('ShaderNodeNormalMap'); k.uv_map='UVMap'; k.inputs[0].default_value=ns; nt.links.new(img(nor,True).outputs[0],k.inputs[1]); nt.links.new(k.outputs[0],I['Normal'])
    if noise:
        z=nt.nodes.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=7; z.inputs['Detail'].default_value=9; bp=nt.nodes.new('ShaderNodeBump'); bp.inputs[0].default_value=noise; bp.inputs[1].default_value=.02; nt.links.new(z.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],I['Normal'])
        rm=nt.nodes.new('ShaderNodeMix'); rm.data_type='RGBA'; rm.inputs[6].default_value=(*[c*.86 for c in col],1); rm.inputs[7].default_value=(*[min(1,c*1.06) for c in col],1); nt.links.new(z.outputs[0],rm.inputs[0]); nt.links.new(rm.outputs[2],I['Base Color'])
    if emit: I['Emission Color'].default_value=(*emit[0],1); I['Emission Strength'].default_value=emit[1]
    return m
def box(n,x0,x1,y0,y1,z0,z1,mat,uvs=1.0,bev=0):
    bm=bmesh.new(); r=bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts: v.co=Vector(((x0+x1)/2+v.co.x*(x1-x0),(y0+y1)/2+v.co.y*(y1-y0),(z0+z1)/2+v.co.z*(z1-z0)))
    if bev: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=2,affect='EDGES')
    L=bm.loops.layers.uv.new('UVMap'); bm.normal_update()
    for f in bm.faces:
        a=max(range(3),key=lambda i:abs(f.normal[i])); u,v=[(1,2),(0,2),(0,1)][a]
        for l in f.loops: l[L].uv=(l.vert.co[u]*uvs,l.vert.co[v]*uvs)
    me=bpy.data.meshes.new(n); bm.to_mesh(me); me.materials.append(mat); return link(bpy.data.objects.new(n,me))
def smooth_profile(P,k=4):
    out=[]
    for i in range(len(P)-1):
        p=[np.array(P[max(i-1,0)]),np.array(P[i]),np.array(P[i+1]),np.array(P[min(i+2,len(P)-1)])]
        for s in np.arange(k)/k: out.append(.5*(2*p[1]+(p[2]-p[0])*s+(2*p[0]-5*p[1]+4*p[2]-p[3])*s*s+(3*p[1]-p[0]-3*p[2]+p[3])*s**3))
    out.append(np.array(P[-1])); return out
def lathe(n,P,mat,seg=40,sm=4,fn=None,planar=None):
    P=smooth_profile(P,sm) if sm>1 else [np.array(p) for p in P]; ln=np.r_[0,np.cumsum([np.linalg.norm(b-a) for a,b in zip(P,P[1:])])]; ln/=ln[-1]
    vs=[];fs=[];uv=[]
    for j,(r,z) in enumerate(P):
        for i in range(seg+1):
            t=2*pi*i/seg; q=(max(r,0)*math.cos(t),max(r,0)*math.sin(t),z); vs.append(fn(q,t,ln[j]) if fn else q)
    for j in range(len(P)-1):
        for i in range(seg):
            a=j*(seg+1)+i; f=(a,a+1,a+seg+2,a+seg+1); fs.append(f)
            for v in f:
                q=vs[v]; uv.append((q[0]/planar/2+.5,q[1]/planar/2+.5) if planar else ((v%(seg+1))/seg,ln[v//(seg+1)]))
    me=bpy.data.meshes.new(n); me.from_pydata(vs,[],fs); L=me.uv_layers.new(name='UVMap'); L.data.foreach_set('uv',np.array(uv,np.float32).ravel()); me.materials.append(mat); me.polygons.foreach_set('use_smooth',[True]*len(fs)); 
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=1e-5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); bm.to_mesh(me); bm.free()
    return link(bpy.data.objects.new(n,me))
def tube(n,pts,rad,mat,seg=14,k=6,flat=1):
    pts=smooth_profile(pts,k); R=smooth_profile([(r,0) for r in rad],k*(len(pts)//k)//max(1,len(rad)-1)) ; m=len(pts); rr=np.interp(np.linspace(0,1,m),np.linspace(0,1,len(R)),[q[0] for q in R]); vs=[];fs=[];uv=[]; up=Vector((0,1,0))
    for j,p in enumerate(pts):
        d=Vector(pts[min(j+1,m-1)]-pts[max(j-1,0)]).normalized(); s=d.cross(up).normalized(); 
        for i in range(seg): t=2*pi*i/seg; vs.append(tuple(Vector(p)+s*math.cos(t)*rr[j]+up*math.sin(t)*rr[j]*flat))
    for j in range(m-1):
        for i in range(seg): a=j*seg+i;b=j*seg+(i+1)%seg; fs.append((a,b,b+seg,a+seg)); uv+=[(i/seg*.1,.9),((i+1)/seg*.1,.9),((i+1)/seg*.1,.93),(i/seg*.1,.93)]
    fs.append(tuple(range(seg))[::-1]); uv+=[(.01,.9)]*seg; fs.append(tuple(range((m-1)*seg,m*seg))); uv+=[(.01,.9)]*seg
    me=bpy.data.meshes.new(n); me.from_pydata(vs,[],fs); L=me.uv_layers.new(name='UVMap'); L.data.foreach_set('uv',np.array(uv,np.float32).ravel()); me.materials.append(mat); me.polygons.foreach_set('use_smooth',[True]*len(fs)); return link(bpy.data.objects.new(n,me))
def join(n,obs,loc=(0,0,0),rz=0):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.join(); o=obs[0]; o.name=n; o.data.name=n; o.location=loc; o.rotation_euler[2]=rz; return o
# ================= xona =================
plaster=M('plaster',(.80,.70,.55),rough=.95,noise=.5); plaster2=M('plaster2',(.42,.24,.16),rough=.95,noise=.5); wood=M('wood',tex=REPO+'planks_diff.webp',nor=REPO+'planks_nor.webp',rough=.55); dark=M('dark',(.16,.075,.035),rough=.5,noise=.35); china=M('china',tex='tx/china.png',rough=.12); suz=M('suz',tex='tx/suzani.png',rough=.95); white=M('white',(.86,.85,.80),rough=.2)
room=[]
room.append(box('floor',-2.3,2.4,-3.2,2.5,-.05,0,wood,.55))
WL=-2.2; WY=(-1.05,1.25); WZ=(.72,2.65)   # chap devor, katta deraza
for a in ((-3.2,WY[0],0,3),(WY[1],2.5,0,3),(WY[0],WY[1],0,WZ[0]),(WY[0],WY[1],WZ[1],3)): room.append(box('wl',WL-.22,WL,*a,plaster))
for y in np.linspace(WY[0],WY[1],5): room.append(box('mul',WL-.13,WL-.07,y-.022,y+.022,WZ[0],WZ[1],dark,bev=.005))
for z in (WZ[0],1.75,WZ[1]): room.append(box('mul',WL-.13,WL-.07,WY[0],WY[1],z-.022,z+.022,dark,bev=.005))
room.append(box('sill',WL-.16,WL+.1,WY[0]-.08,WY[1]+.08,WZ[0]-.05,WZ[0]-.015,dark,bev=.008))
BY=2.0; AX=(-1.62,-.72); AZ=(.95,2.05)  # orqa devor, ravoqli deraza
def wallhole():
    bm=bmesh.new(); L=bm.loops.layers.uv.new('UVMap'); out=[(-2.2,0),(2.3,0),(2.3,3),(-2.2,3)]; cx=(AX[0]+AX[1])/2; w=(AX[1]-AX[0])/2; arch=[(AX[0],AZ[0]),(AX[1],AZ[0])]+[(cx+w*math.cos(t)*(1),AZ[1]+ .34*math.sin(t)**1.0*(1+.25*(1-abs(math.cos(t))))) for t in np.linspace(0,pi,17)]
    def loop(p,y): v=[bm.verts.new((a,y,b)) for a,b in p]; return v,[bm.edges.new((v[i],v[(i+1)%len(v)])) for i in range(len(v))]
    v1,e1=loop(out,BY); v2,e2=loop(arch,BY); bmesh.ops.triangle_fill(bm,use_beauty=True,edges=e1+e2,normal=(0,-1,0)); v3,_=loop(arch,BY+.24)
    for i in range(len(v2)): bm.faces.new((v2[i],v2[(i+1)%len(v2)],v3[(i+1)%len(v2)],v3[i]))
    cxm=Vector((cx,BY,1.5))
    for f in [f for f in bm.faces if all(abs(v.co.y-BY)<1e-6 for v in f.verts) and all(v in v2 for v in f.verts)]: bm.faces.remove(f)
    me=bpy.data.meshes.new('wb'); bm.to_mesh(me); me.materials.append(plaster); return link(bpy.data.objects.new('wb',me)),arch
wb,arch=wallhole(); room.append(wb)
room.append(tube('af',[(a,BY-.0,b) for a,b in arch[1:]]+[(arch[0][0],BY,arch[0][1])],[.028]*3,dark,seg=8,k=2)); room.append(box('as',AX[0]-.07,AX[1]+.07,BY-.09,BY+.2,AZ[0]-.05,AZ[0],dark,bev=.008))
room.append(box('am',(AX[0]+AX[1])/2-.014,(AX[0]+AX[1])/2+.014,BY+.1,BY+.14,AZ[0],AZ[1]+.42,dark)); room.append(box('am2',AX[0],AX[1],BY+.1,BY+.14,1.62,1.648,dark))
room.append(box('wr',2.3,2.5,-3.2,2.5,0,3,plaster)); room.append(box('ceil',-2.4,2.5,-3.2,2.5,3,3.1,plaster)); room.append(box('wf',-2.4,2.5,-3.4,-3.2,0,3,plaster))
room.append(box('dado',-2.19,2.29,BY-.018,BY+.0,0,.86,plaster2)); room.append(box('rail',-2.19,2.29,BY-.04,BY,.86,.905,dark,bev=.006))
for y in (.0,1.05): room.append(box('beam',-2.2,2.3,y-.08,y+.08,2.78,3,dark))
# so'zana + tokçalar
bm=bmesh.new(); L=bm.loops.layers.uv.new('UVMap'); N=24; g=[[bm.verts.new((-.34+.80*i/N,BY-.03+.012*math.sin(i*1.05)*(1-j/8*.7),1.06+1.1*j/8)) for i in range(N+1)] for j in range(9)]
for j in range(8):
    for i in range(N):
        f=bm.faces.new((g[j][i],g[j][i+1],g[j+1][i+1],g[j+1][i])); f.smooth=True
        for l,(a,b) in zip(f.loops,((i,j),(i+1,j),(i+1,j+1),(i,j+1))): l[L].uv=(a/N,b/8)
me=bpy.data.meshes.new('suz'); bm.to_mesh(me); me.materials.append(suz); room.append(link(bpy.data.objects.new('suz',me))); room.append(tube('rod',[(-.42,BY-.05,2.18),(.05,BY-.05,2.18),(.54,BY-.05,2.18)],[.014]*2,dark,seg=8))
bowlP=lambda s:[(0,.012*s),(.03*s,.0),(.034*s,.0),(.034*s,.010*s),(.052*s,.022*s),(.072*s,.050*s),(.080*s,.078*s),(.0775*s,.078*s),(.069*s,.050*s),(.048*s,.026*s),(0,.018*s)]
potP=lambda s:[(0,0),(.044*s,0),(.046*s,.006*s),(.062*s,.02*s),(.080*s,.052*s),(.076*s,.086*s),(.052*s,.112*s),(.036*s,.122*s),(.036*s,.128*s)]
lidP=lambda s:[(.040*s,.126*s),(.041*s,.131*s),(.030*s,.142*s),(.012*s,.150*s),(.007*s,.156*s),(.013*s,.166*s),(.009*s,.176*s),(0,.178*s)]
def teapot(n,s,mat):
    return [lathe(n,potP(s),mat),lathe(n,lidP(s),mat,seg=28),tube(n,[(.070*s,0,.046*s),(.104*s,0,.066*s),(.118*s,0,.100*s),(.140*s,0,.124*s)],[.019*s,.013*s,.009*s,.0085*s],mat),tube(n,[(-.050*s,0,.108*s),(-.096*s,0,.116*s),(-.116*s,0,.078*s),(-.092*s,0,.040*s),(-.074*s,0,.036*s)],[.0075*s]*3,mat,flat=1.3)]
for k,z in enumerate((1.18,1.62,2.06)):
    room.append(box('sh',.78,2.12,BY-.27,BY,z-.03,z,dark,bev=.005))
    for q in (.9,2.0): room.append(box('br',q-.015,q+.015,BY-.22,BY,z-.13,z-.03,dark))
    r=np.random.RandomState(k+2); x=.90
    while x<2.05:
        t=r.randint(0,3); s=r.uniform(.95,1.25); mt=china if r.rand()<.72 else white
        if t==0: o=teapot('st',s,mt); [setattr(q,'location',(x+.09,BY-.14,z)) or setattr(q,'rotation_euler',(0,0,r.uniform(-1,1))) for q in o]; room+=o; x+=.30
        elif t==1:
            for h in range(r.randint(2,4)): o=lathe('sb',bowlP(s),mt,seg=24,sm=2); o.location=(x+.05,BY-.14,z+h*.03*s); room.append(o)
            x+=.20
        else: o=lathe('pl',[(0,.02),(.06,.0),(.09,.006),(.135,.022),(.14,.026),(.13,.025),(.085,.014),(0,.012)],mt,seg=32,sm=2,planar=.14); o.rotation_euler=(pi/2-.2,0,0); o.location=(x+.13,BY-.03,z+.14); room.append(o); x+=.32
# stul suyanchig'i
CH=[]
for dx in (-.20,.20): CH.append(tube('ch',[(dx,0,.0),(dx,.01,.5),(dx*1.02,.05,1.03)],[.02,.021,.016],dark,seg=10))
for z,y in ((1.0,.05),(.90,.042),(.80,.036)): CH.append(tube('ch',[(-.2,y,z),(0,y+.035,z+.012),(.2,y,z)],[.022]*2 if z==1.0 else [.015]*2,dark,seg=10,flat=.6))
CH.append(box('cs',-.21,.21,-.36,.02,.43,.47,dark,bev=.01)); ch=join('chair',CH,(-.46,.74,0),math.radians(18)); room.append(ch)
# ================= dasturxon =================
TX,TY,TZ=.98,.37,.75
tb=box('tb',-TX,TX,-TY,TY,TZ-.04,TZ,dark,bev=.012); tb.modifiers.new('c','COLLISION'); tb.collision.thickness_outer=.004; tb.collision.cloth_friction=30
nx,ny=132,64; cw,chh=1.98*1.28,1.10*1.28
if os.path.exists('out/clothsim.npy') and '--sim' not in sys.argv: CV=np.load('out/clothsim.npy')
else: CV=np.array([((i/nx-.5)*cw,(j/ny-.5)*chh+.0,TZ+.012) for j in range(ny+1) for i in range(nx+1)])
me=bpy.data.meshes.new('cloth'); F=[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)]; me.from_pydata([tuple(v) for v in CV],[],F); L=me.uv_layers.new(name='UVMap'); L.data.foreach_set('uv',np.array([(( v%(nx+1))/nx,(v//(nx+1))/ny) for f in F for v in f],np.float32).ravel()); me.polygons.foreach_set('use_smooth',[True]*len(F)); me.materials.append(M('linen',tex='tx/cloth.png',rough=.9)); cloth=link(bpy.data.objects.new('cloth',me))
if '--sim' in sys.argv:
    c=cloth.modifiers.new('c','CLOTH'); s=c.settings; s.quality=7; s.mass=.35; s.bending_stiffness=.9; s.tension_stiffness=s.compression_stiffness=30; s.air_damping=3; c.collision_settings.distance_min=.004; c.collision_settings.use_self_collision=False; c.point_cache.frame_end=70
    for f in range(1,71): sc.frame_set(f)
    ev=cloth.evaluated_get(bpy.context.evaluated_depsgraph_get()); np.save('out/clothsim.npy',np.array([v.co for v in ev.data.vertices])); cloth.modifiers.remove(c); print('sim ok'); sys.exit()
tb.modifiers.clear()
room+=[box('leg',x-.03,x+.03,y-.03,y+.03,0,TZ-.04,dark) for x in(-TX+.08,TX-.08) for y in(-TY+.06,TY-.06)]
T0=TZ+.006
# ================= buyumlar =================
brass=M('brass',(.83,.60,.24),rough=.22,metal=1); nonm=M('non',tex='tx/non.png',nor='tx/non_n.png',rough=.62,ns=.8); applem=M('apple',tex='tx/apple.png',rough=.22); menum=M('menu',tex='tx/menu.png',rough=.6); soupm=M('soup',tex='tx/soup.png',rough=.08); team=M('tea',(.42,.17,.02),rough=.02); steel=M('steel',(.80,.80,.80),rough=.16,metal=1); glassm=M('glass',(1,1,1),rough=.0,trans=1,ior=1.3); waterm=M('water',(.93,.97,1),rough=0,trans=1,ior=1.33); chinai=M('chinaIn',(.88,.88,.85),rough=.1); leafm=M('stem',(.12,.07,.03),rough=.7)
PR={}
PR['teapot']=join('teapot',teapot('tp',1.15,china),(.30,-.06,T0),math.radians(200))
def cupobj(n,s):
    out=lathe(n,[(0,.004*s),(.030*s,0),(.034*s,0),(.034*s,.010*s),(.052*s,.022*s),(.072*s,.050*s),(.080*s,.078*s),(.0788*s,.0795*s)],china); inn=lathe(n,[(.0788*s,.0795*s),(.0775*s,.078*s),(.069*s,.050*s),(.048*s,.026*s),(0,.018*s)],chinai); return [out,inn]
PR['cup']=join('cup',cupobj('cup',.60)+[lathe('t',[(0,.034),(.0415,.034)],team,sm=1)],(-.245,-.10,T0))
PR['soup']=join('soup',cupobj('soup',1.12)+[lathe('s',[(0,.069),(.081,.069)],soupm,sm=1,planar=.081)],(-.50,-.14,T0))
nonP=[(0,.0),(.11,.0),(.128,.012),(.130,.028),(.112,.042),(.088,.036),(.066,.020),(.03,.017),(0,.017)]
wob=lambda q,t,l:(q[0]*(1+.02*math.sin(3*t+1)),q[1]*(1+.025*math.sin(2*t)),q[2]*(1+.10*math.sin(4*t+.5)*(l>.35)))
n1=lathe('n1',nonP,nonm,seg=56,fn=wob,planar=.135); n2=lathe('n2',nonP,nonm,seg=56,fn=wob,planar=.135); n1.location=(0,0,.014); n2.location=(.045,.035,.046); n2.rotation_euler=(.10,-.16,1.2)
for o in (n1,n2): o.select_set(True)
pl=lathe('lagan',[(0,.004),(.08,.0),(.085,.0),(.13,.010),(.165,.022),(.168,.025),(.16,.024),(.12,.014),(0,.010)],china,seg=56,planar=.17)
for o in (n1,n2): bpy.context.view_layer.objects.active=o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.transform_apply()
PR['bread']=join('bread',[n1,n2],(.02,-.11,T0)); pl.location=(.02,-.11,T0); PR['plate']=pl; pl.name='plate'
appP=[(0,.012),(.012,.004),(.024,.0),(.036,.012),(.041,.036),(.036,.060),(.022,.072),(.010,.068),(0,.060)]
A=[]
for i,(x,y,z,s,rx) in enumerate(((-.045,.02,.022,1,.2),(.048,.012,.022,.96,-.25),(0,-.05,.022,1.02,.3),(.004,.002,.078,.95,.15))):
    a=lathe('a',appP,applem,seg=28,sm=3); st=tube('st',[(0,0,.058),(.002,0,.072),(.007,0,.086)],[.0016]*2,leafm,seg=6); 
    for o in (a,st): o.scale=(s,)*3; o.rotation_euler=(rx,.1*i,i*1.7); o.location=(x,y,z); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.transform_apply()
    A+=[a,st]
A.append(lathe('ab',[(0,.010),(.045,0),(.05,0),(.05,.008),(.09,.030),(.112,.062),(.115,.064),(.108,.062),(.085,.036),(0,.018)],china,seg=44)); PR['apple']=join('apple',A,(.56,-.17,T0))
PR['samovar']=join('samovar',[lathe('sm',[(0,0),(.085,0),(.088,.012),(.06,.022),(.045,.04),(.05,.06),(.085,.085),(.112,.13),(.12,.19),(.116,.25),(.10,.275),(.104,.285),(.085,.297),(.06,.31),(.045,.33),(.047,.345),(.052,.35),(.036,.352),(.034,.37),(.058,.384),(.06,.39),(0,.392)],brass,seg=48),
  tube('tap',[(0,-.105,.115),(0,-.14,.112),(0,-.165,.104),(0,-.168,.085)],[.011,.010,.009,.009],brass,seg=10),tube('key',[(-.022,-.145,.142),(0,-.145,.146),(.022,-.145,.142)],[.005]*2,brass,seg=8),tube('kk',[(0,-.145,.112),(0,-.145,.128),(0,-.145,.144)],[.006]*2,brass,seg=8)]+
  [tube('h',[(s*.105,0,.235),(s*.150,0,.245),(s*.156,0,.205),(s*.116,0,.185)],[.007]*3,brass,seg=10) for s in(-1,1)],(.80,.12,T0),math.radians(-24))
PR['water']=join('water',[lathe('g',[(0,.0),(.028,.0),(.0315,.004),(.037,.11),(.0365,.111),(.0345,.108),(.0295,.010),(0,.009)],glassm,seg=36,sm=2),lathe('w',[(0,.0098),(.0292,.0105),(.0328,.080),(.0325,.0805),(0,.080)],waterm,seg=36,sm=1)],(.40,-.24,T0))
PR['spoon']=join('spoon',[lathe('sp',[(0,-.006),(.012,-.004),(.019,.002),(.0195,.003),(.012,-.002),(0,-.004)],steel,seg=24,sm=2,fn=lambda q,t,l:(q[0]*1.45,q[1],q[2]+.008)),tube('hd',[(.026,0,.0095),(.05,0,.014),(.10,0,.012),(.155,0,.006)],[.003,.0026,.0028,.005],steel,seg=8,flat=1.5)],(-.35,-.21,T0),math.radians(-62))
bm=bmesh.new(); L=bm.loops.layers.uv.new('UVMap'); w,h=.075,.205
for s,(u0,u1) in ((-1,(0,1)),(1,(1,0))):
    v=[bm.verts.new((x*w,s*(.055 if z==0 else .002),z*h)) for x,z in ((-1,0),(1,0),(1,1),(-1,1))]; f=bm.faces.new(v if s<0 else v[::-1]); uv=[(0,0),(1,0),(1,1),(0,1)] if s<0 else [(1,1),(0,1),(0,0),(1,0)]
    for l,q in zip(f.loops,uv): l[L].uv=q
me=bpy.data.meshes.new('menu'); bm.to_mesh(me); me.materials.append(menum); PR['menu']=link(bpy.data.objects.new('menu',me)); PR['menu'].location=(-.80,-.10,T0); PR['menu'].rotation_euler[2]=math.radians(24); s=PR['menu'].modifiers.new('s','SOLIDIFY'); s.thickness=.0022
# ================= qahramonlar =================
CHAR={}
for who,loc,rz,scl in (('boy',(-.44,.53,.712),26,1.12),('waiter',(.47,.74,.8185),-34,1)):
    before=set(bpy.data.objects)
    with bpy.data.libraries.load(AB(f'out/{who}.blend')) as (a,b): b.objects=a.objects
    obs=[o for o in b.objects if o]; 
    for o in obs: link(o)
    rig=next(o for o in obs if o.type=='ARMATURE'); rig.location=loc; rig.scale=(scl,)*3; rig.rotation_euler=(0,0,math.radians(rz)); rig.name=who
    cm={}
    for o in obs:
        if o.type=='MESH':
            base=o.name.split('.')[0]; 
            for i,m in enumerate(o.data.materials): k=base+('1' if i else ''); m.name=f'{who}_{k}'; cm[k]=m
            o.name=f'{who}_{base}'
    mats.apply(who,CFG[who],cm.get); CHAR[who]=obs
# ================= yorug'lik =================
SUNV=Vector((-1,-.45,.40)).normalized(); s=bpy.data.lights.new('sun','SUN'); s.energy=9; s.color=(1,.80,.55); s.angle=.012; so=link(bpy.data.objects.new('sun',s)); so.rotation_euler=SUNV.to_track_quat('Z','Y').to_euler()
wd=bpy.data.worlds.new('w'); sc.world=wd; nt=wd.node_tree; bg=nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground'); e=nt.nodes.new('ShaderNodeTexEnvironment'); e.image=bpy.data.images.load(AB('tx/park.exr')); px=np.array(e.image.pixels[:],np.float32).reshape(-1,4); px[:,:3]=np.maximum(px[:,:3],0); mx=px[:,:3].max(1,keepdims=True);  # faylda köki -1876 bölgan piksel bor
px[:,:3]=np.where(mx>1.0,np.minimum(mx,1.5)*np.array([1,.965,.91],np.float32),px[:,:3]); g=bpy.data.images.new('sky',*e.image.size,float_buffer=True,alpha=False); g.colorspace_settings.name='Linear Rec.709'; g.pixels.foreach_set(px.ravel()); g.pack(); e.image=g; tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs[2].default_value[2]=math.radians(float(os.environ.get('HR','70'))); nt.links.new(tc.outputs[0],mp.inputs[0]); nt.links.new(mp.outputs[0],e.inputs[0]); nt.links.new(e.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=2.6
wo=nt.nodes.get('World Output') or nt.nodes.new('ShaderNodeOutputWorld'); nt.links.new(bg.outputs[0],wo.inputs[0])
# deraza nur portali + yumşoq old yoruğlik (kamera tomondagi eşik)
def area(p,t,e,sx,sy,col): l=bpy.data.lights.new('a','AREA'); l.energy=e; l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.color=col; o=link(bpy.data.objects.new('a',l)); o.location=p; o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler(); return o
area((WL+.03,.1,1.7),(0,.1,1.3),38,2.2,1.9,(.88,.94,1)).visible_camera=False; area((1.0,-2.9,2.2),(0,.4,1.1),45,1.8,1.4,(1,.90,.78))
sc.render.engine='CYCLES'; sc.cycles.use_denoising=True; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.cycles.max_bounces=8
cam=link(bpy.data.objects.new('cam',bpy.data.cameras.new('cam'))); sc.camera=cam; cam.location=(0,-2.1,1.42); cam.rotation_euler=(Vector((.0,.3,1.13))-cam.location).to_track_quat('-Z','Y').to_euler(); cam.data.sensor_width=36; cam.data.lens=33
if mode=='preview':
    sc.cycles.samples=int(os.environ.get('SP','48')); sc.render.resolution_x=1280; sc.render.resolution_y=800; sc.render.resolution_percentage=int(os.environ.get('RP','75'))
    for q in ('boy','waiter'):
        for n in ('head','teeth','tongue','brows','lashes'):
            k=bpy.data.objects[f'{q}_{n}'].data.shape_keys.key_blocks['smile']; k.value=.7
    sc.render.filepath=AB('p.png'); bpy.ops.render.render(write_still=True)
else: exec(open('bake.py').read())
