import bpy,os,numpy as np,human as H
from PIL import Image
T=H.A+'textures/'
def pmul(src,mul,out,gray=False,size=None,lift=1):
    im=Image.open(src); im=im.convert('RGBA') if im.mode in('RGBA','P','LA') or 'transparency' in im.info else im; a=im.getchannel('A') if im.mode=='RGBA' else None; x=np.asarray(im.convert('RGB'),float)
    if gray: x=np.repeat(x.mean(-1,keepdims=True),3,-1)
    x=np.clip(x*np.array(mul)*lift,0,255).astype(np.uint8); o=Image.fromarray(x)
    if a: o.putalpha(a)
    if size: o=o.resize(size,Image.LANCZOS)
    o.save(out)
def maps(who,c):
    d=f'tx/{who}_'
    pmul(T+c['skin'],c['skinmul'],d+'skin.png'); pmul(T+c['eye'],(1,1,1),d+'eye.png'); pmul(T+f"hair_{c['hair']}.png",c['hairmul'],d+'hair.png'); pmul(T+f"eyebrows_{c['brow']}.png",(.12,.09,.08),d+'brow.png'); pmul(T+'eyelashes_eyelashes01.png',(.08,.07,.07),d+'lash.png'); pmul(T+'teeth_teeth_base.png',(1.0,.97,.92),d+'teeth.png')
    pmul(T+'outfit_male_casualsuit01_dye.jpg',(1,.99,.96),d+'shirt.png',True,None,c.get('shirtlift',1.0))
    boy=who=='boy'
    return {'head':(d+'skin.png',.48,'tx/pore_n.png',30,0,.3),'hands':(d+'skin.png',.5,'tx/pore_n.png',30,0,.3),'eyes':(d+'eye.png',.06,None,1,1,0),'teeth':(d+'teeth.png',.25,None,1,0,0),'tongue':(d+'teeth.png',.4,None,1,0,0),'brows':(d+'brow.png',.8,None,1,1,0),'lashes':(d+'lash.png',.8,None,1,1,0),'hair':(d+'hair.png',.42,None,1,1,0),'shirt':(d+'shirt.png',.8,T+'outfit_male_casualsuit01_normal.jpg',1,0,0),
     'robe':('tx/ikat.png' if boy else 'tx/vest.png',.42 if boy else .75,'tx/weave_n.png',24,0,0),'robe1':('tx/trim.png' if boy else 'tx/ikat.png',.6,'tx/weave_n.png',24,0,0),'sash':('tx/sash.png' if boy else 'tx/apron.png',.55,'tx/weave_n.png',8,0,0),'doppi':('tx/doppi.png' if boy else 'tx/doppi.png',.7,'tx/doppi_n.png',1,0,0)}
def apply(who,c,get=lambda n:bpy.data.materials.get(n)):
    for n,(t,r,nm,rep,al,sss) in maps(who,c).items():
        m=get(n)
        if not m: continue
        nt=m.node_tree;b=nt.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=r
        x=nt.nodes.new('ShaderNodeTexImage');x.image=bpy.data.images.load(os.path.abspath(t));nt.links.new(x.outputs[0],b.inputs['Base Color'])
        if al and Image.open(t).mode=='RGBA': nt.links.new(x.outputs[1],b.inputs['Alpha'])
        if nm:
            y=nt.nodes.new('ShaderNodeTexImage');y.image=bpy.data.images.load(os.path.abspath(nm));y.image.colorspace_settings.name='Non-Color';k=nt.nodes.new('ShaderNodeNormalMap');k.inputs[0].default_value=.6;nt.links.new(y.outputs[0],k.inputs[1]);nt.links.new(k.outputs[0],b.inputs['Normal'])
            u=nt.nodes.new('ShaderNodeUVMap');mp=nt.nodes.new('ShaderNodeMapping');mp.inputs[3].default_value=(rep,rep,1);nt.links.new(u.outputs[0],mp.inputs[0]);nt.links.new(mp.outputs[0],y.inputs[0])
        if sss: b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=(1,.3,.15);b.inputs['Subsurface Scale'].default_value=.006
