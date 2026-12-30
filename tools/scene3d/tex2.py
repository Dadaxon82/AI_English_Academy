"""Buyumlar va xona naqşlari (hammasi shu yerda chizilgan)."""
import numpy as np, math
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.ndimage import gaussian_filter
from tex import nrm, tn
def dot(D,x,y,r,f): D.ellipse([x-r,y-r,x+r,y+r],fill=f)
# --- «Paxta» çinni: köm-kök zamin, oq paxta guli, oltin hoşiya. u — aylana, v — profil (0 pastda)
W,H=2048,1024; SS=1
im=Image.new('RGB',(W,H),(16,44,132)); D=ImageDraw.Draw(im); GO=(214,164,62); WH=(246,246,242); LB=(70,120,205)
def boll(x,y,s):
    for a,l in ((-50,1.25),(50,1.25),(-90,1.35),(90,1.35),(-140,1.1),(140,1.1)):
        t=math.radians(a-90); ex,ey=x+math.cos(t)*s*l,y+math.sin(t)*s*l; nx,ny=-math.sin(t),math.cos(t); w=s*.2
        D.polygon([(x+math.cos(t)*s*.55,y+math.sin(t)*s*.55),((x+ex)/2+nx*w,(y+ey)/2+ny*w),(ex,ey),((x+ex)/2-nx*w,(y+ey)/2-ny*w)],fill=GO)
    for dx,dy,r in ((0,-.36,.42),(-.36,.02,.42),(.36,.02,.42),(0,.32,.38),(0,0,.4)): dot(D,x+dx*s,y+dy*s,r*s,GO)
    for dx,dy,r in ((0,-.36,.38),(-.36,.02,.38),(.36,.02,.38),(0,.32,.34),(0,0,.36)): dot(D,x+dx*s,y+dy*s,r*s,WH)
    for a in (45,135,225,315): t=math.radians(a); D.line([(x,y),(x+math.cos(t)*s*.42,y+math.sin(t)*s*.42)],fill=LB,width=4)
    dot(D,x,y,s*.1,GO)
n=6
for i in range(n):
    x=W*(i+.5)/n; boll(x,H*.5,92)
    x2=W*i/n
    for k in range(9): 
        yy=H*(.24+.06*k); ww=22 if k%2 else 13
        for xx in (x2,x2+W): D.polygon([(xx,yy-22),(xx+ww,yy),(xx,yy+22),(xx-ww,yy)],fill=GO if k%2 else WH)
for y,w,c in ((.10,16,GO),(.125,6,WH),(.88,16,GO),(.855,6,WH),(.97,60,GO)): D.line([(0,H*y),(W,H*y)],fill=c,width=w)
for i in range(64): dot(D,W*(i+.5)/64,H*.165,8,WH); dot(D,W*(i+.5)/64,H*.82,8,WH)
im.filter(ImageFilter.GaussianBlur(.8)).resize((1024,512),Image.LANCZOS).save('tx/china.png')
# --- NON (yuqoridan, planar): oltin-jigarrang chet, çekiçlangan markaz, sedana
S=1024; y,x=np.mgrid[0:S,0:S]; X=(x-S/2)/(S/2);Y=(y-S/2)/(S/2); r=np.hypot(X,Y); a=np.arctan2(Y,X)
n1=tn(S,S,26,1);n2=tn(S,S,7,2);n3=tn(S,S,1.6,3)
rim=np.exp(-((r-.72)/.17)**2); cen=np.clip((.5-r)/.1,0,1)
bake=np.clip(.42+.42*rim+.13*n1+.05*n2-.28*cen,0,1)
c0=np.array([238,206,150.]);c1=np.array([206,132,58.]);c2=np.array([130,64,24.])
col=np.where(bake[...,None]<.5,c0+(c1-c0)*(bake[...,None]*2),c1+(c2-c1)*(bake[...,None]*2-1))
h=np.clip(1-((r-.72)/.27)**2,0,1)**.6*0
pr=np.zeros((S,S))
for ring,cnt in ((.06,6),(.14,12),(.22,18),(.30,24),(.38,30),(.45,38)):
    for k in range(cnt):
        t=2*math.pi*(k+.5*(cnt//6%2))/cnt; cx,cy=ring*math.cos(t),ring*math.sin(t); pr+=np.exp(-(((X-cx)**2+(Y-cy)**2)/.013**2))
pr=np.clip(pr,0,1); col*=(1-.55*pr)[...,None]; col*=(1+.035*n3)[...,None]
rg=np.random.RandomState(3); sd=Image.new('L',(S,S),0); d=ImageDraw.Draw(sd)
for _ in range(330):
    t=rg.rand()*2*math.pi; q=rg.rand()**.5*.58; px,py=S/2+q*math.cos(t)*S/2,S/2+q*math.sin(t)*S/2; b=rg.rand()*3.14; d.line([(px-4*math.cos(b),py-4*math.sin(b)),(px+4*math.cos(b),py+4*math.sin(b))],fill=255,width=5)
sm=np.asarray(sd.filter(ImageFilter.GaussianBlur(.8)),float)/255; col=col*(1-sm[...,None])+np.array([34,28,24.])*sm[...,None]
Image.fromarray(np.clip(col,0,255).astype(np.uint8)).resize((512,512),Image.LANCZOS).save('tx/non.png')
nrm(-pr*5+sm*1.5+n2*.5+n3*.12,1.0).resize((512,512),Image.LANCZOS).save('tx/non_n.png')
# --- ŞÖRVA yuzi
base=np.array([196,120,38.])*(1+.10*n1+.05*n2)[...,None]; I=Image.fromarray(np.clip(base,0,255).astype(np.uint8)); d=ImageDraw.Draw(I)
for _ in range(90): t=rg.rand()*6.28;q=rg.rand()**.5*.92;R=rg.randint(8,38);px,py=S/2+q*math.cos(t)*S/2,S/2+q*math.sin(t)*S/2; d.ellipse([px-R,py-R,px+R,py+R],fill=(214,142,48),outline=(236,176,80),width=3)
for px,py,rr,cc in ((330,400,95,(232,120,30)),(640,330,80,(236,128,36)),(560,640,120,(236,206,120)),(720,600,85,(228,196,112)),(380,690,110,(122,74,46)),(480,460,70,(230,118,30))): d.ellipse([px-rr,py-rr*.8,px+rr,py+rr*.8],fill=cc,outline=tuple(int(v*.8) for v in cc),width=6)
for _ in range(150): t=rg.rand()*6.28;q=rg.rand()**.5*.85;px,py=S/2+q*math.cos(t)*S/2,S/2+q*math.sin(t)*S/2;b=rg.rand()*6.28;d.polygon([(px,py),(px+18*math.cos(b),py+18*math.sin(b)),(px+12*math.cos(b+.8),py+12*math.sin(b+.8))],fill=(58,rg.randint(96,140),36))
I.filter(ImageFilter.GaussianBlur(1.5)).resize((512,512),Image.LANCZOS).save('tx/soup.png')
# --- OLMA: u aylana, v pastdan
yy,xx=np.mgrid[0:512,0:512]/512.; st=tn(512,512,(30,1.2),8); red=np.clip(.62+.22*st+.35*np.sin(xx*6.28+1)-1.3*np.clip(yy-.5,0,1)*0-.9*np.exp(-(yy/.13)**2)-.35*np.exp(-((1-yy)/.1)**2),0,1)[...,None]
c=np.array([206,196,74.])*(1-red)+np.array([170,22,24.])*red; I=Image.fromarray(np.clip(c,0,255).astype(np.uint8)); d=ImageDraw.Draw(I)
for _ in range(420): dot(d,rg.rand()*512,rg.rand()*512,1.1,(232,196,130))
I.save('tx/apple.png')
# --- TAOMNOMA
F=lambda s,f='Nunito_900Black':ImageFont.truetype(f'/mnt/project-files/mobil-dizayn/manba/{f}.ttf',s)
I=Image.new('RGB',(724,1024),(250,243,226)); d=ImageDraw.Draw(I); d.rectangle([24,24,700,1000],outline=(150,36,40),width=8); d.rectangle([42,42,682,982],outline=GO,width=4)
d.text((362,130),'MENU',font=F(120),fill=(150,36,40),anchor='mm'); d.line([(150,215),(574,215)],fill=GO,width=6)
for i,t in enumerate(('tea','soup','bread','apple juice','water')): d.text((362,320+i*125),t,font=F(74,'Nunito_800ExtraBold'),fill=(38,34,40),anchor='mm')
I.resize((512,724),Image.LANCZOS).save('tx/menu.png')
# --- DASTURXON: oq zig'ir + kaştali hoşiya (planar, 1.8:1)
W,H=2048,1138; I=Image.new('RGB',(W,H),(240,234,220)); d=ImageDraw.Draw(I); PAL=[(168,28,60),(12,110,118),(222,150,30),(24,54,120)]
def rosette(x,y,s,c1,c2,D=d):
    for k in range(8): t=k*math.pi/4; px,py=x+math.cos(t)*s*.62,y+math.sin(t)*s*.62; dot(D,px,py,s*.27,c1)
    dot(D,x,y,s*.42,c2); dot(D,x,y,s*.18,(240,234,220))
m=62
for i in range(24):
    for yy in (m,H-m): rosette(W*(i+.5)/24,yy,34,PAL[i%4],PAL[(i+2)%4])
for i in range(1,13):
    for xx in (m,W-m): rosette(xx,H*(i+.0)/13,34,PAL[i%4],PAL[(i+2)%4])
for q in (16,112,122): d.rectangle([q,q,W-q,H-q],outline=PAL[1] if q!=16 else PAL[0],width=4)
a=np.asarray(I,float); yy,xx=np.mgrid[0:H,0:W]; a*=(1+.03*np.sin(xx*1.57)*np.sin(yy*1.57)+.018*tn(H,W,(.6,7),1)+.018*tn(H,W,(7,.6),2))[...,None]; Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save('tx/cloth.png')
# --- SO'ZANA
I=Image.new('RGB',(1024,1400),(236,224,198)); d=ImageDraw.Draw(I)
def big(x,y,s,c):
    for k in range(18): t=k*math.pi/9; dot(d,x+math.cos(t)*s*.86,y+math.sin(t)*s*.86,s*.15,c[0])
    for rr,cc in ((.78,c[0]),(.64,(236,224,198)),(.56,c[1]),(.38,(236,224,198)),(.28,c[2])): dot(d,x,y,s*rr,cc)
    for k in range(12): t=k*math.pi/6; dot(d,x+math.cos(t)*s*.47,y+math.sin(t)*s*.47,s*.07,c[2])
big(512,700,330,PAL); 
for x,y in ((230,250),(794,250),(230,1150),(794,1150)): big(x,y,170,PAL[1:]+PAL[:1])
for x,y in ((512,190),(512,1210),(130,700),(894,700)): big(x,y,95,PAL[2:]+PAL[:2])
d.rectangle([20,20,1004,1380],outline=PAL[0],width=26); d.rectangle([56,56,968,1344],outline=PAL[3],width=7)
a=np.asarray(I,float); yy,xx=np.mgrid[0:1400,0:1024]; a*=(1+.05*np.sin((xx+yy)*1.2)+.03*tn(1400,1024,2,5))[...,None]; Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save('tx/suzani.png')
from scipy.ndimage import gaussian_filter as _g
r=np.random.RandomState(1); n=_g(r.rand(512,512),(8,.6),mode='wrap'); n=(n-n.mean())/n.std(); x=np.array([26,44,58.])*(1+.09*n)[...,None]; Image.fromarray(np.clip(x,0,255).astype(np.uint8)).save('tx/vest.png')
from tex import tn
y,x=np.mgrid[0:512,0:512]; a=np.array([122,30,38.])*(1+.05*np.sin(x*1.57)+.06*tn(512,512,(6,.6),1))[...,None]; Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save('tx/apron.png')
