"""Protsedura teksturalari: atlas, döppi naqşi, belbog', to'qima relyefi — hammasi shu yerda chiziladi."""
import numpy as np, os
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates
os.makedirs('tx',exist_ok=True); rs=np.random.RandomState(7)
def tn(h,w,s,seed):  # davriy shovqin
    r=np.random.RandomState(seed); return (lambda g:(g-g.mean())/g.std())(gaussian_filter(r.rand(h,w),s,mode='wrap'))
S=1024
def nrm(H,k):
    dx=(np.roll(H,-1,1)-np.roll(H,1,1))*k; dy=(np.roll(H,-1,0)-np.roll(H,1,0))*k; n=np.stack([-dx,dy,np.ones_like(H)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); return Image.fromarray(((n*.5+.5)*255).astype(np.uint8))
# --- ATLAS (ikat): vertikal «olov» romblar, tola bo'ylab chaplangan qirralar
C=dict(teal=(8,122,128),white=(240,232,214),gold=(236,172,30),mag=(176,28,84),org=(222,88,26),pur=(84,44,120),grn=(24,110,70),navy=(22,40,84))
y,x=np.mgrid[0:S,0:S]/S
warp=np.repeat(np.cumsum(rs.randn(1,S)*.004,1)-np.linspace(0,1,S)*0,S,0); warp=gaussian_filter(rs.randn(1,S),(0,1.2),mode='wrap')*.018+gaussian_filter(rs.randn(1,S),(0,9),mode='wrap')*.03
Y=(y+warp)%1
img=np.zeros((S,S,3))
cols=4; cw=1/cols; ci=(x*cols).astype(int); u=(x*cols)%1-.5
base=[C['teal'],C['gold'],C['mag'],C['gold']]; 
seqs=[[C['white'],C['org'],C['mag'],C['gold']],[C['white'],C['teal'],C['navy'],C['white']],[C['white'],C['gold'],C['teal'],C['org']],[C['white'],C['pur'],C['grn'],C['white']]]
for k in range(cols):
    m=ci==k; img[m]=base[k]
    off=[0,.25,.5,.75][k]; v=((Y+off)*2)%1-.5
    # alanga: pastga uchli tomchi-romb
    r=np.abs(u)*2.05/(1-.35*np.sin(v*np.pi*2))+np.abs(v)*2.1
    for lim,col in zip((.98,.76,.52,.26),seqs[k]):
        img[m&(r<lim)]=col
    v2=((Y+off+.25)*2)%1-.5; r2=np.abs(np.abs(u)-.5)*4.2+np.abs(v2)*3.2
    img[m&(r2<.75)]=C['white']; img[m&(r2<.42)]=seqs[k][1]
im=np.stack([gaussian_filter(img[...,i],(5,.6),mode='wrap') for i in range(3)],-1)
thread=1+.05*np.sin(x*S*np.pi/2)+.035*tn(S,S,(14,.5),3)
im=np.clip(im*thread[...,None],0,255); Image.fromarray(im.astype(np.uint8)).save('tx/ikat.png')
# jiyak (hoşiya)
g=np.zeros((128,512,3)); yy,xx=np.mgrid[0:128,0:512]; g[:]=(30,18,40); t=(xx%64)/64-.5; q=np.abs(t)*2+np.abs(yy/128-.5)*2
g[q<.8]=C['gold'];g[q<.5]=C['mag'];g[q<.22]=C['white']; g[(yy<10)|(yy>117)]=C['gold']; g*=1+.08*np.sin(yy*1.6)[...,None]; Image.fromarray(np.clip(g,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6)).save('tx/trim.png')
# belbog'
im=np.zeros((256,512,3)); yy,xx=np.mgrid[0:256,0:512]/256.; im[:]=(196,62,22); w=np.sin(yy*30+np.sin(xx*3)*2); im[w>.55]=(228,120,34); im[(w<-.8)]=(140,24,28); im*=(1+.06*tn(256,512,(1,6),5))[...,None]; Image.fromarray(np.clip(im,0,255).astype(np.uint8)).save('tx/sash.png')
# --- DÖPPI: bitta qirra (u 0..1), v: 0 chet → 1 tepa markaz
W,HH=1024,1024; A=Image.new('L',(W,HH),0); D=ImageDraw.Draw(A); Yp=lambda v:HH*(1-v)
import math
def curve(pts,w):
    D.line(pts,fill=255,width=w,joint='curve')
    for p in (pts[0],pts[-1]): D.ellipse([p[0]-w/2,p[1]-w/2,p[0]+w/2,p[1]+w/2],fill=255)
def almond(cx,cy,L,ang,sp=1):  # qalampir: uchi bukilgan bodom
    o=[];n=60
    for i in range(n+1):
        t=i/n*2*math.pi; r=1; X=math.sin(t)*.36*(1+.25*math.cos(t)); Yy=-math.cos(t)*.62; 
        if Yy<-.1: X+=sp*((-Yy-.1)**2)*1.1
        o.append((cx+L*(X*math.cos(ang)-Yy*math.sin(ang)),cy+L*(X*math.sin(ang)+Yy*math.cos(ang))))
    curve(o,15)
    curve([(cx+(p[0]-cx)*.56,cy+(p[1]-cy)*.56) for p in o],9)
    D.ellipse([cx-L*.09,cy-L*.02,cx+L*.09,cy+L*.16],fill=255)
    for i in range(-3,4): # tashqi tukchalar
        a=ang+math.pi/2+i*.42; D.ellipse([cx+L*.60*math.cos(a)-7,cy+L*.1+L*.66*math.sin(a)-7,cx+L*.60*math.cos(a)+7,cy+L*.1+L*.66*math.sin(a)+7],fill=255)
almond(W*.5,Yp(.56),225,0,1)
for sx in (-1,1):
    cx=W*.5+sx*250; pts=[(cx+sx*70*math.sin(t*3.0)*(1-t*.3),Yp(.42+.27*t)) for t in np.linspace(0,1,30)]; curve(pts,11)
    for t in (.15,.4,.65,.9): 
        p=pts[int(t*29)]; D.ellipse([p[0]-22+sx*18,p[1]-12,p[0]+22+sx*18,p[1]+12],fill=255)
for i in range(6): # chet band: arkalar
    cx=W*(i+.5)/6; 
    D.arc([cx-72,Yp(.30),cx+72,Yp(.30)+175],180,360,fill=255,width=16); D.arc([cx-46,Yp(.265),cx+46,Yp(.265)+120],180,360,fill=255,width=10); D.ellipse([cx-15,Yp(.195)-15,cx+15,Yp(.195)+15],fill=255); D.ellipse([cx+W/12-9,Yp(.27)-9,cx+W/12+9,Yp(.27)+9],fill=255)
for v,w in ((.335,9),(.125,14),(.07,10)): D.line([(0,Yp(v)),(W,Yp(v))],fill=255,width=w)
for i in range(48): D.line([(W*i/48,Yp(.115)),(W*(i+.5)/48,Yp(.078))],fill=255,width=9)
a=np.asarray(A.filter(ImageFilter.GaussianBlur(1.6)),float)/255
yy,xx=np.mgrid[0:HH,0:W]; st=.5+.5*np.sin((xx+yy)*.75); base=np.array([17,16,20.]); vel=1+.25*tn(HH,W,1.2,9)
col=base*vel[...,None]*(1-a[...,None])+np.array([238,232,220.])*(.80+.2*st)[...,None]*a[...,None]
for u0 in (0,W): 
    d=np.abs(xx-u0); col*= (1-.45*np.exp(-(d/10.)**2))[...,None]
Image.fromarray(np.clip(col,0,255).astype(np.uint8)).save('tx/doppi.png')
hm=gaussian_filter(a,2.5)*3+a*st*.5+.12*tn(HH,W,.9,4); nrm(hm,1.1).save('tx/doppi_n.png')
# to'qima relyefi (kiyimlar uchun umumiy, takrorlanadi)
N=256; yy,xx=np.mgrid[0:N,0:N]; k=2*np.pi/8; we=np.maximum(np.abs(np.sin(xx*k/2))*(np.sin(xx*k/2)*np.sin(yy*k/2)>0),np.abs(np.sin(yy*k/2))*(np.sin(xx*k/2)*np.sin(yy*k/2)<=0)); nrm(gaussian_filter(we,.7,mode='wrap')+.06*tn(N,N,2,2),1.3).save('tx/weave_n.png')
# teri g'ovaklari
h=-np.clip(tn(N,N,1.3,11)-1.0,0,3)+.35*tn(N,N,3,12); nrm(h,.5).save('tx/pore_n.png')
