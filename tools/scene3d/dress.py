MO=H.morphs(P,c['eth'])
# --- skin
nb=np.arange(len(B))<13380
for nm,rg,mor in (('head',(B[:,2]>c['neckz'])&(np.abs(B[:,0])<.13)&np.isin(R,[0,1,2]),True),('hands',np.isin(R,[6])|(np.isin(R,[5])&(np.abs(B[:,0])>c['handx'])),False)):
    f,u=loops([4]*13378,H.BA['faceVerts'],H.BA['faceUVs'],rg&nb)
    uv=H.BA['uvs'].reshape(-1,2)[u]; mm={k:H.toB(Q) for k,Q in MO.items()} if mor else None
    V,f,W,mm=compact(B,f,BW,mm); add(nm,lbs(V,W),f,W,uv,morph={k:lbs(q,W) for k,q in mm.items()} if mm else None)
# --- eyes, teeth, brows, lashes, hair, shirt
def proxy(kind,name,morph,sel=None,force=None,mod=None):
    V,m,a=H.fit(kind,P); V=H.toB(V); W=red(H.fitW(a)); 
    if force: W=[[(force(v) if callable(force) else force,1.0)] for v in V]
    keep=sel(V) if sel else None
    f,u=loops(a['faceSizes'],a['faceVerts'],a['faceUVs'],keep)
    mm={k:H.toB(H.fit(kind,Q)[0]) for k,Q in MO.items()} if morph else None
    if mod: V=mod(V)
    V,f,W,mm=compact(V,f,W,mm); uv=a['uvs'].reshape(-1,2)[u]
    return add(name,lbs(V,W),f,W,uv,morph={k:lbs(q,W) for k,q in mm.items()} if mm else None)
proxy('eyes_high-poly','eyes',False,force=lambda v:'eye.L' if v[0]>0 else 'eye.R')
proxy('teeth_teeth_base','teeth',True); proxy('tongue_tongue01','tongue',True)
proxy('eyebrows_'+c['brow'],'brows',True); proxy('eyelashes_eyelashes01','lashes',True)
proxy('hair_'+c['hair'],'hair',False,force='head')
def shmod(V):
    V=V.copy(); 
    if boy: # chopon ostida: sal torroq
        a=V.copy(); 
    r=np.abs(V[:,0])<c['garment'].get('armx',.2); N_=V-np.c_[np.zeros(len(V)),np.full(len(V),-.01),V[:,2]]; L=np.linalg.norm(N_,axis=1,keepdims=True); k=(V[:,2]<c['neckz']+.02)
    V[k]-=(N_/np.maximum(L,.02))[k]*c.get('shin',.004); return V
proxy('outfit_male_casualsuit01','shirt',False,sel=lambda V:V[:,2]>c['shirtz'],mod=shmod)
# --- robe / waistcoat
animate(); col=collider()
g=c['garment']; V,rest,F,W,mi=garment('robe',g); bpy.data.objects.remove(col)
uv=[]; sx=g.get('armx',.15)
for f in F:
    ctr=rest[f].mean(0); arm=abs(ctr[0])>sx
    for i in f:
        v=rest[i]
        if arm: # yeng: qöl öqi böylab
            t,a=armuv(v,g); ac=armuv(rest[f].mean(0),g)[1]
            while a-ac>math.pi: a-=2*math.pi
            while a-ac<-math.pi: a+=2*math.pi
            uv.append((a*.055/.36+.31,-t/.36))
        else:
            back=ctr[1]>.0
            uv.append(((v[0]+(.0 if not back else .5))/.36,v[2]/.36))
# köylak ustki kiyimdan çiqib qolmasin
from mathutils.bvhtree import BVHTree
bv=BVHTree.FromPolygons([tuple(v) for v in V],F); so_=bpy.data.objects['shirt']
for _ in range(2):
    for v in so_.data.vertices:
        p,n,fi,ds=bv.find_nearest(v.co,.06)
        if p is None: continue
        e=v.co-p; k=e.dot(n)
        if k>-.006 and (e-n*k).length<.004: v.co=p-n*.007
# qalinlik: içki qatlam
ob=add('robe',V,F,W,uv,mi,2)
so=ob.modifiers.new('so','SOLIDIFY'); so.thickness=.004; so.offset=1
bpy.context.view_layer.objects.active=ob; bpy.ops.object.modifier_move_to_index(modifier='so',index=0); bpy.ops.object.modifier_apply(modifier='so')
# --- belboğ (faqat bola)
def ring(z,h,grow,n=72):
    Vr=np.array([v for v in V if abs(v[2]-z)<.02 and abs(v[0])<g.get('armx',.15)]); cx=(Vr.min(0)+Vr.max(0))/2; a=np.arctan2(Vr[:,1]-cx[1],Vr[:,0]-cx[0]); r=np.hypot(Vr[:,0]-cx[0],Vr[:,1]-cx[1])
    th=np.linspace(-math.pi,math.pi,n,endpoint=False); rr=np.array([max([r[k] for k in range(len(r)) if abs((a[k]-t+math.pi)%(2*math.pi)-math.pi)<.16] or [np.median(r)]) for t in th])
    for _ in range(6): rr=(np.roll(rr,1)+2*rr+np.roll(rr,-1))/4
    vs=[];fs=[];uu=[]; m=9
    for j in range(m):
        s=j/(m-1); b=math.sin(math.pi*s)**.4
        for k,t in enumerate(th):
            fold=.0016*math.sin(s*22+math.sin(t*2)*1.6)
            q=rr[k]+grow*b+fold; vs.append((cx[0]+q*math.cos(t),cx[1]+q*math.sin(t),z+(s-.5)*h+.003*math.sin(t*3+1)))
    for j in range(m-1):
        for k in range(n):
            k2=(k+1)%n; fs.append((j*n+k,j*n+k2,(j+1)*n+k2,(j+1)*n+k)); uu+=[(k/n*6,j/m*.6),((k+1)/n*6,j/m*.6),((k+1)/n*6,(j+1)/m*.6),(k/n*6,(j+1)/m*.6)]
    return vs,fs,uu,cx,rr
if boy:
    z=g['waist']+.012; vs,fs,uu,cx,rr=ring(z,.05,.009); fy=cx[1]-rr[len(rr)//4]
    add('sash',vs,fs,[[('spine04',1.0)]]*len(vs),uu)
else: # peşband
    z=.13; vs,fs,uu,cx,rr=ring(z,.05,.007); n=72; th=np.linspace(-math.pi,math.pi,n,endpoint=False); rr=np.maximum(rr,np.median(rr)); base=len(vs); m=14
    for j in range(m):
        s=j/(m-1); 
        for k,t in enumerate(th): q=rr[k]+.012+.055*s**.8+.010*s*math.sin(t*9+1.3*math.sin(t*2)); vs.append((cx[0]+q*math.cos(t),cx[1]+q*math.sin(t),z-.42*s))
    for j in range(m-1):
        for k in range(n): k2=(k+1)%n; a=base+j*n; fs.append((a+n+k,a+n+k2,a+k2,a+k)); uu+=[(k/n*6,-(j+1)*.09),((k+1)/n*6,-(j+1)*.09),((k+1)/n*6,-j*.09),(k/n*6,-j*.09)]
    add('sash',vs,fs,[[('spine05',1.0)]]*len(vs),uu)
# --- döppi
hv=np.array([v.co for v in bpy.data.objects['hair'].data.vertices]); Mh=M['head']; inv=np.linalg.inv(Mh); hr=(np.c_[hv,np.ones(len(hv))]@inv.T)[:,:3]
d=c['doppi']; top=B[(R==0)&nb][:,2].max(); hb=B[(R==0)&nb]; zc=top-d['down']; sl=hb[abs(hb[:,2]-zc)<.012]
cx=np.array([0,(sl[:,1].min()+sl[:,1].max())/2]); ry=(sl[:,1].max()-sl[:,1].min())/2+d['grow']; rx=(sl[:,0].max()-sl[:,0].min())/2+d['grow']
n=96;prof=[(0,0,1),(.004,.0,1.012),(.02,.02,1.015),(.045,.05,1.0),(.8,.06,.965)] # placeholder
rows=[];vs=[];fs=[];uu=[]
hgt=d['h']
P_=[(1.00,0.0,0),(1.02,.03,.02),(1.02,.30,.25),(.985,.62,.5),(.93,.86,.68),(.84,1.0,.78),(.62,1.075,.87),(.36,1.12,.94),(.0,1.15,1.0)]
# yumşoq profil: Catmull-Rom
pr=[]
for i in range(len(P_)-1):
    p0,p1,p2,p3=P_[max(i-1,0)],P_[i],P_[i+1],P_[min(i+2,len(P_)-1)]
    for s in (0,.33,.67): pr.append([.5*((2*p1[k])+(-p0[k]+p2[k])*s+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*s*s+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*s**3) for k in range(3)])
pr.append(list(P_[-1])); m=len(pr)
tilt=Matrix.Rotation(math.radians(d['tilt'][0]),4,'Y')@Matrix.Rotation(math.radians(d['tilt'][1]),4,'X')
for j,(rs,zs,uvv) in enumerate(pr):
    sq=np.interp(zs,[0,.4,1,1.15],[2.1,2.9,4.0,4.0])
    for k in range(n+1):
        t=2*math.pi*k/n+math.pi/4; cs,sn=math.cos(t),math.sin(t); q=(abs(cs)**sq+abs(sn)**sq)**(-1/sq); 
        rid=1+.012*zs*max(0,1-abs(((k/n*4)%1)-0)/.04 if (k/n*4)%1<.5 else 1-abs(((k/n*4)%1)-1)/.04) # qirra çoklari
        p=Vector((rx*rs*q*cs*rid,ry*rs*q*sn*rid,hgt*zs)); p=tilt@p; vs.append((p.x+cx[0],p.y+cx[1],p.z+zc)); 
for j in range(m-1):
    for k in range(n):
        a=j*(n+1)+k; fs.append((a,a+1,a+n+2,a+n+1)); uu+=[(k/n*4,pr[j][2]),((k+1)/n*4,pr[j][2]),((k+1)/n*4,pr[j+1][2]),(k/n*4,pr[j+1][2])]
W=[[('head',1.0)]]*len(vs); ob=add('doppi',lbs(vs,W),fs,W,uu); so=ob.modifiers.new('so','SOLIDIFY'); so.thickness=.004; so.offset=-1; bpy.context.view_layer.objects.active=ob; bpy.ops.object.modifier_move_to_index(modifier='so',index=0); bpy.ops.object.modifier_apply(modifier='so')
# soç: döppi ustidan çiqmasin
hob=bpy.data.objects['hair']; it=tilt.inverted()
for i,v in enumerate(hob.data.vertices):
    r=Vector(hr[i]); p=it@(r-Vector((cx[0],cx[1],zc)))
    if p.z>-.002:
        rr=math.hypot(p.x/rx,p.y/ry); mx=np.interp(p.z/hgt,[0,.6,.86,1.0],[.96,.93,.86,.7]); k=min(1,mx/max(rr,1e-6)); p=Vector((p.x*k,p.y*k,min(p.z,hgt*.92))); q=tilt@p; w=np.array([q.x+cx[0],q.y+cx[1],q.z+zc,1]); v.co=(Mh@w)[:3]
# --- yangi tinç holat = poza
sc.frame_set(1)
if ARM.animation_data: ARM.animation_data_clear()
for b in pb: b.rotation_quaternion,b.location=posed[b.name]
dg(); bpy.context.view_layer.objects.active=ARM; ARM.select_set(True); bpy.ops.object.mode_set(mode='POSE'); bpy.ops.pose.armature_apply(selected=False); bpy.ops.object.mode_set(mode='OBJECT')
os.makedirs('out',exist_ok=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(f'out/{who}.blend'))
print({o.name:(len(o.data.vertices),len(o.data.polygons)) for o in objs})
