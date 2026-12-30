"""MakeHuman (CC0) ma'lumotidan Blender'da odam yasash."""
import glob, os, json, numpy as np, bpy
from mathutils import Vector
from pack import load
A='pk/ara3d-data/package/assets/'
BM,BA=load(A+'base.pack')
CAT=json.load(open(A+'catalog.json'))
_t={}
def target(name):
    f=A+'web/targets/'+name.replace('/','_')+'.pack'
    if name.startswith('expression/units'): f=A+'web/targets/expression-units.pack'
    if f not in _t:
        if not os.path.exists(f): print('NO TARGET',f); return None
        _t[f]=load(f)
    m,a=_t[f]
    s,n,k=m['targets'][name]
    idx=np.cumsum(a['idx'][s:s+n].astype(np.int64))
    d=[]
    for ax in 'xyz':
        v=a[ax+'lo'][s:s+n].astype(np.int64)|(a[ax+'hi'][s:s+n].astype(np.int64)<<8)
        d.append((np.cumsum(v)&65535).astype(np.uint16).astype(np.int16))
    return idx,np.stack(d,1)*k
def apply(P,name,w):
    t=target(name)
    if t is None: return
    P[t[0]]+=t[1]*w
def bld(e):
    if e<.5:
        t=max(0,(e-.1875)*3.2); n=max(0,min(1,5.333*e)-t)
        return [('baby',max(0,1-e*5.333)),('child',n),('young',t)]
    t=max(0,e*2-1); return [('young',1-t),('old',t)]
def tri(e,a,b,c): return [(a,1-e*2),(b,e*2)] if e<.5 else [(b,2-e*2),(c,e*2-1)]
def body(age,eth,muscle=.5,weight=.5,height=.5,prop=.5,mods={}):
    P=BA['positions'].reshape(-1,3).astype(float).copy()
    for ag,r in bld(age):
        if r<1e-5: continue
        for e,o in eth.items(): apply(P,f'macrodetails/{e}-male-{ag}',o*r)
        for a,o in tri(muscle,'minmuscle','averagemuscle','maxmuscle'):
            for s,l in tri(weight,'minweight','averageweight','maxweight'):
                c=r*o*l
                if c<1e-5: continue
                apply(P,f'macrodetails/universal-male-{ag}-{a}-{s}',c)
                d=height*2-1; f=prop*2-1
                if d: apply(P,f"macrodetails/height/male-{ag}-{a}-{s}-{'min' if d<0 else 'max'}height",c*abs(d))
                if f: apply(P,f"macrodetails/proportions/male-{ag}-{a}-{s}-{'uncommon' if f<0 else 'ideal'}proportions",c*abs(f))
    for k,w in mods.items(): apply(P,k,w)
    return P
def fit(kind,P):
    m,a=load(A+'proxies/'+kind+'.pack')
    r=a['refs'].reshape(-1,3); w=a['weights'].reshape(-1,3); o=a['offsets'].reshape(-1,3)
    sc=np.array([abs(P[x][i]-P[y][i])/d for i,(x,y,d) in enumerate(m['scale'])]) if m.get('scale') else np.ones(3)
    return (P[r]*w[:,:,None]).sum(1)+o*sc,m,a
def toB(P): return np.stack([P[:,0],-P[:,2],P[:,1]],1)*.1
def mesh(name,V,sizes,fv,uvs=None,fuv=None,keep=None):
    faces=[];uvi=[];p=0
    if np.isscalar(sizes): sizes=[sizes]*(len(fv)//sizes)
    for n in map(int,sizes):
        f=fv[p:p+n]
        if keep is None or all(keep[i] for i in f):
            q=[];u=[]
            for i,j in zip(f,(fuv[p:p+n] if fuv is not None else f)):
                if int(i) not in q: q.append(int(i));u.append(int(j))
            if len(q)>2: faces.append(q);uvi+=u
        p+=n
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V],[],faces); 
    if uvs is not None:
        L=me.uv_layers.new(name='UVMap'); L.data.foreach_set('uv',uvs.reshape(-1,2)[uvi].astype(np.float32).ravel())
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.update()
    ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob); return ob
def armature(name,P):
    B=toB(P); arm=bpy.data.armatures.new(name); ob=bpy.data.objects.new(name,arm); bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active=ob; bpy.ops.object.mode_set(mode='EDIT')
    J=BM['joints']
    for b in BM['bones']:
        e=arm.edit_bones.new(b['name']); e.head=B[J[b['head']]].mean(0); e.tail=B[J[b['tail']]].mean(0)
        if (e.tail-e.head).length<1e-4: e.tail=e.head+Vector((0,0,.01))
    for b in BM['bones']:
        if b['parent']: arm.edit_bones[b['name']].parent=arm.edit_bones[b['parent']]
    bpy.ops.object.mode_set(mode='OBJECT'); return ob
NB=[b['name'] for b in BM['bones']]
def baseW(i): s,e=BA['wOff'][i],BA['wOff'][i+1]; return list(zip(BA['wBone'][s:e],BA['wVal'][s:e]))
def skin(ob,W,arm):
    g={}
    for i,ws in enumerate(W):
        for b,w in ws:
            if w<1e-4: continue
            n=NB[b] if not isinstance(b,str) else b
            if n not in g: g[n]=ob.vertex_groups.get(n) or ob.vertex_groups.new(name=n)
            g[n].add([i],float(w),'REPLACE')
    m=ob.modifiers.new('arm','ARMATURE'); m.object=arm; ob.parent=arm
def fitW(a):
    out=[]
    for r,w in zip(a['refs'].reshape(-1,3),a['weights'].reshape(-1,3)):
        d={}
        for i,k in zip(r,w):
            for b,v in baseW(i): d[b]=d.get(b,0)+v*max(k,0)
        s=sum(d.values()) or 1
        out.append([(b,v/s) for b,v in d.items()])
    return out
KEEP={'root','spine05','spine04','spine03','spine02','spine01','neck01','neck02','neck03','head','eye.L','eye.R'}|{f'{b}.{s}' for s in 'LR' for b in ['clavicle','shoulder01','upperarm01','upperarm02','lowerarm01','lowerarm02','wrist']+[f'finger{i}-{j}' for i in range(1,6) for j in (1,2,3)]}
PAR={b['name']:b['parent'] for b in BM['bones']}
def up(n):
    while n not in KEEP: n=PAR[n]
    return n
UNITS={'jawOpen':[('mouth-open',1)],'smile':[('mouth-corner-puller',1)],'smileOpen':[('mouth-corner-puller',.8),('mouth-part-later',.6),('mouth-open',.12)],
'blink':[('eye-left-closure',1),('eye-right-closure',1)],'browUp':[('eyebrows-left-up',1),('eyebrows-right-up',1),('eyebrows-left-inner-up',.5),('eyebrows-right-inner-up',.5)],
'browSad':[('eyebrows-left-inner-up',1),('eyebrows-right-inner-up',1),('mouth-depression',.4)],
'squint':[('eye-left-slit',.6),('eye-right-slit',.6)],
'v_E':[('mouth-open',.35),('mouth-retraction',.45),('mouth-upward-retraction',.15)],'v_O':[('mouth-open',.45),('mouth-pursing',.7),('mouth-protusion',.4)],
'v_U':[('mouth-pursing',.9),('mouth-protusion',.4),('mouth-open',.08)],'v_M':[('mouth-compression',.8),('mouth-pursing',.1)],'v_F':[('mouth-part-later',.35),('mouth-eversion',-.5),('mouth-open',.05)]}
def morphs(P,eth):
    out={}
    for n,us in UNITS.items():
        Q=P.copy()
        for u,w in us:
            for e,o in eth.items(): apply(Q,f'expression/units/{e}/{u}',w*o)
        out[n]=Q
    return out
