"""길가 물건·장애물 모델을 만들어 js/props.bin으로 묶는다.  실행: python racing/tools/props.py"""
import sys,os
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from sdfkit import *
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','js','props.bin')
def waves(seed,n=9,k0=.6,k1=1.6):
    r=np.random.default_rng(seed); D=r.normal(size=(n,3)); D/=np.linalg.norm(D,axis=1,keepdims=True); K=r.uniform(k0,k1,n); P=r.uniform(0,6.3,n)
    return lambda x,y,z:sum(np.sin((x*d[0]+y*d[1]+z*d[2])*k+p) for d,k,p in zip(D,K,P))/n**.5*.7
def M(*parts,sdf=None,ground=True,st=1.0):
    """parts=[(mesh,색,재질)]"""
    m=Model()
    for q in parts: a=ao(sdf,q[0][0],q[0][2],st,ground) if sdf is not None else None; m.add(q[0],q[1],ao=a,**(q[2] if len(q)>2 else {}))
    return m
def cylx(a,b,r,seg=8,r2=None,cap=True):
    a=np.array(a,float); b=np.array(b,float); d=b-a; l=np.linalg.norm(d); r2=r if r2 is None else r2
    prof=([(0,0),(r,0)] if cap else [])+[(r,0),(r2,l)]+([(r2,l),(0,l)] if cap else []); V,F,N=revolve(prof,seg)
    ex=d/l; t=np.array([0,1.,0]) if abs(ex[1])<.9 else np.array([1.,0,0]); ey=np.cross(t,ex); ey/=np.linalg.norm(ey); ez=np.cross(ex,ey); R=np.stack([ex,ey,ez]); return V@R+a,F,N@R
def xf(m,s=1,r=(0,0,0),t=(0,0,0)):
    V,F,N=m; cx,sx=np.cos(r[0]),np.sin(r[0]); cy,sy=np.cos(r[1]),np.sin(r[1]); cz,sz=np.cos(r[2]),np.sin(r[2])
    R=np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]); R=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@R; R=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@R
    s=np.array(s if np.ndim(s) else (s,s,s),float); n=N/s; n/=np.linalg.norm(n,axis=1,keepdims=True); return (V*s)@R.T+np.array(t,float),F,n@R.T
def grad_y(stops):
    y=np.array([s[0] for s in stops]); c=np.array([hexc(s[1]) for s in stops]); return lambda V,N:np.stack([np.interp(V[:,1],y,c[:,i]) for i in range(3)],1)
P={}
# ---------- 사막 ----------
def rock(seed,R,H,n,cols=1,flat=.75,h=.42):
    r=np.random.default_rng(seed); w=waves(seed,10,.28,.75); w2=waves(seed+50,8,.9,1.7); C=[(0,0,R,H)]+[(r.uniform(-1,1)*R*.95,r.uniform(-1,1)*R*.8,R*r.uniform(.5,.75),H*r.uniform(.35,.75)) for _ in range(cols-1)]
    def f(x,y,z):
        d=1e9
        for cx,cz,rr,hh in C:
            t=y/hh; prof=rr*(1.02-.20*np.clip(t,0,1)+.07*np.sin(t*9+seed)+.05*np.sin(t*21+cx)); e=(np.abs((x-cx))**2.6+np.abs((z-cz)*1.08)**2.6)**(1/2.6); d=smin(d,smax((e-prof)*.9,(y-hh)*flat+.0,rr*.35),R*.18)
        return d+w(x,y,z)*R*.10+w2(x,y,z)*R*.035
    m=mesh(f,(-R*2.1,-1.2,-R*2.1),(R*2.1,H*1.18,R*2.1),h*R/6,n)
    def col(V,N):
        t=np.clip(V[:,1]/H,0,1); a=np.array(hexc('#c2551f')); b=np.array(hexc('#ee8f3e')); c=a+(b-a)*t[:,None]**.8; s=.5+.5*np.sin(V[:,1]*(15/H)+w(V[:,0],V[:,1]*0,V[:,2])*1.5); c=c*(1-.13*(s>.72)[:,None]); top=np.clip((N[:,1]-.45)*2.6,0,1)[:,None]; return c*(1-top)+np.array(hexc('#ffbf73'))*top
    return M((m,col,dict(rough=.92)),sdf=f,st=.8)
def rocks():
    P['mesa1']=rock(3,9,20,620,2); P['mesa2']=rock(8,12,13,620,3); P['mesa3']=rock(15,6.5,26,560,1); P['boulder']=rock(21,1.6,1.7,150,2,.8); P['pillar']=rock(33,3.2,15,420,2)
def cactus():
    def mk(arms,h):
        f=lambda x,y,z:0
        def f(x,y,z):
            a=np.arctan2(z,x); q=.05*np.cos(a*9); d=capsule(x,y,z,(0,-.3,0),(0,h,0),.42)+q*.9
            for s,y0,l,t in arms: d=smin(d,smin(capsule(x,y,z,(0,y0,0),(s*l,y0+.1,0),.25),capsule(x,y,z,(s*l,y0+.1,0),(s*(l+.08),y0+t,0),.27),.12)+.02*np.cos(np.arctan2(z,x-s*l)*7)*(np.abs(x)>.6),.15)
            return d
        m=mesh(f,(-2,-.2,-.7),(2,h+.7,.7),.085,520); g=grad_y([(0,'#3f7d2a'),(h*.6,'#5ea336'),(h+.4,'#86c64a')]); return M((m,lambda V,N:g(V,N)*(1-.18*np.cos(np.arctan2(V[:,2],V[:,0])*9))[:,None],dict(rough=.7)),sdf=f,st=.7)
    P['cactus1']=mk([(1,1.5,.95,1.6),(-1,2.1,.90,1.2)],3.9); P['cactus2']=mk([(1,1.1,.8,.9)],2.5)
def wind_tower():
    L=[]; wood='#8a4b22'
    for sx in(-1,1):
        for sz in(-1,1): L.append(cylx((sx*2.0,0,sz*2.0),(sx*.55,11,sz*.55),.13,5,cap=False))
    for i in range(5):
        y0,y1=i*2.2,(i+1)*2.2; a=2.0-1.45*y0/11; b=2.0-1.45*y1/11
        for s in(-1,1): L+=[cylx((-a,y0,s*a),(b,y1,s*b),.07,4,cap=False),cylx((a,y0,s*a),(-b,y1,s*b),.07,4,cap=False),cylx((s*a,y0,-a),(s*b,y1,b),.07,4,cap=False),cylx((s*a,y0,a),(s*b,y1,-b),.07,4,cap=False)]
    P['tower']=M((join(L),wood,dict(rough=.85)),(xf(bx((0,11.1,0),(1.0,.12,1.0))),'#a35c2b',dict(rough=.8)),(cylx((0,11.6,-.6),(0,11.6,.9),.28,8),'#5c6370',dict(rough=.5,metal=.4)))
    B=[]
    for i in range(10): a=i/10*2*np.pi; B.append(xf(bx((0,1.55,0),(.34,1.0,.03)),1,(0,.42,0))); V,F,N=B[-1]; B[-1]=xf((V,F,N),1,(0,0,a))
    P['tower_fan']=M((join(B),'#e9edf4',dict(rough=.5)),(cylx((0,0,-.1),(0,0,.15),.42,10),'#d8452a',dict(rough=.5)))
def fence():
    P['post']=M((cylx((0,-1.2,0),(0,1.15,0),.17,7,.15),'#8f4f22',dict(rough=.85)),(cylx((0,1.15,0),(0,1.27,0),.20,7,.13),'#b56c35',dict(rough=.8)))
    P['gate_wood']=M((join([cylx((s*8.6,-1,0),(s*8.3,7.4,0),.42,9,.34) for s in(-1,1)]+[cylx((-9.8,6.6,0),(9.8,6.6,0),.36,9)]),'#8f4f22',dict(rough=.85)),(join([bx((0,6.6,.42),(4.4,.85,.09),.05)]),'#c9803f',dict(rough=.8)),(join([bx((0,6.6,.53),(4.05,.60,.03))]),'#7d3f18',dict(rough=.8)),
        (join([cylx((s*8.45,2.2,0),(s*8.42,3.0,0),.46,9) for s in(-1,1)]),'#e8d2a4',dict(rough=.9)))
# ---------- 트랙 공통 ----------
def truss(a,b,w,r=.10,n=8,up=(0,1,0)):
    """사각 골조 기둥"""
    a=np.array(a,float); b=np.array(b,float); d=(b-a); l=np.linalg.norm(d); d/=l; u=np.array(up,float); s=np.cross(d,u); s/=np.linalg.norm(s); u=np.cross(s,d); c=lambda i,p:a+d*(l*p)+(s*(1 if i in(1,2) else -1)+u*(1 if i>1 else -1))*w/2; L=[cylx(c(i,0),c(i,1),r,5,cap=False) for i in range(4)]
    for k in range(n):
        for i in range(4): j=(i+1)%4; L.append(cylx(c(i,k/n),c(j,(k+1)/n),r*.55,4,cap=False))
    return L
def gantry():
    L=[]; 
    for s in(-1,1): L+=truss((s*11.2,-1.5,0),(s*9.6,9.2,0),1.1,.14,6,(0,0,1))
    L+=truss((-10.6,9.6,0),(10.6,9.6,0),1.35,.13,14); d='#232a3a'
    P['gantry']=M((join(L),d,dict(rough=.45,metal=.35)),(join([bx((s*6.4,9.6,.95),(1.75,1.15,.28),.08) for s in(-1,1)]),'#171b27',dict(rough=.5)),(join([bx((s*11.25,-1.2,0),(1.1,.6,1.3),.12) for s in(-1,1)]),'#2d3648',dict(rough=.6)))
    P['lamp']=M((rev([(.30,-.05),(.29,.04),(.22,.12),(.10,.16),(0,.17)],(0,0,0),14),'#ffffff',dict(rough=.25,paint=1,glow=.6)))
    # 결승 깃발판
    V=[];F=[];N=[]; C=[]
    P['banner']=M((bx((0,9.6,1.0),(4.4,1.05,.10),.05),'#101522',dict(rough=.5)))
def barrier():
    prof=[(-.12,0),(.12,0),(.12,.42),(.02,.50),(.02,.58),(.12,.66),(.12,1.10),(-.12,1.10)]
    P['barrier']=M((extr([(z,y) for z,y in prof],-4,4,1),'#e01b2e',dict(rough=.4,metal=.05)),(join([bx((x,.5,-.2),(.10,.62,.08)) for x in(-3.4,0,3.4)]),'#c9d0dc',dict(rough=.4,metal=.5)))
    S=[bx((-3.75+i*.5,1.02+.09,0),(.25,.10,.14)) for i in range(16)]
    P['tires']=M((join([xf(revolve([(.20,-.14),(.40,-.16),(.46,-.08),(.46,.08),(.40,.16),(.20,.14)],12),1,(0,0,np.pi/2),(x,.16+i*.31,z)) for x in(-.95,0,.95) for z in(0,) for i in range(3)]),lambda V,N:np.where(((V[:,1]/.31).astype(int)%2==0)[:,None],np.array(hexc('#23262f')),np.array(hexc('#eef1f6'))),dict(rough=.8)))
def flag():
    V=[];F=[];N=[];n=12
    for i in range(n+1):
        t=i/n; y=1.5+t*4.0; w=1.25*(1-.35*t**3)*min(1,(1-t)*7+.25); x0=.05+.35*t**3; dz=.12*np.sin(t*5); V+=[(x0,y,dz),(x0+w,y-.12*(1-t),dz+.18*np.sin(t*4+1))]; N+=[(0,0,1)]*2
        if i: a=2*i-2; F+=[(a,a+1,a+2),(a+1,a+3,a+2)]
    V=np.array(V,float);F=np.array(F);N=np.array(N,float); back=(V.copy(),F[:,::-1].copy(),-N); back[0][:,2]-=.02
    pole=[cylx((0,0,0),(.0,4.2,0),.05,6,.04),cylx((0,4.2,0),(.35,5.5,0),.04,6,.03)]
    P['flag']=M((join([(V,F,N),back]),'#ffffff',dict(rough=.6,paint=1,glow=.16)),(join(pole),'#eef2f8',dict(rough=.4,metal=.3)),(bx((0,.1,0),(.45,.1,.45),.03),'#39414f',dict(rough=.7)))
def arch():
    """하얀 골조 아치 + 위쪽 빨강·검정 판"""
    L=[];R=9.4;n=22; pt=lambda a,r,z:(np.cos(a)*r,np.sin(a)*r-.6,z)
    for z in(-.7,.7):
        for r in(R,R+1.5):
            for i in range(n): a,b=i/n*np.pi,(i+1)/n*np.pi; L.append(cylx(pt(a,r,z),pt(b,r,z),.10,5,cap=False))
    for i in range(n+1):
        a=i/n*np.pi; L+=[cylx(pt(a,R,-.7),pt(a,R+1.5,-.7),.05,4,cap=False),cylx(pt(a,R,.7),pt(a,R+1.5,.7),.05,4,cap=False),cylx(pt(a,R,-.7),pt(a,R,.7),.05,4,cap=False)]
        if i<n: b=(i+1)/n*np.pi; L+=[cylx(pt(a,R,.7),pt(b,R+1.5,.7),.045,4,cap=False)]
    B=[];m=14
    for i in range(m):
        a,b=np.pi*(.34+.32*i/m),np.pi*(.34+.32*(i+1)/m); sk=.045
        q=[pt(a,R-.15,.86),pt(b,R-.15,.86),pt(b+sk,R+1.75,.86),pt(a+sk,R+1.75,.86)]; q=[np.array(v) for v in q]; V=np.array(q+[v*[1,1,-1] for v in q]); N=np.array([(0,0,1)]*4+[(0,0,-1)]*4,float); F=np.array([(0,2,1),(0,3,2),(4,5,6),(4,6,7)]); 
        fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); F=np.where(((fn*N[F[:,0]]).sum(1)<0)[:,None],F[:,::-1],F); B.append(((V,F,N),'#e0182c' if i%2 else '#1b1e28',dict(rough=.45)))
    P['arch']=M((join(L),'#f2f5fa',dict(rough=.35,metal=.2)),*B)
def narch():
    pts=[(-10.4,-.8),(-8.6,6.2),(-5.2,8.6),(5.2,8.6),(8.6,6.2),(10.4,-.8)]; L=[]; D=.55
    for (x0,y0),(x1,y1) in zip(pts[:-1],pts[1:]):
        d=np.array((x1-x0,y1-y0)); l=np.hypot(*d); a=np.arctan2(d[1],d[0]); L.append(xf(bx((0,0,0),(l/2+.18,.42,D),.05),1,(0,0,a),((x0+x1)/2,(y0+y1)/2,0)))
    B=[]
    for x in(-1.6,1.6):
        for s in(-1,1): B.append(xf(bx((0,0,0),(.95,.24,.06)),1,(0,0,-s*.75),(x+s*.60,8.75,.72)))
    P['narch']=M((join(L),'#ffffff',dict(rough=.3,paint=1,glow=.35)),(bx((0,8.6,0),(4.0,1.25,.62),.2),'#3a0a3e',dict(rough=.4)),(join(B),'#ff8ae6',dict(rough=.4,glow=.5)))
def obstacles():
    # 구르는 드럼통 (축이 x)
    V,F,N=revolve([(0,-1.05),(.62,-1.05),(.62,-1.05),(.70,-.98),(.70,-.36),(.76,-.33),(.76,-.27),(.70,-.24),(.70,.24),(.76,.27),(.76,.33),(.70,.36),(.70,.98),(.62,1.05),(.62,1.05),(0,1.05)],20)
    P['drum']=M(((V,F,N),lambda V,N:np.where((np.abs(V[:,0])<.31)[:,None]|(np.abs(V[:,0])>1.0)[:,None],np.array(hexc('#20232d')),np.array(hexc('#f4f6fa'))),dict(rough=.35)))
    # 굵은 줄무늬 통 (사막·정글: 통나무)
    P['log']=M((revolve([(0,-1.5),(.62,-1.5),(.62,-1.5),(.66,-1.2),(.62,0),(.67,1.2),(.62,1.5),(.62,1.5),(0,1.5)],14),lambda V,N:np.where((np.abs(V[:,0])>1.49)[:,None],np.array(hexc('#f0c98a')),np.array(hexc('#96571f'))*(1+.18*np.sin(np.arctan2(V[:,2],V[:,1])*7))[:,None]),dict(rough=.85)))
    # 빨간 망치: 원점이 매다는 곳, 아래로 6m
    S=truss((0,-.6,0),(0,-5.3,0),.62,.075,7,(0,0,1)); f=lambda x,y,z:np.maximum(np.maximum(np.abs(x)-1.55,(np.maximum(np.maximum(np.abs(y+6.2),np.abs(z)),(np.abs(y+6.2)+np.abs(z))*.7071)-1.0)),-9); f2=lambda x,y,z:smax(np.abs(x)-1.6,np.maximum(np.maximum(np.abs(y+6.2),np.abs(z)),(np.abs(y+6.2)+np.abs(z))*.7071)-1.02,.22)
    P['hammer']=M((join(S),'#c5cddb',dict(rough=.35,metal=.4)),(mesh(f2,(-1.8,-7.6,-1.4),(1.8,-4.9,1.4),.07,420),lambda V,N:np.where((np.abs(np.abs(V[:,0])-1.12)<.16)[:,None],np.array(hexc('#ffffff')),np.array(hexc('#ea1f2d'))),dict(rough=.28)),(cylx((0,0,-.8),(0,0,.8),.42,12),'#39414f',dict(rough=.5)))
    # 큰 바람개비: 원점이 가운데, 반지름 7
    B=[]
    for k in range(4): a=k*np.pi/2+np.pi/4; B.append(xf(bx((0,4.35,0),(.62,3.0,.22),.06),1,(0,0,a)))
    W=[]
    for k in range(4):
        a=k*np.pi/2+np.pi/4
        for s in(-1,1): W.append(xf(bx((s*.52,4.35,.235),(.07,2.85,.012)),1,(0,0,a)))
    P['fan']=M((join(B),'#e2142a',dict(rough=.3)),(join(W),'#ffd9de',dict(rough=.4,glow=.25)),(join([xf(bx((0,0,0),(1.55,1.55,.5),.35),1,(0,0,0))]),'#e8edf5',dict(rough=.35)),(bx((0,0,.52),(.85,.85,.05),.1),'#1f2430',dict(rough=.5)))
    f=lambda x,y,z:box(x,y,z,(0,0,0),(.5,.5,.5),.07); P['cube']=M((mesh(f,(-.6,-.6,-.6),(.6,.6,.6),.08,190),'#ffffff',dict(rough=.3,paint=1)))
    P['cone']=M((revolve([(.0,.95),(.05,.95),(.10,.90),(.17,.62),(.17,.62)],14,'x'),'#ff6a13',dict(rough=.4))); 
    def cone():
        q=lambda m:(np.stack([m[0][:,1],m[0][:,0],-m[0][:,2]],1),m[1],np.stack([m[2][:,1],m[2][:,0],-m[2][:,2]],1)); a=q(revolve([(.33,.06),(.21,.42)],14)); b=q(revolve([(.21,.42),(.145,.62)],14)); c=q(revolve([(.145,.62),(.06,.88),(.045,.90),(0,.90)],14)); return M((a,'#ff6414',dict(rough=.4)),(b,'#ffffff',dict(rough=.4)),(c,'#ff6414',dict(rough=.4)),(bx((0,.03,0),(.36,.035,.36),.02),'#ff6414',dict(rough=.5)))
    P['cone']=cone()
    # 금화
    st=[]; 
    for i in range(10): r=.30 if i%2==0 else .135; a=i/10*2*np.pi+np.pi/2; st.append((np.cos(a)*r,np.sin(a)*r))
    disc=lambda x,y,z:smax(np.hypot(x,y)-.55,np.abs(z)-.085,.05); rim=lambda x,y,z:np.sqrt((np.hypot(x,y)-.50)**2+(np.abs(z)-.075)**2)-.055; star=lambda x,y,z:np.maximum(poly2(x,y,st,.02),np.abs(z)-.125)
    P['coin']=M((rev([(.555,-.07),(.555,.07),(.52,.10),(.47,.10),(.45,.06),(.45,.06),(0,.06)],(0,0,0),22),'#ffb800',dict(rough=.22,metal=.55,glow=.10)),(rev([(.555,-.07),(.52,-.10),(.47,-.10),(.45,-.06),(.45,-.06),(0,-.06)][::-1],(0,0,0),22),'#ffb800',dict(rough=.22,metal=.55,glow=.10)),
        *[((lambda V,F,N:(V,F,N))(*star_mesh(st,s*.115,s)),'#fff0a0',dict(rough=.2,metal=.4,glow=.18)) for s in(-1,1)])
    # 번개 통 (터보)
    P['nitro']=M((rev([(.30,-.62),(.34,-.55),(.34,.25),(.30,.42),(.16,.55),(.12,.60),(.12,.72),(0,.72)],(0,0,0),18),'#12b6ff',dict(rough=.2,metal=.3,glow=.25)),(rev([(.355,-.30),(.355,-.05)],(0,0,0),18),'#ffffff',dict(rough=.3,glow=.2)),(rev([(.16,.60),(.16,.78),(.10,.82),(0,.82)],(0,0,0),12),'#d8dde6',dict(rough=.25,metal=.7)))
def star_mesh(st,z,s):
    V=[(0,0,z+s*.035)]+[(x,y,z) for x,y in st]; n=len(st); F=[(0,1+i,1+(i+1)%n) for i in range(n)]; P0=np.array(V,float); out=[];N=[];G=[]
    for f in F:
        a,b,c=P0[list(f)]; nn=np.cross(b-a,c-a); nn/=np.linalg.norm(nn)
        if nn[2]*s<0: b,c=c,b; nn=-nn
        k=len(out); out+=[a,b,c]; N+=[nn]*3; G.append((k,k+1,k+2))
    return np.array(out),np.array(G),np.array(N)
# ---------- 정글 ----------
def trees():
    def tree(seed,h,r0,br):
        w=waves(seed,10,.35,.9); r=np.random.default_rng(seed); path=[(0,-4,0)]; 
        for i in range(1,7): path.append((path[-1][0]+r.normal(0,1.0),-4+(h+4)*i/6,path[-1][2]+r.normal(0,.7)))
        rad=lambda t:r0*(1.15-.62*t); roots=[(np.cos(a),np.sin(a)) for a in r.uniform(0,6.3,1)+np.arange(6)/6*2*np.pi]
        def seg(x,y,z,a,b,ra,rb):
            a=np.array(a,float);b=np.array(b,float);d=b-a; t=np.clip(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/(d@d),0,1); return np.sqrt((x-a[0]-t*d[0])**2+(y-a[1]-t*d[1])**2+(z-a[2]-t*d[2])**2)-(ra+(rb-ra)*t)
        def f(x,y,z):
            d=1e9
            for i in range(6): d=smin(d,seg(x,y,z,path[i],path[i+1],rad(i/6),rad((i+1)/6)),r0*.25)
            for c,s in roots: d=smin(d,seg(x,y,z,(c*r0*.4,3.2,s*r0*.4),(c*r0*2.3,-3.5,s*r0*2.3),r0*.34,r0*.20),r0*.45)
            for a,b,c,ra in br: d=smin(d,seg(x,y,z,a,b,ra,ra*.72),ra*.6); d=smin(d,seg(x,y,z,b,c,ra*.72,ra*.30),ra*.4)
            an=np.arctan2(z,x); return d+w(x,y*.35,z)*r0*.10+.05*r0*np.sin(an*11+y*.35)
        L=max(max(abs(q) for q in v[:1]+v[2:]) for a,b,c,_ in br for v in(a,b,c))+2; m=mesh(f,(-L,-4,-L),(L,h+1,L),.42,1500); g=grad_y([(-4,'#6b4320'),(h*.4,'#9a6a34'),(h,'#a97b40')])
        return M((m,lambda V,N:g(V,N)*(1+.10*w(V[:,0]*3,V[:,1]*.6,V[:,2]*3))[:,None],dict(rough=.95)),sdf=f,ground=False,st=.8)
    P['tree1']=tree(5,30,2.5,[((0,12,0),(8,18,2),(17,20,-1),1.35),((0,17,0),(-7,22,-3),(-14,27,-2),1.1),((0,21,0),(3,26,7),(5,31,13),.9)])
    P['tree2']=tree(9,34,3.0,[((0,15,0),(-9,20,2),(-20,21,4),1.5),((0,10,0),(6,14,-5),(12,20,-9),1.1),((0,22,0),(7,27,3),(13,33,3),1.0)])
    f=lambda x,y,z:ellipsoid(x,y,z,(0,1.0,0),(1.5,.85,1.5))+.0*x; 
    P['mush']=M((mesh(lambda x,y,z:smax(ellipsoid(x,y,z,(0,1.55,0),(1.5,1.05,1.5)),1.5-y+.10*np.cos(np.hypot(x,z)*3),.12),(-1.7,1.2,-1.7),(1.7,2.8,1.7),.10,260),lambda V,N:np.where(((np.sin(V[:,0]*3.1+1)*np.sin(V[:,2]*3.3)+.35*np.sin(V[:,1]*5))>.62)[:,None],np.array(hexc('#fff4e0')),np.array(hexc('#e8352c'))),dict(rough=.4)),(cylx((0,-.3,0),(0,1.6,0),.52,10,.40,False),'#f7e6c4',dict(rough=.8)))
    P['stump']=M((revolve([(0,-1.6),(.72,-1.6),(.72,-1.6),(.72,1.6),(.72,1.6),(0,1.6)],8),'#e23a2c',dict(rough=.4)))
# ---------- 워터파크 ----------
def beach():
    V,F,N=[],[],[]; pts=[(0,0,0),(.35,2,0),(.9,4,0),(1.7,6,0),(2.8,7.9,0)]; L=[cylx(pts[i],pts[i+1],.42-.06*i,9,.42-.06*(i+1),False) for i in range(4)]
    P['palm']=M((join(L),lambda V,N:np.array(hexc('#b98247'))*(1-.25*(np.sin(V[:,1]*7)>.55))[:,None],dict(rough=.85)),(join([xf(mesh(lambda x,y,z:np.sqrt(x*x+y*y+z*z)-.3,(-.4,-.4,-.4),(.4,.4,.4),.12,60),1,(0,0,0),(2.8+dx,7.6,dz)) for dx,dz in((.3,.2),(-.25,.25),(.05,-.35))]),'#7a4a22',dict(rough=.6)))
    isl=lambda x,y,z:ellipsoid(x,y,z,(0,-.6,0),(9,2.0,7.5))+waves(4,8,.3,.7)(x,y,z)*.35; P['island']=M((mesh(isl,(-10,-1,-9),(10,2.2,9),.5,260),lambda V,N:np.where((V[:,1]<.25)[:,None],np.array(hexc('#ffe9b8')),np.array(hexc('#ffd98f'))),dict(rough=.95)))
    duck=lambda x,y,z:smin(smin(ellipsoid(x,y,z,(0,.55,.15),(.95,.72,1.25)),ellipsoid(x,y,z,(0,1.75,-.62),(.62,.60,.62)),.28),ellipsoid(x,y,z,(0,1.05,1.35),(.35,.30,.45)),.25); beak=lambda x,y,z:ellipsoid(x,y,z,(0,1.62,-1.28),(.30,.12,.34)); eye=lambda x,y,z:ellipsoid(np.abs(x),y,z,(.27,1.90,-1.12),(.09,.12,.06))
    P['duck']=M((mesh(duck,(-1.2,-.3,-1.5),(1.2,2.6,2),.09,620),'#ffd21a',dict(rough=.22)),(mesh(beak,(-.5,1.4,-1.8),(.5,1.9,-.9),.06,90),'#ff7a12',dict(rough=.3)),(mesh(eye,(-.5,1.7,-1.3),(.5,2.1,-1.0),.035,120),'#17181d',dict(rough=.1)))
    ring=lambda x,y,z:np.sqrt((np.hypot(x,z)-1.25)**2+y**2)-.48; P['float']=M((mesh(ring,(-1.9,-.6,-1.9),(1.9,.6,1.9),.12,520),lambda V,N:np.where(((np.arctan2(V[:,2],V[:,0])/np.pi*4+8).astype(int)%2==0)[:,None],np.array(hexc('#ff4f6d')),np.array(hexc('#ffffff'))),dict(rough=.25)))
    U=[]; 
    for i in range(10):
        a,b=i/10*2*np.pi,(i+1)/10*2*np.pi; q=[np.array((0,3.1,0)),np.array((np.cos(a)*2,2.35,np.sin(a)*2)),np.array((np.cos(b)*2,2.35,np.sin(b)*2))]; n=np.cross(q[2]-q[0],q[1]-q[0]); n/=np.linalg.norm(n); V=np.array(q+q[::-1]); U.append(((V,np.array([(0,2,1),(3,5,4)]) if n[1]>0 else np.array([(0,1,2),(3,4,5)]),np.array([n]*3+[-n]*3)*(1 if n[1]>0 else -1)),'#ff4b3a' if i%2 else '#ffffff',dict(rough=.6)))
    P['umbrella']=M(*U,(cylx((0,-.3,0),(0,3.1,0),.06,6),'#ffffff',dict(rough=.4)))
    P['gate_water']=M((join([bx((s*8.9,3.4,0),(.95,4.6,1.1),.25) for s in(-1,1)]),'#ffc21a',dict(rough=.3)),(join([bx((0,7.3,0),(8.1,.75,.7),.2)]),'#1492f0',dict(rough=.3)),(join([bx((s*8.9,6.0,0),(1.02,.35,1.17),.05) for s in(-1,1)]+[bx((s*8.9,1.6,0),(1.02,.35,1.17),.05) for s in(-1,1)]),'#ffffff',dict(rough=.35)))
# ---------- 하늘·네온 ----------
def sky_things():
    env=lambda x,y,z:smin(ellipsoid(x,y,z,(0,9,0),(5,5.4,5)),ellipsoid(x,y,z,(0,4.8,0),(1.7,2.0,1.7)),2.2)+.10*np.abs(np.sin(np.arctan2(z,x)*8)); 
    def c(V,N): k=((np.arctan2(V[:,2],V[:,0])/np.pi*4+8).astype(int)%2==0)[:,None]; a=np.where(k,np.array(hexc('#ffffff')),np.array(hexc('#ff4f3a'))); return np.where((np.abs(V[:,1]-9.2)<.9)[:,None],np.array(hexc('#ffc928')),a)
    P['balloon']=M((mesh(env,(-5.6,2.6,-5.6),(5.6,15,5.6),.34,900),c,dict(rough=.55)),(bx((0,1.0,0),(.85,.6,.85),.1),'#a4622c',dict(rough=.8)),(join([cylx((x,1.5,z),(x*1.6,3.4,z*1.6),.04,4,cap=False) for x in(-.7,.7) for z in(-.7,.7)]),'#6b4320',dict(rough=.8)))
    prism=lambda s,h:None
    V=[];F=[];N=[]
    for i in range(4):
        a,b=i*np.pi/2+np.pi/4,(i+1)*np.pi/2+np.pi/4; q=[np.array((0,1.,0)),np.array((np.cos(a),0,np.sin(a))),np.array((np.cos(b),0,np.sin(b)))]; n=np.cross(q[2]-q[0],q[1]-q[0]); n/=np.linalg.norm(n); k=len(V); V+=q; N+=[n]*3; F.append((k,k+2,k+1))
    P['pyramid']=M(((np.array(V),np.array(F),np.array(N)),'#1c0b45',dict(rough=.3)))
    R=8.6; L=[]
    P['ring']=M((torus(R-.05,.26,32,5),'#ffffff',dict(rough=.3,paint=1,glow=.30)))
    P['cup']=M((rev_y([(0,0),(.62,0),(.66,.05),(.62,.16),(.34,.24),(.16,.34),(.13,.62),(.22,.74),(.50,.92),(.66,1.25),(.72,1.75),(.76,1.80),(.70,1.82),(.64,1.75),(.56,1.30),(.40,1.02),(0,.94)],28),'#ffffff',dict(rough=.16,metal=.75,paint=1)),(join([handle(s) for s in(-1,1)]),'#ffffff',dict(rough=.16,metal=.75,paint=1)),(bx((0,-.16,0),(.62,.17,.62),.05),'#2a3147',dict(rough=.4)))
    P['gift']=M((bx((0,.75,0),(.85,.75,.85),.06),'#ffffff',dict(rough=.35,paint=1)),(join([bx((0,1.62,0),(.95,.17,.95),.05)]),'#ffffff',dict(rough=.35,paint=1)),(join([bx((0,.80,0),(.17,.99,.97)),bx((0,.80,0),(.97,.99,.17))]),'#ffd21f',dict(rough=.3)),(join([xf(torus(.30,.10,14,7),1,(0,0,s*.5),(s*.30,2.0,0)) for s in(-1,1)]),'#ffd21f',dict(rough=.3)))
def rev_y(prof,seg):
    V,F,N=revolve([(r,y) for r,y in prof],seg); return np.stack([V[:,1],V[:,0],-V[:,2]],1),F,np.stack([N[:,1],N[:,0],-N[:,2]],1)
def torus(R,r,n,m):
    V=[];N=[];F=[]
    for i in range(n+1):
        a=i/n*2*np.pi
        for j in range(m+1): b=j/m*2*np.pi; nx=(np.cos(a)*np.cos(b),np.sin(a)*np.cos(b),np.sin(b)); V.append((np.cos(a)*R+nx[0]*r,np.sin(a)*R+nx[1]*r,nx[2]*r)); N.append(nx)
    for i in range(n):
        for j in range(m): a=i*(m+1)+j; b=a+m+1; F+=[(a,b,a+1),(a+1,b,b+1)]
    return np.array(V),np.array(F),np.array(N)
def handle(s):
    V=[];N=[];F=[];n=14;m=7; C=[np.array((s*(.66+.42*np.sin(t)),1.72-.80*t/np.pi*1.0,0)) for t in np.linspace(0.05,np.pi*.98,n)]
    for i,c in enumerate(C):
        d=C[min(i+1,n-1)]-C[max(i-1,0)]; d/=np.linalg.norm(d); u=np.cross(d,(0,0,1.)); 
        for j in range(m+1): b=j/m*2*np.pi; nn=u*np.cos(b)+np.array((0,0,1.))*np.sin(b); V.append(c+nn*.065); N.append(nn)
    for i in range(n-1):
        for j in range(m): a=i*(m+1)+j; b=a+m+1; F+=[(a,b,a+1),(a+1,b,b+1)]
    V,F,N=np.array(V),np.array(F),np.array(N); fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); F=np.where(((fn*N[F[:,0]]).sum(1)<0)[:,None],F[:,::-1],F); return V,F,N
if __name__=='__main__':
    for f in(rocks,cactus,wind_tower,fence,gantry,barrier,flag,arch,narch,obstacles,trees,beach,sky_things): f()
    r,size=write(OUT,{k:(m,{}) for k,m in P.items()}); print(' '.join(f'{k}:{v[1]}' for k,v in r.items())); print(size,'바이트')
