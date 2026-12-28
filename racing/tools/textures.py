"""바닥·통로·하늘 무늬를 만들어 img/*.webp로 저장한다.  실행: python racing/tools/textures.py [이름...]
길 무늬(atlas_*.webp, 2048x1024)는 세로 16m가 한 장. 가로 칸은 COL (js/track.js의 COL과 같아야 한다)."""
import sys,os
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','img'); rng=np.random.default_rng(5)
W,H=2048,1024
COL=dict(road=(16,1216),curb=(1248,1376),apron=(1408,1664),wall=(1696,1760),strip=(1792,2032))
def hx(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in(0,2,4)],float)/255
def noise(w,h,beta=1.6,lo=1,hi=1e9,sx=1,sy=1,seed=None):
    """이어 붙는 얼룩 무늬 0~1. sx,sy가 크면 그 방향으로 길게 늘어난다"""
    r=np.random.default_rng(seed) if seed is not None else rng
    f=np.fft.rfft2(r.standard_normal((h,w))); fy=np.fft.fftfreq(h)[:,None]*h*sy; fx=np.fft.rfftfreq(w)[None]*w*sx; k=np.hypot(fx*(h/w if False else 1),fy)
    a=np.where((k>=lo)&(k<=hi),1/np.maximum(k,1)**(beta),0); n=np.fft.irfft2(f*a,(h,w)); lo_,hi_=np.percentile(n,[1,99]); return np.clip((n-lo_)/(hi_-lo_),0,1)
def mix(a,b,t): t=np.asarray(t); t=t[...,None] if t.ndim==2 else t; return a*(1-t)+b*t
def smooth(a,b,x): t=np.clip((x-a)/(b-a+1e-9),0,1); return t*t*(3-2*t)
def grid(w,h): return np.meshgrid((np.arange(w)+.5)/w,(np.arange(h)+.5)/h)
def save(a,name,q=84,alpha=None):
    a=np.clip(a,0,1)+(rng.random(a.shape[:2])[...,None]-.5)/255; im=Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8))
    if alpha is not None: im.putalpha(Image.fromarray((np.clip(alpha,0,1)*255).astype(np.uint8)))
    p=os.path.join(OUT,name+'.webp'); im.save(p,quality=q,method=6); print(name,os.path.getsize(p)//1024,'KB'); return im
def fill(w,h,c): return np.tile(hx(c),(h,w,1))
def put(A,k,img):
    a,b=COL[k]; g=16; A[:,a:b]=img; A[:,a-g:a]=img[:,:1]; e=min(b+g,A.shape[1]); A[:,b:e]=img[:,-1:]
def line(w,x0,x1,aa=1.5): x=np.arange(w)+.5; return np.clip((x-x0)/aa+.5,0,1)*np.clip((x1-x)/aa+.5,0,1)

# ---------- 재료 ----------
def asphalt(w,h,c1,c2,seed=1,sp=.05):
    n=noise(w,h,1.5,seed=seed); f=noise(w,h,.35,lo=60,seed=seed+1); s=noise(w,h,1.3,sx=.6,sy=6,lo=3,seed=seed+2)
    a=mix(hx(c1),hx(c2),np.clip(n*.6+s*.4,0,1)); return a*(1+(f-.5)[...,None]*sp*2)
def planks(w,h,n,cols,gap=.05,seed=1,along='x',grain=.35,shift=None):
    """널판. along='x'면 판이 가로로 놓이고 세로로 n장이 쌓인다"""
    r=np.random.default_rng(seed)
    if along=='y': return np.swapaxes(planks(h,w,n,cols,gap,seed,'x',grain),0,1)
    out=np.zeros((h,w,3)); ph=h/n; y=np.arange(h)+.5; g=noise(w,h,1.2,sx=7,sy=.7,lo=4,seed=seed+3); fine=noise(w,h,.8,sx=14,sy=.6,lo=20,seed=seed+4)
    for i in range(n):
        m=(y>=i*ph)&(y<(i+1)*ph); c=hx(cols[r.integers(len(cols))])*(1+r.uniform(-.07,.07)); t=((y[m]-i*ph)/ph)[:,None]
        gg=np.roll(g[m],r.integers(w),1); ff=np.roll(fine[m],r.integers(w),1); k=1+(gg-.5)*grain+(ff-.5)*grain*.6
        edge=np.minimum(t,1-t); k=k*(1-.22*(1-smooth(0,.13,edge)))*(1+.13*np.exp(-((t-.16)/.07)**2)); k=k*(.30+.70*smooth(gap*.35,gap,edge))
        out[m]=c*k[...,None]
    return out
def nails(a,n,xs,r=3.2):
    h,w=a.shape[:2]; X,Y=np.meshgrid(np.arange(w),np.arange(h)); ph=h/n
    for i in range(n):
        for x in xs:
            for dy in(.28,.72):
                cx,cy=x*w,(i+dy)*ph; y0,y1,x0,x1=int(cy-8),int(cy+9),int(cx-8),int(cx+9); y0=max(y0,0);x0=max(x0,0)
                d=np.hypot(X[y0:y1,x0:x1]-cx,Y[y0:y1,x0:x1]-cy); m=np.clip(r-d+.5,0,1)[...,None]; a[y0:y1,x0:x1]=a[y0:y1,x0:x1]*(1-m*.75)+m*.05
    return a
def grass(w,h,c1,c2,c3,seed=3,blades=26000,ln=(7,15)):
    """짧은 풀잎을 잔뜩 그린 잔디"""
    S=2; im=Image.fromarray((mix(hx(c1),hx(c2),noise(w,h,1.4,seed=seed))*255*.72).astype(np.uint8)).resize((w*S,h*S)); d=ImageDraw.Draw(im); r=np.random.default_rng(seed)
    a,b,c=hx(c1),hx(c2),hx(c3)
    for i in range(blades):
        x,y=r.uniform(0,w*S),r.uniform(0,h*S); l=r.uniform(*ln)*S; dx=r.normal(0,.35)*l; t=r.random(); q=(a*(1-t)+b*t) if r.random()<.8 else c; q=q*(.62+.55*i/blades); col=tuple(int(v) for v in np.clip(q*255,0,255)); ww=r.uniform(1.4,2.6)*S*.6
        for ox in(0,-w*S if x>w*S*.95 else w*S if x<w*S*.05 else None):
            if ox is None: continue
            for oy in(0,-h*S if y>h*S*.95 else h*S if y<h*S*.05 else None):
                if oy is None: continue
                X,Y=x+ox,y+oy; d.polygon([(X-ww,Y),(X+ww,Y),(X+dx,Y-l)],fill=col)
    return np.asarray(im.resize((w,h),Image.LANCZOS),float)/255
def lanes(A,w,h,xs,c,wd,dash=None,wear=.25,seed=9):
    """길 위의 줄. xs는 0~1, dash=(칠, 빈칸)은 16m 안에서 나눠떨어지는 px"""
    n=noise(w,h,.9,lo=6,seed=seed); y=np.arange(h)+.5
    for x in xs:
        m=line(w,x*w-wd/2,x*w+wd/2)[None]*np.ones((h,1))
        if dash: p=(y%(dash[0]+dash[1])); m=m*(np.clip((p)/1.5,0,1)*np.clip((dash[0]-p)/1.5,0,1))[:,None]
        A=mix(A,hx(c),m*(1-wear*n))
    return A
def blocks(w,h,n,c1,c2,seed=4,soft=1.2):
    """빨강·하양 연석"""
    y=np.arange(h)+.5; p=(y/h*n)%2; d=np.minimum(np.abs(p-1),np.minimum(p,2-p))*h/n; m=np.where(p<1,1.,0.); a=mix(hx(c1),hx(c2),np.repeat(m[:,None],w,1)); 
    a=a*(1-.35*np.exp(-(d/soft/2)**2))[:,None,None]*(1+(noise(w,h,.8,lo=4,seed=seed)-.5)[...,None]*.07); x=np.abs((np.arange(w)+.5)/w-.5)*2; return a*(1-.18*smooth(.8,1,x))[None,:,None]
def panels(w,h,n,c1,c2,seam=2.2,seed=6,edge='#ffffff',ew=0):
    y=np.arange(h)+.5; ph=h/n; t=(y%ph)/ph; i=(y//ph).astype(int); X,_=grid(w,h); a=mix(hx(c1),hx(c2),X*.75+.25*noise(w,h,1.6,seed=seed)); r=np.random.default_rng(seed); v=r.uniform(.94,1.05,n)[i]
    d=np.minimum(t,1-t)*ph; a=a*v[:,None,None]*(1-.40*np.exp(-(d/seam)**2)+.12*np.exp(-((d-seam*3)/seam)**2))[:,None,None]
    if ew: a=mix(a,hx(edge),line(w,w-ew,w+9)[None]*np.ones((h,1)))
    return a
def glow(d,core,wide): return np.exp(-(d/core)**2)+.42*np.exp(-np.abs(d)/wide)
def neongrid(w,h,nx,ny,base,c1,c2=None,core=2.4,wide=10,amp=1):
    x=np.arange(w)+.5; y=np.arange(h)+.5; dx=np.abs((x/w*nx+.5)%1-.5)*w/nx; dy=np.abs((y/h*ny+.5)%1-.5)*h/ny
    g=np.maximum(glow(dx,core,wide)[None],0)*np.ones((h,1)); g2=glow(dy,core,wide)[:,None]*np.ones((1,w)); c2=c2 or c1
    return np.clip(base+hx(c1)*g[...,None]*amp+hx(c2)*g2[...,None]*amp,0,1)

# ---------- 길 ----------
def atlas_sky():
    A=np.zeros((H,W,3)); w=1200; r=asphalt(w,H,'#39414f','#464f5f',1); X,_=grid(w,H)
    r=r*(1+.10*np.exp(-((np.abs(X-.5)-.17)/.07)**2)-.06*smooth(.38,.5,np.abs(X-.5)))[...,None] # 바퀴 자국
    r=lanes(r,w,H,(.018,.982),'#e9eef7',22,None,.15); r=lanes(r,w,H,(1/3,2/3),'#aeb9cc',8,(128,128),.35)
    d=np.minimum(np.arange(H)%512,512-np.arange(H)%512); r=r*(1-.16*np.exp(-(d/2.2)**2))[:,None,None]; put(A,'road',r)
    put(A,'curb',blocks(128,H,8,'#f7f8fb','#e01230')); a=panels(256,H,4,'#0f6dff','#22b4ff',ew=0); X,Y=grid(256,H); a=mix(a,hx('#ffffff'),line(256,214,232)[None]*np.ones((H,1))*.92); put(A,'apron',a)
    put(A,'wall',panels(64,H,4,'#0b3fae','#0a2e86')); s=asphalt(240,H,'#1d2740','#26324f',7); s=lanes(s,240,H,(.03,.97),'#5aa8ff',7); s=lanes(s,240,H,(.5,),'#7fb9ff',5,(96,160),.3); put(A,'strip',s); save(A,'atlas_sky')
def wood(w,h,n,seed,tone='desert'):
    c=['#c9772c','#d4843a','#bd6a24','#dc9246','#c47330'] if tone=='desert' else ['#f0a02c','#f6ac3a','#e8962a','#fbb84a','#ef9d33']
    return planks(w,h,n,c,.045,seed)
def atlas_desert():
    A=np.zeros((H,W,3)); w=1200; r=nails(wood(w,H,32,11),32,(.03,.33,.67,.97)); X,_=grid(w,H); r=r*(1+.10*np.exp(-((np.abs(X-.5)-.17)/.08)**2))[...,None]
    sand=noise(w,H,1.7,seed=21); m=smooth(.62,.95,sand)*.45+smooth(.44,.5,np.abs(X-.5))*.35*noise(w,H,1.2,seed=22); r=mix(r,hx('#eeb060'),m); put(A,'road',r)
    put(A,'curb',planks(128,H,4,['#8c4a1c','#95521f','#7f4218'],.02,13,'x',.5)); g=mix(hx('#f3bd6c'),hx('#e9a653'),noise(256,H,1.5,seed=23)); rip=noise(256,H,1.1,sx=.25,sy=1.0,lo=8,hi=60,seed=24); put(A,'apron',g*(1+(rip-.5)[...,None]*.16))
    put(A,'wall',planks(64,H,4,['#6e3a16','#7a421a'],.03,14)); s=np.swapaxes(planks(H,240,6,['#b3632a','#c0702f','#a75c25'],.05,15),0,1); put(A,'strip',lanes(s,240,H,(.08,.92),'#f6e6cf',12,None,.35)); save(A,'atlas_desert')
def atlas_neon():
    A=np.zeros((H,W,3)); w=1200; X,Y=grid(w,H); base=mix(hx('#1a0f3e'),hx('#2b1156'),noise(w,H,1.6,seed=31)); r=neongrid(w,H,6,4,base,'#4a3bd0','#4a3bd0',2,8,.75)
    x=np.abs(np.arange(w)+.5-w/2); c=np.clip((26-x)/2+.5,0,1); r=mix(r,hx('#29e8ff'),(c[None]*np.ones((H,1)))); r=np.clip(r+hx('#18b8ff')*(.55*np.exp(-np.maximum(x-26,0)/26))[None,:,None],0,1)
    e=np.minimum(np.arange(w)+.5,w-np.arange(w)-.5); r=np.clip(r+hx('#ff2fd6')*(glow(e-14,5,16))[None,:,None],0,1); put(A,'road',r)
    y=np.arange(H)%128; ch=mix(hx('#12e07a'),hx('#0bb8d8'),grid(128,H)[0]); put(A,'curb',ch*(.86+.14*np.cos(y/128*2*np.pi))[:,None,None]); a=neongrid(256,H,2,8,fill(256,H,'#1b0c48'),'#19d8ff','#19d8ff',2.2,8,.9); put(A,'apron',a)
    put(A,'wall',fill(64,H,'#ff2bd0')); s=neongrid(240,H,1,8,fill(240,H,'#14093a'),'#2cf0ff','#7a4bff',3,12,1); put(A,'strip',s); save(A,'atlas_neon')
def atlas_jungle():
    A=np.zeros((H,W,3)); w=1200; r=nails(wood(w,H,16,41,'j'),16,(.04,.5,.96),4); r=lanes(r,w,H,(.02,.98),'#fff6e2',16,None,.35); r=lanes(r,w,H,(.5,),'#fff6e2',14,(256,256),.4); put(A,'road',r)
    put(A,'curb',planks(128,H,2,['#e07d1c','#ea8a26'],.012,43)); put(A,'apron',grass(256,H,'#5fae1e','#8fd42e','#c8ee58',44,9000,(8,16))); put(A,'wall',planks(64,H,4,['#a45a18','#b0641d'],.03,45)); 
    s=nails(planks(240,H,8,['#f0a230','#e9982a','#f5ae40'],.05,46),8,(.1,.9),4); put(A,'strip',lanes(s,240,H,(.05,.95),'#d87a18',14)); save(A,'atlas_jungle')
def atlas_water():
    A=np.zeros((H,W,3)); w=1200; X,Y=grid(w,H); n=noise(w,H,1.6,seed=51); r=mix(hx('#0d6fe0'),hx('#1b8cf5'),n*.6+.4*(1-np.abs(X-.5)*2)); r=r*(1+.05*np.cos(X*2*np.pi*12))[...,None]
    r=lanes(r,w,H,(.02,.98),'#ffffff',26,None,.05); r=lanes(r,w,H,(.055,.945),'#35d98a',18,None,.05); r=lanes(r,w,H,(1/3,2/3),'#8fd0ff',10,(128,128),.15); d=np.minimum(np.arange(H)%256,256-np.arange(H)%256); r=r*(1-.14*np.exp(-(d/2.2)**2))[:,None,None]; put(A,'road',r)
    put(A,'curb',blocks(128,H,8,'#ffffff','#ff8a1f')); a=panels(256,H,8,'#e9f1fa','#cfdeee'); a=mix(a,hx('#19b6ff'),line(256,176,226)[None]*np.ones((H,1))); put(A,'apron',a); put(A,'wall',panels(64,H,8,'#2aa7f0','#1b86d8'))
    s=mix(hx('#ff8f1c'),hx('#ffa53a'),noise(240,H,1.6,seed=53)); put(A,'strip',lanes(s,240,H,(.06,.94),'#fff3da',14)); save(A,'atlas_water')

# ---------- 통로 벽 (한 장 = 둘레 1/6, 길이 8m) ----------
def pipe_asphalt():
    a=asphalt(512,512,'#363e4c','#434c5c',61); X,Y=grid(512,512); d=np.minimum(Y,1-Y)*512; a=a*(1-.30*np.exp(-(d/2)**2)+.10*np.exp(-((d-5)/2)**2))[...,None]; d=np.minimum(X,1-X)*512; save(a*(1-.22*np.exp(-(d/1.6)**2))[...,None],'pipe_asphalt',80)
def pipe_blue():
    X,Y=grid(1024,1024); n=noise(1024,1024,1.9,seed=71); st=noise(1024,1024,1.1,sx=.5,sy=7,lo=6,seed=72); a=mix(hx('#04388c'),hx('#0b66d2'),n*.55+st*.45); a=a+hx('#1f9cff')*(smooth(.70,1,st)*.35)[...,None]
    r=np.random.default_rng(73); g=np.zeros((1024,1024))
    for i in range(520):
        x,y=r.integers(1024),r.integers(1024); l=int(r.uniform(14,90)); w=int(r.uniform(3,10)); v=r.uniform(.35,1)*(1 if r.random()<.3 else .4); ys=(y+np.arange(l))%1024; xs=(x+np.arange(w))%1024; g[np.ix_(ys,xs)]=np.maximum(g[np.ix_(ys,xs)],v*(np.sin((np.arange(l)+.5)/l*np.pi)[:,None])*np.ones((1,w)))
    a=a+hx('#a8e0ff')*g[...,None]*.8; save(a,'pipe_blue',74)
def pipe_mine():
    a=np.swapaxes(planks(1024,1024,8,['#b4672a','#c27433','#a85c22','#cb8040'],.04,81),0,1); X,Y=grid(1024,1024); save(a,'pipe_mine',80)
def pipe_neon():
    a=neongrid(1024,1024,3,4,mix(hx('#2a0a5e'),hx('#4b0f86'),noise(1024,1024,1.6,seed=91)),'#ff35e6','#ff35e6',4,18,1); save(a,'pipe_neon',82)
def pipe_grass(): save(grass(1024,1024,'#55a51b','#86cf2b','#c4ee52',101,38000,(8,17)),'pipe_grass',76)
def pipe_slide():
    X,Y=grid(512,512); t=(X*4)%1; m=smooth(.0,.03,t)*smooth(.53,.50,t); a=mix(hx('#ff8a12'),hx('#ffb021'),m); a=a*(1-.18*np.exp(-(np.minimum(t,1-t)/.03)**2))[...,None]*(1+(noise(512,512,1.6,seed=111)-.5)[...,None]*.08); d=np.minimum(Y,1-Y)*512; save(a*(1-.20*np.exp(-(d/2)**2))[...,None],'pipe_slide',84)
def pipe_red():
    X,Y=grid(512,512); a=mix(hx('#b01030'),hx('#e02848'),noise(512,512,1.5,seed=121)); d=np.minimum(Y,1-Y)*512; a=a*(1-.35*np.exp(-(d/3)**2)+.25*np.exp(-((d-8)/3)**2))[...,None]; d=np.minimum(X,1-X)*512; save(a*(1-.25*np.exp(-(d/2)**2))[...,None],'pipe_red',80)

# ---------- 자연 ----------
def ground():
    s=noise(512,512,1.5,seed=131); r=noise(512,512,1.1,sx=.3,sy=1,lo=6,hi=50,seed=132); f=noise(512,512,.4,lo=50,seed=133); a=(.86+.10*s+.12*(r-.5)+.10*(f-.5)); save(np.repeat(a[...,None],3,2),'g_sand',78)
    save(grass(512,512,'#58a21d','#83c92c','#b9e64a',134,11000,(8,16)),'g_grass',74)
    n=noise(512,1024,1.3,sx=.8,sy=7,lo=5,seed=135); n2=noise(512,1024,.8,sx=.8,sy=6,lo=16,seed=136); t=np.clip(n*.62+n2*.38,0,1); a=mix(hx('#5d3a1c'),hx('#c08a4c'),smooth(.25,.85,t)); a=a*(.55+.45*smooth(.12,.42,t))[...,None]; g=smooth(.62,.9,noise(512,1024,1.6,seed=137)); save(mix(a,hx('#7d9a2e'),g*.45),'g_bark',78)
def water():
    """물결 빛 무늬 (세포 무늬의 가장자리). 이어 붙음"""
    r=np.random.default_rng(141); n=26; P=r.random((n,2)); X,Y=grid(512,512); d1=np.full(X.shape,9.); d2=d1.copy()
    for px,py in P:
        dx=np.abs(X-px);dx=np.minimum(dx,1-dx);dy=np.abs(Y-py);dy=np.minimum(dy,1-dy); d=np.hypot(dx,dy); m=d<d1; d2=np.where(m,d1,np.minimum(d2,d)); d1=np.where(m,d,d1)
    e=d2-d1; c=np.exp(-(e/.022)**1.2)*.9+np.exp(-e/.05)*.25; w=noise(512,512,1.4,seed=142); save(np.repeat((c*(.55+.6*w))[...,None],3,2),'fx_caustic',78)
def clouds():
    w,h=1024,512; n=noise(w,h,1.75,sx=2.2,sy=1,lo=3,seed=151); m=noise(w,h,1.15,sx=2,sy=1,lo=8,seed=152); a=np.clip(n*.75+m*.33-.08,0,1); save(np.repeat(a[...,None],3,2),'sky_cloud',80)
def leaves():
    """잎 뭉치 두 가지 (투명). 왼쪽 둥근 잎 가지, 오른쪽 야자잎"""
    S=2; w,h=1024,512; im=Image.new('RGBA',(w*S,h*S),(120,180,30,0)); r=np.random.default_rng(161)
    def leaf(cx,cy,l,wd,ang,col):
        n=14; P=[]; Q=[]
        for i in range(n+1): t=i/n; b=wd*np.sin(np.pi*t**.75)*(1-.25*t); x=t*l; P.append((x,b)); Q.append((x,-b*.92))
        c,s=np.cos(ang),np.sin(ang); T=lambda p:(cx+p[0]*c-p[1]*s,cy+p[0]*s+p[1]*c); L=Image.new('RGBA',im.size,(0,0,0,0)); d=ImageDraw.Draw(im)
        a=tuple(int(v) for v in np.clip(col*255,0,255)); b=tuple(int(v) for v in np.clip(col*1.22*255,0,255)); d.polygon([T(p) for p in P+Q[::-1]],fill=a+(255,)); d.polygon([T(p) for p in P]+[T((l,0)),T((0,0))],fill=b+(255,)); d.line([T((0,0)),T((l*.96,0))],fill=tuple(int(v) for v in np.clip(col*1.5*255,0,255))+(255,),width=int(1.6*S))
    C=[hx('#4f9a1c'),hx('#6db826'),hx('#8fd236'),hx('#3f8618'),hx('#b2e24c')]; d=ImageDraw.Draw(im)
    for b in range(9): # 가지
        a=b/9*2*np.pi+r.uniform(-.2,.2); L=r.uniform(170,225)*S; cx,cy=256*S,256*S; ex,ey=cx+np.cos(a)*L*.85,cy+np.sin(a)*L*.85; d.line([(cx,cy),(ex,ey)],fill=(92,70,30,255),width=5*S)
    order=[]
    for b in range(230): a=r.uniform(0,2*np.pi); q=r.uniform(.08,1)**.62; order.append((q,a))
    for q,a in sorted(order,key=lambda t:-t[0]):
        rr=q*150*S; l=r.uniform(58,88)*S; leaf(256*S+np.cos(a)*rr,256*S+np.sin(a)*rr,l,l*.24,a+r.normal(0,.5),C[r.integers(5)]*(.70+.42*(1-q))*r.uniform(.9,1.1))
    # 야자잎: 가운데 줄기 양옆 긴 잎
    for i in range(46):
        t=i/45; x=(520+t*480)*S; y=(256+np.sin(t*2.2)*10)*S; l=(190*np.sin(np.pi*(t*.86+.10))**.7)*S*.98
        for sg in(-1,1): leaf(x,y,l,8.5*S,sg*(1.15-.55*t)+r.normal(0,.04),C[r.integers(3)]*r.uniform(.85,1.1))
    d=ImageDraw.Draw(im); d.line([((516)*S,256*S),(1004*S,264*S)],fill=(150,190,70,255),width=5*S); im=im.resize((w,h),Image.LANCZOS); a=np.asarray(im,float)/255; al=a[...,3]
    # 투명한 곳에도 잎색을 넣어 가장자리가 검게 물들지 않게
    rgb=a[...,:3]; m=al>.5; fillc=rgb[m].mean(0); rgb=np.where(m[...,None],rgb,fillc); save(rgb,'leaves',82,al)
def balls():
    """공 무늬 세 가지: 축구공, 농구공, 비치볼 (세로로 쌓음, 한 장 512x256)"""
    w,h=512,256; X,Y=grid(w,h); lo=X*2*np.pi; la=(Y-.5)*np.pi; p=np.stack([np.cos(la)*np.cos(lo),np.sin(la),np.cos(la)*np.sin(lo)],-1); g=(1+5**.5)/2
    ico=np.array([(0,s,t*g) for s in(-1,1) for t in(-1,1)]+[(s,t*g,0) for s in(-1,1) for t in(-1,1)]+[(t*g,0,s) for s in(-1,1) for t in(-1,1)],float); ico/=np.linalg.norm(ico,axis=1,keepdims=True); D=p@ico.T; S=np.sort(D,-1); a1=np.arccos(np.clip(S[...,-1],-1,1)); 
    # 육각형 가운데(정이십면체 면) 중심
    fc=[]; 
    for i in range(12):
        for j in range(i+1,12):
            for k in range(j+1,12):
                if min(ico[i]@ico[j],ico[j]@ico[k],ico[i]@ico[k])>.44: v=ico[i]+ico[j]+ico[k]; fc.append(v/np.linalg.norm(v))
    F=np.sort(p@np.array(fc).T,-1); pent=S[...,-1]*.945-F[...,-1]*.9235; seam=np.minimum(np.abs(pent)*3,np.where(pent<0,(F[...,-1]-F[...,-2]),9)); a=np.where((pent>0)[...,None],hx('#1b1d24'),hx('#f6f7fa')); a=a*(1-.55*np.exp(-(seam/.016)**2)*(pent<=0))[...,None]; soc=a
    b=mix(hx('#e8691a'),hx('#f5802a'),noise(w,h,.5,lo=30,seed=171)); q=np.minimum(np.minimum(np.abs(p[...,1]),np.abs(p[...,0])),np.minimum(np.abs(np.abs(p[...,2])-.55*np.sqrt(1-.0*p[...,0]**2)),9)); b=mix(b,hx('#2a1a14'),np.clip((.022-q)/.008+.5,0,1))
    k=(X*6).astype(int)%6; cs=np.array([hx(c) for c in('#ff3b4e','#ffffff','#ffd21f','#ffffff','#1ea7ff','#ffffff')]); c=cs[k]; c=np.where((np.abs(Y-.5)>.44)[...,None],hx('#ffffff'),c); e=np.minimum((X*6)%1,1-(X*6)%1); c=c*(1-.18*np.exp(-(e/.03)**2))[...,None]
    save(np.vstack([soc,b,c]),'balls',86)
ALL={k:v for k,v in list(globals().items()) if callable(v) and(k.startswith(('atlas_','pipe_')) or k in('ground','water','clouds','leaves','balls'))}
if __name__=='__main__':
    from multiprocessing import Pool
    n=sys.argv[1:] or list(ALL)
    if len(n)==1: ALL[n[0]]()
    else:
        with Pool(4) as p: [q.get() for q in [p.apply_async(ALL[k]) for k in n]]
