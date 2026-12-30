O=/home/claude/ai_english_academy/public/scene3d/cafe; mkdir -p $O; G=gt/node_modules/.bin/gltf-transform
# `gltf-transform sparse` işlatilmaydi: kvantlangan mimika siljişlarini nolga aylantirib qöyadi (lab va qovoq qotib qoladi)
# props: joylaşuv kvantlanmaydi — kvantlaş tugunga masştab qöşadi, sahna esa buyumlarni özi siljitadi
for m in boy waiter props room; do pt='*'; [ $m = props ] && pt='{NORMAL,TANGENT,TEXCOORD_*}'; ($G weld out/$m.glb out/_$m.1.glb && $G quantize out/_$m.1.glb out/_$m.2.glb --quantize-position 14 --quantize-normal 10 --quantize-texcoord 14 --quantize-weight 8 --pattern "$pt" && cp out/_$m.2.glb $O/$m.glb) >/dev/null 2>$m.gt.log & done; wait
v/bin/python - "$O" <<'P'
import sys,os,numpy as np; from PIL import Image; O=sys.argv[1]
import mats,human as H; exec(open('cfg.py').read())
def W(src,dst,size=None,q=82):
    i=Image.open(src) if isinstance(src,str) else src; i=i.convert('RGBA' if 'A' in i.mode else 'RGB')
    if size: i=i.resize((size,size) if np.isscalar(size) else size,Image.LANCZOS)
    i.save(f'{O}/{dst}.webp',quality=q,method=6)
def used(w):  # terining faqat körinadigan qismi (yuz, böyin, qöl) saytga çiqadi, qolgani böyab taşlanadi
    import json,struct; from PIL import ImageDraw,ImageFilter
    b=open(f'out/{w}.glb','rb').read(); l=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+l]); B=b[28+l:]
    def A(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; t={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]; k={'SCALAR':1,'VEC2':2}[a['type']]; return np.frombuffer(B,t,a['count']*k,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
    m=Image.new('L',(1024,1024)); d=ImageDraw.Draw(m)
    for q in j['meshes']:
        if q['name'].split('.')[0] in('head','hands'):
            for p in q['primitives']:
                uv=A(p['attributes']['TEXCOORD_0'])*1024
                for t in A(p['indices']).reshape(-1,3): d.polygon([tuple(uv[i]) for i in t],fill=255)
    return m.filter(ImageFilter.MaxFilter(15))
for w in CFG:
    i=Image.open(f'tx/{w}_skin.png').convert('RGB').resize((1024,1024),Image.LANCZOS); m=used(w); c=tuple(int(v) for v in np.array(i)[np.array(m)>0].mean(0)); Image.composite(i,Image.new('RGB',i.size,c),m).save(f'tx/{w}_skin_used.png')
for w in CFG:
    W(f'tx/{w}_skin_used.png',f'{w}_skin',1024)
    for n,s in (('eye',256),('hair',512),('brow',256),('lash',256),('teeth',256),('shirt',512)): W(f'tx/{w}_{n}.png',f'{w}_{n}',s)
for n,s in (('ikat',1024),('trim',(512,128)),('sash',(512,256)),('apron',256),('vest',512),('doppi',768),('china',(1024,512)),('non',512),('soup',512),('apple',512),('menu',(512,724))): W(f'tx/{n}.png',n,s)
for n,s in (('doppi_n',512),('non_n',512),('weave_n',256),('pore_n',256)): W(f'tx/{n}.png',n,s,90)
W(H.A+'textures/outfit_male_casualsuit01_normal.jpg','shirt_n',512,88)
def enc(a,s): x=np.clip(a/s,0,1); x=np.where(x<=.0031308,x*12.92,1.055*x**(1/2.4)-.055); return Image.fromarray((x*255+.5).astype(np.uint8))
SC=3.0
def fix(a,n):
    if n!='cloth': return a
    from scipy.ndimage import gaussian_filter as g, binary_dilation as d  # idiş osti va ağdarilgan burma qop-qora çiqadi — atrofdagi yoruğlikdan töldiriladi
    bad=d(a.max(2)<.02,iterations=6); w=(~bad).astype(np.float32); out=a.copy(); todo=bad.copy()
    for s in (6,20,60,200):
        k=g(w,s); v=np.stack([g(a[...,c]*w,s) for c in range(3)],-1)/np.maximum(k,1e-6)[...,None]; m=todo&(k>.05); out[m]=v[m]*.55; todo&=~m
    return out
for n,size,q in (('room',2048,84),('cloth',(2048,1024),84)):
    if os.path.exists(f'out/bk_{n}.npy'): a=fix(np.load(f'out/bk_{n}.npy'),n); W(enc(a,SC),n,size,q); W(enc(a,SC),n+'_s',tuple(int(v/2) for v in ((size,size) if np.isscalar(size) else size)),q)
P
for m in boy waiter props room; do gzip -9nf $O/$m.glb & done; wait
v/bin/python - "$O" <<'P'
import bpy,numpy as np,os,sys; from PIL import Image
im=bpy.data.images.load(os.path.abspath('out/view.hdr')); w,h=im.size; a=np.array(im.pixels[:],np.float32).reshape(h,w,4)[::-1,:,:3]; x=np.clip(a/3.0,0,1); x=np.where(x<=.0031308,x*12.92,1.055*x**(1/2.4)-.055); Image.fromarray((x*255+.5).astype(np.uint8)).save(sys.argv[1]+'/garden.webp',quality=80,method=6)
P
v/bin/python - "$O" <<'P'
import sys,bpy,numpy as np,os; O=sys.argv[1]
im=bpy.data.images.load(os.path.abspath('out/env.hdr')); w,h=im.size; a=np.array(im.pixels[:],np.float32).reshape(h,w,4); a=a.reshape(h//2,2,w//2,2,4).mean((1,3)); h,w=a.shape[:2]; a=np.roll(a,-w//4,1); a[...,:3]=np.minimum(a[...,:3],30); lum=a[...,:3]@np.array([.2126,.7152,.0722]); a[...,:3]=a[...,:3]*.55+lum[...,None]*.45  # xona juda sariq — teri tabiiy qolsin
n=bpy.data.images.new('e',w,h,float_buffer=True); n.pixels.foreach_set(a.ravel()); n.file_format='HDR'; n.filepath_raw=O+'/env.hdr'; n.save(); print('env mean',a[...,:3].mean((0,1)))
P
ls -la $O | awk '{print $5,$9}'; du -sh $O
