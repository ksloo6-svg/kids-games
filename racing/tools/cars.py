"""자동차 모델을 만들어 js/cars.bin으로 묶는다.  실행: python racing/tools/cars.py [차이름...]"""
import sys,os,time
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from sdfkit import *
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','js','cars.bin')
BLACK='#17181d'; DARK='#24262e'; GLASS='#141c2a'; CHROME='#d8dde6'; RED='#ff2a1c'; WHITE='#fff6e0'

class Car:
    """높이 함수들을 부드럽게 겹쳐 만든 차체. p에 모양 숫자를 넣는다."""
    def __init__(s,p): s.p=p; s.m=Model(); s.solids=[]
    # 차체
    def body0(s,x,y,z):
        p=s.p; ax=np.abs(x)
        W=p['plan'](z)*p['side'](y-p['belt'](z))
        H=p['top'](z)-p.get('crown',.05)*(ax/.9)**2.2
        for (zc,zw,xc,xw,h) in p['fender']: H=H+h*gauss(z,zc,zw)*gauss(ax,xc,xw)
        R=p['rear'](y)-p.get('rbow',.16)*(ax/.9)**2.4
        Fz=p['front'](y)+p.get('fbow',.34)*(ax/.9)**2.2
        k=p.get('round',.12)
        d=smax(ax-W,(y-H)*.93,k)
        d=smax(d,(z-R)*.95,p.get('kr',.09)); d=smax(d,(Fz-z)*.95,p.get('kf',.12))
        return smax(d,p['bottom'](z)-y,.05)
    def arches(s,x,y,z,r):
        d=1e9
        for zc in(s.p['zf'],s.p['zr']):
            q=np.hypot(y-s.p['wy'],z-zc)-r-(s.p.get('rw',0) if zc>0 else 0); d=np.minimum(d,np.maximum(q,s.p.get('ain',.62)-np.abs(x)))
        return d
    def body(s,x,y,z):
        p=s.p; d=d0=s.body0(x,y,z); ax=np.abs(x)
        # 바퀴 위 도톰한 테두리
        for zc in(p['zf'],p['zr']):
            rw=p.get('rw',0) if zc>0 else 0
            rr=np.hypot(y-p['wy'],z-zc); ring=np.maximum(np.abs(rr-(p['ar']+rw+.035))-.035,ax-(p['plan'](z)+p.get('flare',.03)))
            ring=np.maximum(ring,.6-ax); ring=np.maximum(np.maximum(ring,p['wy']-.12-y),d0-.022); d=smin(d,ring,.05)
        d=smax(d,-s.arches(x,y,z,p['ar']),.02)
        for c in s.cuts: d=smax(d,-c(x,y,z),.02)
        return d
    # 지붕과 창
    def cabin(s,x,y,z,g=0):
        c=s.p['cab']; ax=np.abs(x)
        w=c['w0']-(y-c['y0'])*c['lean']-c.get('taper',.1)*np.clip((z-c['zc'])/1.1,-1,1.6)**2*np.where(z>c['zc'],1,c.get('taperf',.5))
        roof=c['roof'](z)-c.get('crown',.06)*(ax/.6)**2
        d=smax((ax-w)*.92,(y-roof)*.96,c.get('k',.10))
        fr=c['wf'](y)+.14*(ax/.6)**2; rr=c['wr'](y)-.10*(ax/.6)**2
        d=smax(d,(fr-z)*c.get('sf',.55),c.get('kf',.05)); d=smax(d,(z-rr)*c.get('sr',.5),c.get('kr',.05))
        return smax(d,c['y0']-.25-y,0)+g
    def build(s,h=.016):
        p=s.p; s.cuts=p.get('cuts',[])
        L=p['L']; W=1.12; body=s.body
        whole=lambda x,y,z:np.minimum(body(x,y,z),s.cabin(x,y,z))
        parts=[] # (mesh, 색, 재질)
        lo=(-W,.08,-L-.1); hi=(W,1.15,L+.1)
        parts.append((mesh(body,lo,hi,h,p.get('nb',3400),hide=lambda x,y,z:s.cabin(x,y,z)+.03),p.get('c1','#ffffff'),dict(rough=.26,metal=.15,paint=p.get('paint',1))))
        c=p['cab']; c['side']=[tuck(s.cabin,q,'side',.87) for q in c['side']]; c['front']=tuck(s.cabin,c['front'],'front',.60); c['back']=tuck(s.cabin,c['back'],'rear',.60)
        def win(x,y,z):
            d=np.maximum(poly2(x,y,c['front']),z-c['wf'](y)-.30*(1+np.abs(x))+.05); d=np.minimum(d,np.maximum(poly2(x,y,c['back']),c['wr'](y)-.22-z))
            for q in c['side']: d=np.minimum(d,np.maximum(poly2(z,y,q),.25-np.abs(x)))
            return d
        parts.append((mesh(s.cabin,(-1.0,c['y0']-.05,c['z0']),(1.0,c['y1'],c['z1']),.012,p.get('nc',1500),hide=lambda x,y,z:np.minimum(body(x,y,z)+.006,win(x,y,z)+.030)),p.get('croof','#ffffff'),dict(rough=.24,metal=.15,paint=p.get('proof',p.get('paint',1)))))
        G=dict(rough=.06,metal=.3); K=dict(rough=.5)
        for q,proj in[(q,'side') for q in c['side']]+[(c['front'],'front'),(c['back'],'rear')]:
            for grow,lift,col,mt in((.018,.008,BLACK,K),(0,.012,p.get('glass',GLASS),G)):
                m=decal(s.cabin,q,proj,c.get('r',.07),lift,.085,grow=grow,ring=.03 if grow else 0); parts.append((m,col,mt))
                if proj=='side': parts.append((s.m.mirror(m),col,mt))
        for q in p.get('decal',[]):
            base=s.cabin if q.get('on')=='cab' else body
            m=decal(base,q['pts'],q['proj'],q.get('r',.05),q.get('lift',.004),q.get('step',.08)); parts.append((m,q['c'],q.get('m',K)))
            if q.get('two',q['proj']=='side'): parts.append((s.m.mirror(m),q['c'],q.get('m',K)))
        # 덧붙이는 조각: 차체 표면을 조금 부풀려 구역만 남긴다
        for q in p.get('patch',[]):
            t=q.get('t',.006); reg=q['f']; base=s.cabin if q.get('on')=='cab' else body
            f=lambda x,y,z,t=t,reg=reg,base=base:smax(base(x,y,z)-t,reg(x,y,z),.004)
            m=mesh(f,q['lo'],q['hi'],q.get('h',.01),q.get('n',200),hide=lambda x,y,z,base=base:base(x,y,z)+.002)
            parts.append((m,q['c'],q.get('m',dict(rough=.5))))
        for q in p.get('part',[]):
            hd=(lambda x,y,z:whole(x,y,z)+.012) if q.get('hide',1) else None
            m=mesh(q['f'],q['lo'],q['hi'],q.get('h',.01),q.get('n',200),hide=hd,sharp=q.get('sharp',0))
            parts.append((m,q['c'],q.get('m',dict(rough=.5)))); s.solids.append(q['f'])
        # 바퀴 집 안쪽과 바닥 (검정)
        for zc in(p['zf'],p['zr']):
            r=p['ar']+(p.get('rw',0) if zc>0 else 0)
            out=float(min(p['plan'](zc-r),p['plan'](zc+r)))-p.get('wellin',.05)
            V,F,N=revolve([(r+.004,out),(r+.004,.56),(r+.004,.56),(.0,.56)],20); V=V+[0,p['wy'],zc]
            keep=V[F].mean(1)[:,1]>.12; F=F[keep]; m=(V,F[:,::-1],-N)
            parts.append((m,'#0b0c10',dict(rough=.9))); parts.append((s.m.mirror(m),'#0b0c10',dict(rough=.9)))
        for q in p.get('raw',[]): # 이미 삼각형인 부품 (양쪽에 하나씩)
            m,c,k=q[:3]; parts.append((m,c,k))
            if len(q)<4: parts.append((s.m.mirror(m),c,k))
        for pts,proj,*o in p.get('seams',[]):
            on=s.cabin if (o and o[0]=='cab') else body; m=seam(on,pts,proj); parts.append((m,'#0a0b10',dict(rough=.9)))
            if proj=='side' or (len(pts)and min(abs(q[0]) for q in pts)>.01): parts.append((s.m.mirror(m),'#0a0b10',dict(rough=.9)))
        def allsdf(x,y,z):
            d=whole(x,y,z)
            for zc in(p['zf'],p['zr']): d=np.minimum(d,np.maximum(np.hypot(y-p['wy'],z-zc)-p['wr'],np.maximum(.66-np.abs(x),np.abs(x)-.93)))
            for f in s.solids: d=np.minimum(d,f(x,y,z))
            return d
        for m,c,k in parts: s.m.add(m,c,ao=ao(allsdf,m[0],m[2]),**k)
        return s
# ---------- 바퀴 ----------
def wheel(r=.345,w=.27,rim='#c9ced8',spokes=5,style=0,tire='#1a1b20'):
    m=Model(); R=r*.70; h=w/2
    # 타이어: 바깥 면이 +x
    prof=[(R*.98,-h*.9),(R*1.02,-h),(r*.93,-h*1.0),(r*.985,-h*.86),(r,-h*.62),(r,h*.62),(r*.985,h*.86),(r*.93,h),(R*1.06,h*.98),(R*1.0,h*.9)]
    V,F,N=revolve(prof,22); m.add((V,F,N),tire,rough=.85)
    # 휠 림
    prof=[(R*1.0,h*.9),(R*.985,h*.97),(R*.93,h*.93),(R*.90,h*.80),(R*.90,h*.80),(R*.86,h*.1),(R*.86,h*.1),(0,h*.05)]
    V,F,N=revolve(prof,22)
    def col(V,N):
        q=np.hypot(V[:,1],V[:,2]); c=np.array(hexc(rim)); d=np.array(hexc('#1c1e25')); return np.where((V[:,0]>h*.5)[:,None],c,d)
    m.add((V,F,N),col,rough=.3,metal=.6,ao=np.where(V[:,0]>h*.5,1,.45))
    def sp(x,y,z):
        a=np.arctan2(z,y); q=np.hypot(y,z); n=spokes; a=(a+np.pi/n)%(2*np.pi/n)-np.pi/n; u=q*np.cos(a); v=q*np.sin(a)
        if style==0: d=np.maximum(np.abs(v)-(.028+.02*np.clip(u/R,0,1)),u-R*.92)
        elif style==1: d=np.maximum(np.minimum(np.abs(np.abs(v)-(.012+.045*np.clip(u/R,0,1)))-.013,np.abs(u)-.06),u-R*.92)
        else: d=np.maximum(-(q-R*.0),np.maximum(q-R*.92,-(np.hypot(u-R*.58,v)-R*.17)))
        dome=h*.86-.05*(1-np.clip(q/R,0,1)**2)*0-.045*np.clip(1-q/R,0,1)
        d=smax(d,np.abs(x-dome+.018)-.018,.012); hub=np.maximum(q-.055,np.abs(x-h*.80)-.03)
        return smin(d,hub,.015)
    m.add(mesh(sp,(h*.45,-R,-R),(h*1.02,R,R),.009,620),rim,rough=.28,metal=.65,paint=0)
    return m

def wheel_lite(r=.345,w=.27,rim='#c9ced8'):
    """상대 차용 가벼운 바퀴"""
    m=Model(); R=r*.70; h=w/2
    m.add(revolve([(R,-h),(r*.93,-h),(r,-h*.6),(r,h*.6),(r*.93,h),(R*1.04,h*.98)],16),'#1a1b20',rough=.85)
    m.add(revolve([(R*1.04,h*.98),(R*.90,h*.86)],16),rim,rough=.3,metal=.6); m.add(revolve([(R*.92,h*.70),(0,h*.60)],16),'#1c1e25',rough=.6)
    L=[]
    for i in range(5):
        a=i/5*2*np.pi; V,F,N=bx((h*.78,R*.46,0),(.012,R*.46,.036)); M=np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]); L.append((V@M.T,F,N@M.T))
    m.add(join(L),rim,rough=.28,metal=.65); return m

# ---------- 자주 쓰는 부품 ----------
SIDEF=curve([(-.75,.90),(-.55,.955),(-.32,.99),(-.12,1.0),(.03,.99),(.14,.95),(.25,.88)])
def lamp(r,d=.022): # 둥근 등: 볼록한 유리 + 테두리
    return [(r,-.02),(r*.84,d*.68),(r*.45,d*.96),(0,d)]
def ring(r,t=.011,d=.018): return [(r+t,-.03),(r+t,d*.6),(r+t*.4,d),(r-.003,d*.2)]
def tube(r,l,t=.013): return [(r-.004,-l),(r,-l+.01),(r,-.012),(r-.004,0),(r-t+.002,0),(r-t,-.006),(r-t,-.10),(r-t,-.10),(0,-.10)]
def round_lights(p,L,zz,red='#e8060a',glow=.14,core='#ff4426'):
    for cx,cy,r in L:
        z=float(zz(cx)); p['raw']+=[(rev(lamp(r),(cx,cy,z),16),red,dict(rough=.16,glow=glow)),(rev(ring(r),(cx,cy,z),16),'#8d93a3',dict(rough=.22,metal=.85)),(rev(lamp(r*.40,.016),(cx,cy,z+.014),10),core,dict(rough=.2,glow=.55))]
def exhaust(p,cx,cy,r,z): p['raw']+=[(rev(tube(r,.22),(cx,cy,z),18),lambda V,N,cx=cx,cy=cy,r=r:np.where((np.hypot(V[:,0]-cx,V[:,1]-cy)<r*.72)[:,None]*(V[:,2]<z-.05)[:,None],np.array(hexc('#050506')),np.array(hexc(CHROME))),dict(rough=.15,metal=.9))]
def mirrors(x=.905,y=.965,z=-.52,x0=.70):
    f=lambda X,Y,Z:smin(ellipsoid(np.abs(X),Y,Z,(x,y,z),(.09,.058,.075)),capsule(np.abs(X),Y,Z,(x0,y-.065,z-.03),(x-.02,y-.02,z),.018),.02)
    return dict(f=f,lo=(-x-.15,y-.12,z-.13),hi=(x+.15,y+.09,z+.12),h=.012,n=300,c='#ffffff',m=dict(rough=.25,metal=.1,paint=1),hide=1)
def plate(z,y=.725,w=.20): return dict(f=lambda X,Y,Z:box(X,Y,Z,(0,y,z),(w,.052,.02),.012),lo=(-w-.04,y-.07,z-.05),hi=(w+.04,y+.07,z+.05),h=.0085,n=90,c='#f4f4ee',m=dict(rough=.4),hide=0)
def slab(reg,zf,lo,hi,c,t=.02,n=240,h=.012,**m): # 뒤·앞을 보는 휘어진 판
    return dict(f=lambda X,Y,Z:np.maximum(reg(X,Y),np.abs(Z-zf(X,Y))-t),lo=lo,hi=hi,h=h,n=n,c=c,m=dict(rough=.45,**m),hide=0)

def sport():
    """번개: 둥근 엉덩이의 2인승 스포츠카 (주인공)"""
    zf,zr=-1.33,1.30; bow=lambda x:.20*(np.abs(x)/.9)**2.4; fb=lambda x:.42*(np.abs(x)/.9)**2.2
    p=dict(L=2.3,zf=zf,zr=zr,wy=.345,wr=.345,ar=.388,rw=.012,raw=[],
        plan=curve([(-2.3,.60),(-2.1,.74),(-1.75,.885),(-1.33,.95),(-.8,.915),(-.2,.895),(.5,.915),(1.0,.965),(1.35,.995),(1.75,.975),(2.05,.93),(2.3,.86)]),
        side=SIDEF,belt=curve([(-2.3,.62),(-1.3,.74),(0,.80),(1.3,.86),(2.3,.92)]),
        top=curve([(-2.35,.46),(-2.1,.56),(-1.8,.645),(-1.3,.74),(-.8,.80),(-.3,.86),(.4,.90),(1.0,.90),(1.6,.905),(1.95,.925),(2.12,.97),(2.25,1.0)]),
        crown=.045,fender=[(-1.33,.50,.72,.20,.105),(1.28,.62,.74,.20,.10)],
        rear=curve([(.1,1.98),(.24,2.06),(.34,2.17),(.44,2.21),(.56,2.20),(.64,2.15),(.74,2.115),(.84,2.12),(.90,2.16),(.95,2.215),(1.0,2.24)]),rbow=.20,
        front=curve([(.1,-2.12),(.2,-2.22),(.32,-2.27),(.45,-2.24),(.6,-2.12)]),fbow=.42,
        bottom=curve([(-2.3,.17),(-1.9,.14),(0,.15),(1.6,.16),(2.0,.21),(2.3,.27)]),
        cab=dict(y0=.84,y1=1.27,z0=-1.25,z1=1.95,zc=.15,w0=.735,lean=.42,taper=.10,taperf=.35,roof=curve([(-1,1.12),(-.5,1.185),(-.05,1.215),(.35,1.205),(.8,1.15),(1.4,1.02)]),crown=.07,k=.13,
            wf=curve([(.80,-1.02),(.95,-.72),(1.08,-.44),(1.2,-.13),(1.3,.12)]),wr=curve([(.84,1.72),(.93,1.50),(1.03,1.22),(1.13,.90),(1.21,.58),(1.3,.2)]),
            side=[[(-.72,.925),(-.22,1.125),(.10,1.158),(.40,1.142),(.42,.925)],[(.49,.925),(.48,1.13),(.72,1.075),(1.02,.955),(.95,.925)]],
            front=[(-.68,.875),(-.53,1.165),(.53,1.165),(.68,.875)],back=[(-.60,.95),(-.46,1.155),(.46,1.155),(.60,.95)]),
        cuts=[lambda x,y,z:np.maximum(rpoly(np.abs(x),y,[(-.4,.635),(-.4,.835),(.70,.835),(.845,.79),(.86,.70),(.80,.635)],.03),2.085-bow(x)-z),
              lambda x,y,z:np.maximum(rpoly(np.abs(x),y,[(-.4,.16),(-.4,.405),(.55,.405),(.67,.355),(.72,.16)],.02),1.99-bow(x)-z),
              lambda x,y,z:np.maximum(rpoly(np.abs(x),y,[(-.4,.24),(-.4,.40),(.42,.40),(.52,.24)],.03),z+2.03-fb(x)),
              lambda x,y,z:np.maximum(rpoly(z,y,[(.52,.50),(.62,.70),(.86,.74),(.80,.52)],.02),.865-np.abs(x))],
        nb=2800)
    zz=lambda x:2.105-bow(x)
    round_lights(p,[(.50,.735,.088),(.725,.735,.074)],zz); exhaust(p,.56,.322,.056,2.15)
    head=[(.40,.565),(.50,.635),(.80,.71),(.84,.67),(.72,.595),(.52,.54)]
    p['part']=[slab(lambda x,y:rpoly(np.abs(x),y,[(-.3,.625),(-.3,.845),(.70,.845),(.855,.80),(.875,.70),(.81,.625)],.03),lambda x,y:zz(x)-.025,(-.9,.6,1.7),(.9,.87,2.2),BLACK,.018,320),
        plate(2.10),mirrors(),
        slab(lambda x,y:rpoly(np.abs(x),y,[(-.4,.18),(-.4,.415),(.56,.415),(.68,.36),(.74,.18)],.02),lambda x,y:2.05-bow(x)+(y-.3)*.35,(-.8,.15,1.8),(.8,.44,2.2),'#101116',.02,220),
        slab(lambda x,y:rpoly(np.abs(x),y,[(-.4,.23),(-.4,.41),(.43,.41),(.535,.23)],.03),lambda x,y:-2.045+fb(x),(-.6,.2,-2.2),(.6,.43,-1.85),'#101116',.02,140)]
    p['raw']+=[(join([bx((x,.262,2.02-float(bow(x))),(.010,.075,.10)) for x in(-.33,-.165,0,.165,.33)]),'#2a2d38',dict(rough=.5),1)]
    p['patch']=[
        dict(f=lambda x,y,z:np.maximum(y-.215,np.abs(z)-.90),t=.012,lo=(-1.1,.08,-1.0),hi=(1.1,.25,1.0),h=.018,n=120,c='#14151a',m=dict(rough=.55)),
        ]
    p['decal']=[dict(pts=head,proj='front',c='#191d27',m=dict(rough=.10,metal=.3),r=.04,step=.05,two=1)]+[
        dict(pts=[(cx+np.cos(a)*r,cy+np.sin(a)*r) for a in np.arange(14)/14*2*np.pi],proj='front',c='#fffbe8',m=dict(rough=.1,glow=.5),r=.004,lift=.010,step=.05,two=1) for cx,cy,r in((.60,.617,.036),(.725,.652,.030))]
    p['seams']=[([(-.80,.80),(-.86,.55),(-.78,.30)],'side'),([(.44,.90),(.50,.62),(.40,.30),(-.78,.30)],'side'),
        ([(.62,-1.0),(.60,-1.5),(.44,-1.95),(0,-2.02)],'top'),([(.66,1.62),(.70,2.04)],'top')]
    return Car(p),dict(wheel='w0',wheels=[(s*.80,.345,z,.345,1) for z in(zf,zr) for s in(-1,1)])

def box_tail(p,L,red='#e8060a',glow=.14): # 네모난 뒷등: L=[(x0,x1,y0,y1)...] 양쪽
    p['decal']+=[dict(pts=[(a,c),(b,c),(b,d),(a,d)],proj='rear',c=red,m=dict(rough=.16,glow=glow),r=.022,lift=.012,step=.09,two=1) for a,b,c,d in L]
def circle(cx,cy,r,n=14): return [(cx+np.cos(a)*r,cy+np.sin(a)*r) for a in np.arange(n)/n*2*np.pi]
def head_round(p,L,c='#fffbe8',ringc='#20232c'):
    for cx,cy,r in L: p['decal']+=[dict(pts=circle(cx,cy,r*1.28),proj='front',c=ringc,m=dict(rough=.2,metal=.5),r=.004,lift=.012,step=.06,two=1),dict(pts=circle(cx,cy,r),proj='front',c=c,m=dict(rough=.1,glow=.5),r=.004,lift=.020,step=.06,two=1)]

def muscle():
    """머슬카: 길고 각진 앞머리, 두 줄 무늬"""
    zf,zr=-1.45,1.36; bow=lambda x:.10*(np.abs(x)/.9)**2.4; fb=lambda x:.13*(np.abs(x)/.9)**2.2
    p=dict(L=2.45,zf=zf,zr=zr,wy=.36,wr=.36,ar=.405,rw=.012,raw=[],decal=[],round=.075,kr=.05,kf=.07,c2='#f4f6fa',
        plan=curve([(-2.45,.83),(-2.15,.905),(-1.45,.955),(-.6,.93),(.2,.925),(1.36,.985),(2.0,.955),(2.45,.90)]),
        side=curve([(-.75,.90),(-.5,.955),(-.25,.985),(-.08,1.0),(.03,.985),(.12,.95)]),belt=curve([(-2.4,.76),(0,.86),(1.4,.93),(2.4,.94)]),
        top=curve([(-2.5,.74),(-2.2,.80),(-1.4,.85),(-.7,.89),(.4,.94),(1.4,.965),(2.0,.975),(2.25,1.0),(2.45,1.03)]),crown=.035,fender=[(-1.45,.8,.78,.16,.03),(1.36,.55,.80,.18,.05)],
        rear=curve([(.1,2.16),(.28,2.24),(.42,2.35),(.55,2.36),(.60,2.31),(.80,2.31),(.88,2.34),(.98,2.38),(1.03,2.39)]),rbow=.10,
        front=curve([(.12,-2.20),(.30,-2.36),(.46,-2.38),(.52,-2.33),(.72,-2.34),(.85,-2.28)]),fbow=.13,bottom=curve([(-2.4,.20),(0,.17),(2.0,.22),(2.4,.27)]),
        cab=dict(y0=.90,y1=1.40,z0=-1.0,z1=2.1,zc=.3,w0=.755,lean=.36,taper=.03,taperf=.12,roof=curve([(-1,1.22),(-.4,1.30),(.1,1.33),(.6,1.32),(1.1,1.22),(1.6,1.1)]),crown=.04,k=.09,
            wf=curve([(.88,-.86),(1.02,-.62),(1.16,-.38),(1.3,-.10),(1.4,.1)]),wr=curve([(.90,1.86),(1.0,1.60),(1.12,1.24),(1.24,.88),(1.32,.5)]),zs=.3,
            side=[[(-.60,.985),(-.22,1.22),(.42,1.245),(.46,.985)],[(.53,.985),(.52,1.235),(.78,1.19),(.98,1.04),(.93,.985)]],front=[(-.68,.935),(-.56,1.26),(.56,1.26),(.68,.935)],back=[(-.60,1.01),(-.50,1.24),(.50,1.24),(.60,1.01)]),
        cuts=[lambda x,y,z:np.maximum(rpoly(np.abs(x),y,[(-.4,.615),(-.4,.845),(.84,.845),(.84,.615)],.025),2.295-bow(x)-z),
              lambda x,y,z:np.maximum(rpoly(np.abs(x),y,[(-.4,.52),(-.4,.755),(.80,.755),(.80,.52)],.03),z+2.27-fb(x))],nb=2600)
    p['part']=[slab(lambda x,y:rpoly(np.abs(x),y,[(-.3,.60),(-.3,.86),(.855,.86),(.855,.60)],.025),lambda x,y:2.285-bow(x),(-.9,.58,2.0),(.9,.88,2.4),BLACK,.018,200),plate(2.32,.73,.19),mirrors(.95,1.02,-.55,.74),
        slab(lambda x,y:rpoly(np.abs(x),y,[(-.4,.50),(-.4,.77),(.82,.77),(.82,.50)],.03),lambda x,y:-2.265+fb(x),(-.9,.48,-2.4),(.9,.80,-2.0),'#101116',.018,160)]
    p['raw']+=[(join([bx((x0,.73,2.312-float(bow(x0))),(.066,.082,.02),.008) for x0 in(.355,.515,.675)]),'#e8060a',dict(rough=.16,glow=.14)),
        (join([bx((0,.955,-1.35),(.25,.055,.42),.03)]),'#ffffff',dict(rough=.3,paint=1),1),(join([bx((0,.955,-1.775),(.21,.032,.01))]),BLACK,dict(rough=.6),1),
        (join([bx((0,y,-2.29),(.40,.008,.012)) for y in(.57,.61,.65,.69)]),'#8f97a8',dict(rough=.3,metal=.7),1),
        (join([bx((0,.36,-2.385),(.70,.045,.03),.012)]),CHROME,dict(rough=.18,metal=.85),1),(join([bx((0,.40,2.345),(.72,.045,.03),.012)]),CHROME,dict(rough=.18,metal=.85),1)]
    for cx,cy,r in((.52,.637,.085),(.70,.637,.072)): p['raw']+=[(rev(lamp(r),(cx,cy,-2.27+float(fb(cx))),16,True),'#fffbe8',dict(rough=.12,glow=.5)),(rev(ring(r),(cx,cy,-2.27+float(fb(cx))),16,True),CHROME,dict(rough=.2,metal=.85))]
    exhaust(p,.60,.265,.045,2.30)
    for x0 in(.07,): p['decal']+=[dict(pts=[(x0,-2.28),(x0+.20,-2.28),(x0+.20,-.86),(x0,-.86)],proj='top',c='#ffffff',m=dict(rough=.3,paint=2),r=.004,step=.12,two=1),dict(pts=[(x0,-.10),(x0+.20,-.10),(x0+.20,.80),(x0,.80)],proj='top',on='cab',c='#ffffff',m=dict(rough=.3,paint=2),r=.004,step=.12,two=1),
        dict(pts=[(x0,1.86),(x0+.20,1.86),(x0+.20,2.36),(x0,2.36)],proj='top',c='#ffffff',m=dict(rough=.3,paint=2),r=.004,step=.1,two=1)]
    p['patch']=[dict(f=lambda x,y,z:np.maximum(y-.235,np.abs(z)-1.0),t=.012,lo=(-1.1,.08,-1.1),hi=(1.1,.27,1.1),h=.02,n=100,c='#14151a',m=dict(rough=.55))]
    p['seams']=[([(-.72,.88),(-.76,.55),(-.70,.32)],'side'),([(.52,.93),(.54,.62),(.46,.32),(-.70,.32)],'side'),([(.70,-.95),(.72,-2.2)],'top'),([(.72,1.9),(.74,2.3)],'top')]
    return Car(p),dict(wheel='w1',c2='#f4f6fa',wheels=[(s*.805,.36,z,.36,1.02) for z in(zf,zr) for s in(-1,1)],lights=[.52,.73,2.33])

def round_():
    """동글이: 엉덩이가 둥근 뒷엔진 쿠페"""
    zf,zr=-1.22,1.20; bow=lambda x:.26*(np.abs(x)/.9)**2.4; fb=lambda x:.36*(np.abs(x)/.9)**2.2
    p=dict(L=2.2,zf=zf,zr=zr,wy=.345,wr=.345,ar=.388,rw=.012,raw=[],decal=[],round=.14,
        plan=curve([(-2.2,.62),(-1.95,.77),(-1.6,.86),(-1.22,.915),(-.6,.875),(0,.87),(.6,.915),(1.2,.985),(1.65,.955),(2.0,.86),(2.2,.76)]),side=SIDEF,belt=curve([(-2.2,.62),(-1.2,.74),(0,.80),(1.2,.84),(2.2,.74)]),
        top=curve([(-2.25,.46),(-2.0,.575),(-1.6,.66),(-1.2,.735),(-.7,.81),(-.2,.87),(.5,.93),(1.1,.95),(1.6,.88),(1.95,.79),(2.2,.70)]),crown=.06,fender=[(-1.45,.55,.68,.17,.12),(1.18,.55,.76,.2,.08)],
        rear=curve([(.1,1.86),(.24,1.98),(.36,2.10),(.46,2.12),(.56,2.10),(.68,2.05),(.78,1.95),(.9,1.75)]),rbow=.26,front=curve([(.1,-1.98),(.2,-2.09),(.34,-2.14),(.46,-2.11),(.6,-1.98)]),fbow=.36,bottom=curve([(-2.2,.17),(0,.15),(1.5,.17),(2.1,.25)]),
        cab=dict(y0=.84,y1=1.36,z0=-1.1,z1=2.1,zc=0,w0=.735,lean=.44,taper=.10,taperf=.25,roof=curve([(-1,1.2),(-.4,1.275),(.05,1.30),(.5,1.27),(1.0,1.16),(1.5,1.0),(2,.84)]),crown=.07,k=.13,
            wf=curve([(.82,-.88),(.98,-.64),(1.12,-.40),(1.27,-.10),(1.36,.1)]),wr=curve([(.80,1.98),(.92,1.70),(1.06,1.36),(1.18,1.0),(1.28,.6),(1.36,.2)]),zs=.05,
            side=[[(-.60,.94),(-.20,1.195),(.10,1.225),(.32,1.215),(.36,.94)],[(.43,.94),(.40,1.205),(.72,1.13),(1.03,.985),(.98,.94)]],front=[(-.66,.89),(-.52,1.225),(.52,1.225),(.66,.89)],back=[(-.53,.99),(-.42,1.195),(.42,1.195),(.53,.99)]),
        cuts=[lambda x,y,z:np.maximum(rpoly(np.abs(x),y,[(-.4,.16),(-.4,.36),(.5,.36),(.62,.32),(.68,.16)],.02),1.92-bow(x)-z),lambda x,y,z:np.maximum(rpoly(np.abs(x),y,[(.25,.26),(.25,.37),(.56,.38),(.60,.26)],.03),z+1.94-fb(x))],nb=2700)
    p['decal']+=[dict(pts=[(-.80,.60),(.80,.60),(.80,.665),(-.80,.665)],proj='rear',c='#e8060a',m=dict(rough=.16,glow=.14),r=.03,lift=.010,step=.07,two=0)]
    head_round(p,[(.655,.655,.088)],ringc='#c9d0dc')
    p['part']=[plate(2.075,.50,.19),mirrors(.88,.965,-.45,.68),slab(lambda x,y:rpoly(np.abs(x),y,[(-.4,.16),(-.4,.37),(.5,.37),(.63,.32),(.69,.16)],.02),lambda x,y:1.965-bow(x)+(y-.3)*.3,(-.8,.13,1.7),(.8,.4,2.1),'#101116',.02,160)]
    p['raw']+=[(extr(foil(1.74,1.005,.40,.055,.12),-.60,.60,10,lambda x:-.05*(x/.6)**2,lambda x:1-.35*np.abs(x/.6)**3),'#ffffff',dict(rough=.25,metal=.1,paint=1),1),(join([bx((.36,.94,1.70),(.018,.075,.10),.008)]),'#ffffff',dict(rough=.25,metal=.1,paint=1))]
    exhaust(p,.42,.30,.050,2.06)
    p['patch']=[dict(f=lambda x,y,z:np.maximum(y-.21,np.abs(z)-.80),t=.012,lo=(-1.1,.08,-.9),hi=(1.1,.25,.9),h=.02,n=90,c='#14151a',m=dict(rough=.55))]
    p['seams']=[([(-.62,.84),(-.70,.55),(-.64,.30)],'side'),([(.40,.92),(.45,.62),(.36,.30),(-.64,.30)],'side'),([(.50,-.92),(.44,-1.5),(.30,-1.85),(0,-1.93)],'top')]
    return Car(p),dict(wheel='w0',wheels=[(s*.79,.345,z,.345,1) for z in(zf,zr) for s in(-1,1)],lights=[.62,.63,2.0])

def wedge():
    """번쩍이: 납작한 세모 슈퍼카와 큰 날개"""
    zf,zr=-1.36,1.30; bow=lambda x:.12*(np.abs(x)/.9)**2.4; fb=lambda x:.40*(np.abs(x)/.9)**2
    p=dict(L=2.35,zf=zf,zr=zr,wy=.35,wr=.35,ar=.392,rw=.02,raw=[],decal=[],round=.055,kr=.04,kf=.05,c2='#17181d',
        plan=curve([(-2.35,.55),(-2.0,.80),(-1.7,.90),(-1.36,.955),(-.7,.90),(-.1,.90),(.6,.97),(1.3,1.02),(1.9,.99),(2.3,.92)]),side=curve([(-.75,.90),(-.45,.98),(-.2,1.0),(-.06,.99),(.05,.955),(.15,.90)]),
        belt=curve([(-2.3,.55),(-1.3,.68),(0,.80),(1.3,.93),(2.3,.95)]),top=curve([(-2.35,.40),(-2.0,.49),(-1.36,.69),(-.8,.77),(0,.88),(.8,.97),(1.5,.985),(2.0,.97),(2.3,.98)]),crown=.03,ain=.66,fender=[(-1.36,.42,.80,.20,.17),(1.3,.6,.80,.2,.05)],
        rear=curve([(.1,1.95),(.25,2.05),(.40,2.20),(.55,2.24),(.66,2.20),(.80,2.18),(.92,2.23),(1.0,2.26)]),rbow=.12,front=curve([(.1,-2.22),(.2,-2.33),(.32,-2.34),(.45,-2.20),(.6,-1.95)]),fbow=.40,bottom=curve([(-2.3,.16),(0,.14),(1.6,.16),(2.2,.27)]),
        cab=dict(y0=.76,y1=1.19,z0=-1.65,z1=1.9,zc=0,w0=.76,lean=.62,taper=.12,taperf=.20,roof=curve([(-1,1.06),(-.4,1.115),(.1,1.135),(.6,1.12),(1.2,1.05),(1.8,.95)]),crown=.04,k=.05,
            wf=curve([(.70,-1.46),(.84,-1.08),(.98,-.68),(1.10,-.28),(1.2,.05)]),wr=curve([(.90,1.86),(.98,1.45),(1.05,1.05),(1.12,.6),(1.2,.2)]),zs=.1,
            side=[[(-.72,.90),(-.25,1.045),(.22,1.075),(.36,.93),(-.1,.90)]],front=[(-.66,.80),(-.44,1.085),(.44,1.085),(.66,.80)],back=[(-.46,.985),(-.38,1.085),(.38,1.085),(.46,.985)]),
        cuts=[lambda x,y,z:np.maximum(rpoly(np.abs(x),y,[(-.4,.66),(-.4,.89),(.86,.89),(.93,.80),(.88,.70)],.02),2.09-bow(x)-z),lambda x,y,z:np.maximum(rpoly(np.abs(x),y,[(-.4,.14),(-.4,.42),(.52,.42),(.70,.30),(.76,.14)],.02),1.96-bow(x)-z),
              lambda x,y,z:np.maximum(rpoly(np.abs(x),y,[(.24,.22),(.30,.33),(.70,.42),(.74,.24)],.02),z+2.02-fb(x)),lambda x,y,z:np.maximum(rpoly(z,y,[(.40,.44),(.62,.80),(.90,.84),(.80,.44)],.02),.86-np.abs(x))],nb=3000)
    tail=[(.34,.775),(.40,.815),(.80,.815),(.84,.775),(.80,.735),(.40,.735)]
    p['raw']+=[((lambda m:(m[0]+np.stack([0*m[0][:,0],0*m[0][:,0],-bow(m[0][:,0])],1),m[1],m[2]))(join([bx((.60,.80,2.165),(.24,.014,.02)),bx((.60,.745,2.165),(.24,.014,.02)),bx((.365,.772,2.165),(.014,.04,.02)),bx((.60,.772,2.165),(.014,.04,.02)),bx((.835,.772,2.165),(.014,.04,.02))])),'#e8060a',dict(rough=.2,glow=.2)),
        (join([bx((x,.25,1.97),(.011,.10,.13)) for x in(-.44,-.22,0,.22,.44)]),'#2a2d38',dict(rough=.5),1),
        (join([bx((.62,1.10,1.98),(.022,.17,.10),.01)]),BLACK,dict(rough=.4)),(join([bx((.93,1.27,2.04),(.012,.075,.20),.006)]),BLACK,dict(rough=.4))]
    exhaust(p,.13,.52,.062,2.20)
    p['part']=[slab(lambda x,y:rpoly(np.abs(x),y,[(-.3,.65),(-.3,.90),(.87,.90),(.945,.80),(.89,.69)],.02),lambda x,y:2.13-bow(x),(-1,.6,1.9),(1,.93,2.3),BLACK,.018,200),plate(2.225,.60,.17),mirrors(.93,.93,-.72,.74),
        slab(lambda x,y:rpoly(np.abs(x),y,[(-.4,.14),(-.4,.43),(.52,.43),(.71,.30),(.77,.14)],.02),lambda x,y:1.98-bow(x)+(y-.3)*.3,(-.85,.12,1.8),(.85,.46,2.1),'#101116',.02,160),
        slab(lambda x,y:rpoly(np.abs(x),y,[(.22,.20),(.29,.34),(.71,.43),(.75,.22)],.02),lambda x,y:-2.03+fb(x),(-.8,.18,-2.3),(.8,.46,-1.4),'#101116',.02,200)]
    p['raw']+=[(extr(foil(2.05,1.29,.33,.055,.16),-.93,.93,8,lambda x:-.03*(x/.9)**2),'#ffffff',dict(rough=.25,metal=.1,paint=1),1)]
    p['decal']+=[dict(pts=[(.44,.505),(.66,.60),(.86,.665),(.84,.60),(.62,.525)],proj='front',c='#fffbe8',m=dict(rough=.1,glow=.5),r=.01,lift=.008,step=.05,two=1),
        dict(pts=[(-.38,1.0),(.38,1.0),(.52,1.85),(-.52,1.85)],proj='top',c=BLACK,m=dict(rough=.4),r=.05,step=.12,two=0,on='cab')]
    p['patch']=[dict(f=lambda x,y,z:np.maximum(y-.235,np.abs(z)-.92),t=.014,lo=(-1.1,.08,-1.0),hi=(1.1,.27,1.0),h=.02,n=100,c='#14151a',m=dict(rough=.5))]
    p['seams']=[([(-.78,.80),(-.84,.55),(-.70,.28)],'side'),([(.36,.90),(.30,.62),(.36,.28),(-.70,.28)],'side'),([(.62,-1.2),(.50,-1.75),(0,-1.98)],'top')]
    return Car(p),dict(wheel='w1',c2='#17181d',wheels=[(s*.82,.35,z,.35,1.08) for z in(zf,zr) for s in(-1,1)],lights=[.62,.775,2.15])

def police():
    """경찰차: 번쩍이는 등이 달린 세단"""
    zf,zr=-1.42,1.38; bow=lambda x:.13*(np.abs(x)/.9)**2.4; fb=lambda x:.24*(np.abs(x)/.9)**2.2
    p=dict(L=2.4,zf=zf,zr=zr,wy=.35,wr=.35,ar=.395,rw=0,raw=[],decal=[],round=.10,kr=.07,kf=.08,c2='#f4f6fa',
        plan=curve([(-2.4,.78),(-2.1,.87),(-1.42,.935),(-.6,.915),(.4,.915),(1.38,.95),(2.0,.925),(2.4,.85)]),side=SIDEF,belt=curve([(-2.4,.72),(0,.86),(1.4,.92),(2.4,.92)]),
        top=curve([(-2.45,.66),(-2.2,.74),(-1.4,.82),(-.8,.88),(.4,.95),(1.5,.985),(2.1,1.0),(2.4,1.02)]),crown=.04,fender=[(-1.42,.7,.74,.18,.03),(1.38,.6,.78,.18,.02)],
        rear=curve([(.1,2.1),(.28,2.22),(.42,2.31),(.56,2.32),(.62,2.27),(.86,2.25),(.95,2.29),(1.02,2.33)]),rbow=.13,front=curve([(.12,-2.16),(.30,-2.30),(.48,-2.33),(.66,-2.28),(.78,-2.18)]),fbow=.24,bottom=curve([(-2.4,.20),(0,.17),(2.0,.21),(2.4,.27)]),
        cab=dict(y0=.90,y1=1.52,z0=-1.2,z1=2.0,zc=.2,w0=.77,lean=.34,taper=.04,taperf=.10,roof=curve([(-1,1.30),(-.4,1.40),(.1,1.43),(.7,1.42),(1.2,1.32),(1.6,1.2)]),crown=.05,k=.10,
            wf=curve([(.88,-1.02),(1.05,-.74),(1.22,-.46),(1.38,-.18),(1.5,.0)]),wr=curve([(.92,1.72),(1.08,1.48),(1.24,1.24),(1.38,.98),(1.5,.7)]),
            side=[[(-.78,.985),(-.32,1.30),(.28,1.34),(.28,.985)],[(.35,.985),(.35,1.34),(.80,1.32),(1.12,1.16),(1.28,.985)]],front=[(-.69,.94),(-.55,1.35),(.55,1.35),(.69,.94)],back=[(-.64,1.03),(-.53,1.33),(.53,1.33),(.64,1.03)]),
        cuts=[lambda x,y,z:np.maximum(rpoly(np.abs(x),y,[(-.4,.50),(-.4,.64),(.50,.64),(.42,.50)],.03),z+2.20-fb(x))],nb=2500)
    p['part']=[plate(2.265,.74,.20),mirrors(.93,1.02,-.66,.74),slab(lambda x,y:rpoly(np.abs(x),y,[(-.4,.49),(-.4,.65),(.51,.65),(.43,.49)],.03),lambda x,y:-2.21+fb(x),(-.7,.47,-2.4),(.7,.68,-2.0),'#101116',.018,120)]
    box_tail(p,[(.42,.83,.68,.84)]); p['decal']+=[dict(pts=[(.44,.60),(.80,.62),(.84,.74),(.50,.71)],proj='front',c='#1c212c',m=dict(rough=.12,metal=.3),r=.03,lift=.010,step=.07,two=1),dict(pts=[(.50,.635),(.76,.65),(.79,.715),(.54,.695)],proj='front',c='#fffbe8',m=dict(rough=.1,glow=.5),r=.03,lift=.016,step=.07,two=1),
        dict(pts=[(-.74,.35),(-.76,.80),(.90,.83),(.88,.35)],proj='side',c='#ffffff',m=dict(rough=.26,metal=.1,paint=2),r=.02,lift=.007,step=.13)]
    B=lambda x0:join([bx((x0,1.52,.18),(.27,.062,.10),.02)])
    p['raw']+=[(join([bx((0,1.455,.18),(.60,.018,.09),.008)]),'#20222a',dict(rough=.4),1),(join([bx((0,1.515,.18),(.05,.055,.095),.01)]),'#d8dde6',dict(rough=.3,metal=.5),1),(B(.33),'#ff1420',dict(rough=.12,glow=.62),1),(B(-.33),'#1450ff',dict(rough=.12,glow=.62),1),
        (join([bx((0,.40,2.315),(.60,.035,.03),.01)]),BLACK,dict(rough=.5),1),(join([bx((0,.40,-2.33),(.58,.04,.03),.01)]),BLACK,dict(rough=.5),1)]
    exhaust(p,.55,.29,.042,2.22)
    p['patch']=[dict(f=lambda x,y,z:np.maximum(y-.235,np.abs(z)-.95),t=.012,lo=(-1.1,.08,-1.0),hi=(1.1,.27,1.0),h=.02,n=90,c='#14151a',m=dict(rough=.55))]
    p['seams']=[([(-.78,.90),(-.84,.60),(-.76,.32)],'side'),([(.31,.97),(.31,.34),(-.76,.32)],'side'),([(1.18,.94),(.94,.70),(.90,.36),(.31,.34)],'side'),([(.68,-1.1),(.66,-2.1)],'top'),([(.70,1.8),(.72,2.22)],'top')]
    return Car(p),dict(wheel='w2',c2='#f4f6fa',wheels=[(s*.785,.35,z,.35,.95) for z in(zf,zr) for s in(-1,1)],lights=[.62,.76,2.24])

def suv():
    """왕바퀴: 큰 바퀴와 뒤에 매단 바퀴가 있는 지프"""
    zf,zr=-1.20,1.16; bow=lambda x:.04*(np.abs(x)/.9)**2.4; fb=lambda x:.06*(np.abs(x)/.9)**2.2
    p=dict(L=2.0,zf=zf,zr=zr,wy=.47,wr=.47,ar=.535,rw=0,raw=[],decal=[],round=.07,kr=.06,kf=.06,flare=.07,ain=.56,c2='#ffffff',wellin=.02,
        plan=curve([(-2.0,.83),(-1.7,.885),(-1.2,.90),(0,.90),(1.2,.90),(1.8,.885),(2.0,.86)]),side=curve([(-.75,.97),(-.3,1.0),(0,1.0),(.2,.985)]),belt=lambda z:1.10+0*z,
        top=curve([(-2.05,1.02),(-1.8,1.07),(-1.2,1.11),(-.7,1.14),(0,1.16),(2,1.17)]),crown=.03,fender=[(-1.2,.55,.80,.14,.02)],
        rear=curve([(.3,1.80),(.5,1.86),(.8,1.88),(1.17,1.88)]),rbow=.04,front=curve([(.35,-1.84),(.6,-1.90),(.9,-1.90),(1.05,-1.86)]),fbow=.06,bottom=curve([(-2,.44),(0,.38),(2,.44)]),
        cab=dict(y0=1.12,y1=1.90,z0=-1.0,z1=2.0,zc=.6,w0=.845,lean=.13,taper=.01,taperf=.02,roof=lambda z:1.79-.03*((z-.5)/1.2)**2,crown=.04,k=.10,
            wf=curve([(1.1,-.72),(1.35,-.60),(1.6,-.48),(1.8,-.38)]),wr=curve([(1.1,1.84),(1.45,1.81),(1.8,1.76)]),sf=.9,sr=1,
            side=[[(-.56,1.21),(-.42,1.66),(.22,1.67),(.22,1.21)],[(.31,1.21),(.31,1.67),(.94,1.67),(.94,1.21)],[(1.03,1.21),(1.03,1.67),(1.62,1.66),(1.66,1.21)]],front=[(-.74,1.21),(-.68,1.67),(.68,1.67),(.74,1.21)],back=[(-.70,1.25),(-.66,1.65),(.66,1.65),(.70,1.25)]),cuts=[],nb=2300)
    V,F,N=wheel_mesh(.40,.24); 
    p['part']=[mirrors(.98,1.27,-.52,.78),plate(1.905,.62,.17)]
    p['raw']+=[((np.stack([V[:,1],V[:,2]+1.12,V[:,0]+2.00],1),F,np.stack([N[:,1],N[:,2],N[:,0]],1)),'#1b1c21',dict(rough=.85),1),(rev([(.25,.02),(.24,.035),(.05,.06),(0,.06)],(0,1.12,2.085),20),'#ffffff',dict(rough=.3,paint=1),1),
        (join([bx((0,.50,1.93),(.86,.075,.07),.03)]),'#24262e',dict(rough=.6),1),(join([bx((0,.52,-1.97),(.86,.085,.08),.03)]),'#24262e',dict(rough=.6),1),
        (join([bx((.80,.86,1.885),(.055,.13,.025),.012)]),'#e8060a',dict(rough=.16,glow=.16)),(join([bx((.925,.42,.0),(.05,.03,.66),.012)]),'#24262e',dict(rough=.6)),
        (join([bx((s*.62,1.845,.55),(.025,.025,.95)) for s in(-1,1)]+[bx((0,1.86,z),(.66,.018,.03)) for z in(-.35,.1,.55,1.0,1.45)]),'#1b1c21',dict(rough=.5),1),
        (join([bx((x,1.90,-.42),(.085,.065,.05),.015) for x in(-.45,-.15,.15,.45)]),'#24262e',dict(rough=.4),1),(join([bx((x,1.90,-.475),(.065,.045,.008)) for x in(-.45,-.15,.15,.45)]),'#fffbe8',dict(rough=.1,glow=.55),1),
        (join([bx((x,.82,-1.905),(.028,.17,.012)) for x in(-.36,-.24,-.12,0,.12,.24,.36)]),'#101116',dict(rough=.6),1)]
    for q in(1,): p['raw']+=[(rev(lamp(.125,.035),(.62,.84,-1.875),18,True),'#fffbe8',dict(rough=.12,glow=.5)),(rev(ring(.125,.02,.03),(.62,.84,-1.875),18,True),'#24262e',dict(rough=.3,metal=.4))]
    p['seams']=[([(-.62,1.14),(-.62,.62)],'side'),([(.265,1.16),(.265,.46),(-.55,.46)],'side'),([(.985,1.16),(.90,1.0)],'side'),([(.70,-.85),(.72,-1.84)],'top')]
    return Car(p),dict(wheel='w3',wheels=[(s*.86,.47,z,.47,1.35) for z in(zf,zr) for s in(-1,1)],lights=[.80,.86,1.92])
def wheel_mesh(r,w):
    R=r*.62; h=w/2; return revolve([(R,-h),(r*.93,-h),(r,-h*.6),(r,h*.6),(r*.93,h),(R,h)],24)

class Raw: # 직접 조립한 차
    def __init__(s,L): s.m=Model(); s.p=dict(L=L)
def formula():
    """레이서: 바퀴가 밖으로 나온 경주차"""
    c=Raw(2.55); H=.012; zf,zr=-1.62,1.48
    wid=curve([(-2.45,.10),(-1.9,.15),(-1.2,.24),(-.5,.34),(.2,.36),(1.0,.30),(1.7,.20),(2.1,.14)]); top=curve([(-2.45,.30),(-1.9,.42),(-1.2,.56),(-.6,.66),(-.2,.68),(.35,.80),(.8,.80),(1.4,.66),(1.9,.54),(2.1,.48)])
    def tub(x,y,z):
        ax=np.abs(x); d=smax((ax-wid(z))*.95,(y-top(z)+.10*(ax/.35)**2)*.95,.12); d=smax(d,.16-y,.06); d=smax(d,np.abs(z+.18)-2.26,.10)
        return smax(d,-ellipsoid(x,y,z,(0,.76,-.10),(.235,.26,.44)),.03) # 운전석
    pod=lambda x,y,z:smax(smax(np.abs(np.abs(x)-.52)-(.27-.16*np.clip((z-.3)/1.3,0,1)**1.5),np.abs(y-.36)-(.21-.08*np.clip((z-.2)/1.4,0,1)),.12),np.abs(z-.62)-.92,.12)
    air=lambda x,y,z:smax(smax(np.abs(x)-(.17-.10*np.clip((z-.5)/1.2,0,1)),y-curve([(.2,1.02),(.5,1.03),(1.0,.92),(1.6,.72),(2,.5)])(z),.08),np.maximum(.30-z,z-1.9),.05)
    body=lambda x,y,z:smin(smin(tub(x,y,z),pod(x,y,z),.10),smax(air(x,y,z),.4-y,.02),.06)
    fw=lambda x,y,z:np.minimum(smax(np.abs(y-.17-.05*(np.abs(x)/.9)**2-.12*(z+2.32)*-1*0)-.018,box2(x,z,0,-2.36,.88,.16,.05),.02),smax(np.abs(y-.25+.35*(z+2.22))-.014,np.maximum(np.abs(np.abs(x)-.56)-.31,np.abs(z+2.22)-.09),.02))
    rwg=lambda x,y,z:np.minimum(smax(np.abs(y-.98+.25*(z-2.06)*-1)-.020,box2(x,z,0,2.06,.60,.17,.04),.02),smax(np.abs(y-1.06-.7*(z-2.17))-.014,np.maximum(np.abs(x)-.60,np.abs(z-2.17)-.07),.02))
    halo=lambda x,y,z:np.minimum(np.maximum(np.sqrt((np.hypot(x/.27,(z+.10)/.47)-1)**2*.09+(y-.93)**2)-.026,-.05-(.42-z)),capsule(x,y,z,(0,.93,-.57),(0,.66,-.74),.022))
    allf=lambda x,y,z:np.minimum(np.minimum(body(x,y,z),fw(x,y,z)),np.minimum(rwg(x,y,z),halo(x,y,z)))
    A=lambda m:ao(allf,m[0],m[2]); P=dict(rough=.24,metal=.15,paint=1); K=dict(rough=.5)
    def put(m,col,mt): c.m.add(m,col,ao=A(m),**mt)
    put(mesh(body,(-.95,.1,-2.5),(.95,1.1,2.15),.014,3300),'#ffffff',P); put(join([extr(foil(-2.36,.175,.32,.04,.10),-.90,.90,8,lambda x:.05*(x/.9)**2),extr(foil(-2.20,.25,.17,.03,.42),-.88,-.24,3,lambda x:.05*(x/.9)**2),extr(foil(-2.20,.25,.17,.03,.42),.24,.88,3,lambda x:.05*(x/.9)**2)]),'#ffffff',dict(P,paint=2)); put(join([extr(foil(2.06,.98,.34,.05,.18),-.61,.61,4),extr(foil(2.20,1.08,.16,.035,.75),-.61,.61,2)]),'#ffffff',dict(P,paint=2)); put(mesh(halo,(-.4,.6,-.8),(.4,1.0,.5),.012,500),BLACK,K)
    put(join([bx((s*.62,1.0,2.10),(.012,.24,.22),.006) for s in(-1,1)]+[bx((s*.90,.24,-2.32),(.012,.10,.22),.006) for s in(-1,1)]+[bx((0,.74,2.0),(.02,.26,.08))]),BLACK,K)
    put(join([bx((0,.13,.2),(.62,.012,1.55))]),'#15161b',K)
    for s in(-1,1):
        L=[]
        for zc,y0 in((zf,.40),(zr,.42)):
            for dz,dy in((-.22,.06),(.22,.06),(-.18,-.10),(.18,-.10)):
                f=lambda x,y,z,s=s,zc=zc,dz=dz,dy=dy,y0=y0:capsule(x,y,z,(s*.16,y0+dy,zc+dz),(s*.78,.36+dy*.5,zc+dz*.2),.016); a=np.array([s*.16,y0+dy,zc+dz]); b=np.array([s*.78,.36+dy*.5,zc+dz*.2]); 
                d=b-a; l=np.linalg.norm(d); V,F,N=revolve([(.016,0),(.016,l)],6); ex=d/l; ey=np.cross(ex,[0,0,1.]); ey/=np.linalg.norm(ey); ez=np.cross(ex,ey); M=np.stack([ex,ey,ez]); L.append((V@M+a,F,N@M))
        put(join(L),'#20222a',K)
    # 운전사 헬멧, 등, 흡입구
    hel=lambda x,y,z:ellipsoid(x,y,z,(0,.84,.05),(.145,.155,.175)); put(mesh(hel,(-.2,.65,-.2),(.2,1.05,.3),.014,260),'#ffffff',dict(rough=.2,paint=2)); 
    vis=[(-.105,.80),(-.11,.88),(.11,.88),(.105,.80)]; put(decal(hel,vis,'front',.03,.004,.05),'#15161b',dict(rough=.08,metal=.4))
    put(join([bx((0,.985,.296),(.085,.045,.012))]),'#08080a',K); put(join([bx((0,.44,2.06),(.055,.075,.03),.01)]),'#ff0a0a',dict(rough=.2,glow=.8)); put(join([bx((s*.60,1.04,2.31),(.012,.13,.01)) for s in(-1,1)]),'#ff0a0a',dict(rough=.2,glow=.6))
    for s in(-1,1): put(join([bx((s*.55,.42,-.285),(.13,.09,.012))]),'#08080a',K)
    for x0 in(0,): put(decal(body,[(-.07,-2.3),(.07,-2.3),(.12,-.72),(-.12,-.72)],'top',.01,.008,.12),'#ffffff',dict(rough=.25,paint=2))
    put(join([bx((s*.42,.80,-.55),(.07,.035,.03),.01) for s in(-1,1)]),'#ffffff',dict(rough=.25,paint=2))
    return c,dict(wheel='w4',c2='#ffffff',wheels=[(s*.86,.34,zf,.34,1.05) for s in(-1,1)]+[(s*.86,.36,zr,.36,1.35) for s in(-1,1)],lights=[.60,.95,2.3])

def dino():
    """공룡차: 등에 뿔이 난 초록 공룡 자동차"""
    zf,zr=-1.02,1.00; bow=lambda x:.24*(np.abs(x)/.9)**2.2; fb=lambda x:.26*(np.abs(x)/.9)**2.2
    p=dict(L=1.95,zf=zf,zr=zr,wy=.37,wr=.37,ar=.42,rw=0,raw=[],decal=[],round=.20,kr=.16,kf=.18,flare=.06,c2='#ffe27a',
        plan=curve([(-1.95,.70),(-1.6,.84),(-1.02,.92),(0,.90),(1.0,.94),(1.6,.86),(1.95,.70)]),side=curve([(-.8,.88),(-.5,.97),(-.2,1.0),(.05,.98),(.2,.9)]),belt=lambda z:.86+0*z,
        top=curve([(-2.0,.76),(-1.6,.90),(-1.0,.97),(-.5,1.0),(.5,1.0),(1.2,.98),(1.7,.90),(1.95,.80)]),crown=.10,fender=[(-1.02,.5,.76,.18,.06),(1.0,.5,.78,.18,.06)],
        rear=curve([(.1,1.60),(.3,1.74),(.5,1.82),(.7,1.82),(.9,1.72),(1.05,1.55)]),rbow=.24,front=curve([(.1,-1.70),(.3,-1.86),(.5,-1.92),(.7,-1.90),(.9,-1.76)]),fbow=.26,bottom=curve([(-2,.24),(0,.18),(2,.26)]),
        cab=dict(y0=.94,y1=1.66,z0=-1.1,z1=1.6,zc=.1,w0=.76,lean=.34,taper=.10,taperf=.22,roof=curve([(-1,1.36),(-.3,1.53),(.15,1.56),(.6,1.50),(1.2,1.3)]),crown=.10,k=.20,
            wf=curve([(.92,-.84),(1.12,-.62),(1.32,-.40),(1.5,-.12),(1.6,.05)]),wr=curve([(.92,1.42),(1.12,1.24),(1.32,1.0),(1.5,.66),(1.6,.4)]),
            side=[[(-.56,1.06),(-.26,1.38),(.12,1.44),(.14,1.06)],[(.22,1.06),(.20,1.44),(.60,1.38),(.90,1.10),(.88,1.06)]],front=[(-.66,1.02),(-.50,1.43),(.50,1.43),(.66,1.02)],back=[(-.56,1.08),(-.42,1.39),(.42,1.39),(.56,1.08)]),cuts=[],nb=2500)
    round_lights(p,[(.56,.70,.105)],lambda x:1.835-bow(x)); O='#ff9a2e'
    # 등뿔, 꼬리, 눈, 이빨
    def spike(z,y,h,w,a=.35):
        tip=np.array([0,y+h,z+h*a]); V=[];F=[];N=[]
        base=[np.array([sx*.045,y-.05,z+sz*w]) for sx,sz in((-1,-1),(1,-1),(1,1),(-1,1))]
        for i in range(4):
            q=[base[i],tip,base[(i+1)%4]]; n=np.cross(q[1]-q[0],q[2]-q[0]); n/=np.linalg.norm(n); m=(q[0]+q[1]+q[2])/3-np.array([0,y,z]); 
            if n@m<0: q=[q[0],q[2],q[1]]; n=-n
            k=len(V); V+=q; N+=[n]*3; F.append((k,k+1,k+2))
        return np.array(V),np.array(F),np.array(N)
    p['raw']+=[(join([spike(-.10,1.53,.22,.13),spike(.22,1.55,.27,.14),spike(.56,1.49,.25,.14),spike(1.56,.93,.20,.12)]),O,dict(rough=.45),1),
        (join([(lambda V,F,N,s=s:(V,F,N))(*bx((s*x,.545-.0*abs(x),-1.90+float(fb(x))),(.045,.05,.02),.012)) for s in(-1,1) for x in(.07,.20,.33,.46)]),'#ffffff',dict(rough=.3),1)]
    eye=lambda x,y,z:ellipsoid(np.abs(x),y,z,(.50,1.03,-1.22),(.185,.20,.19)); 
    tail=lambda x,y,z:np.sqrt(x*x+(y-(.62+.32*np.clip((z-1.7)/.75,0,1)**1.6))**2)-(.17*np.clip(1-(z-1.6)/.90,0.02,1)**.8)
    p['part']=[mirrors(.92,1.12,-.50,.72),dict(f=eye,lo=(-.75,.8,-1.45),hi=(.75,1.28,-1.0),h=.016,n=420,c='#ffffff',m=dict(rough=.12)),
        dict(f=lambda x,y,z:np.maximum(tail(x,y,z),np.maximum(1.55-z,z-2.46)),lo=(-.25,.4,1.5),hi=(.25,1.1,2.5),h=.016,n=360,c='#ffffff',m=dict(rough=.3,paint=1)),
        dict(f=lambda x,y,z:ellipsoid(np.abs(x),y,z,(.17,.86,-1.72),(.045,.030,.04)),lo=(-.3,.8,-1.85),hi=(.3,.95,-1.6),h=.009,n=60,c='#14351f',m=dict(rough=.5))]
    p['decal']+=[dict(pts=[(-.56,.60),(.56,.60),(.44,.49),(0,.44),(-.44,.49)],proj='front',c='#5b1420',m=dict(rough=.5),r=.03,lift=.008,step=.07,two=0)]
    ev,ef,en=decal(eye,circle(.47,1.04,.10),'front',.004,.006,.04); p['raw']+=[((ev,ef,en),'#15161b',dict(rough=.08))]; g=decal(eye,circle(.505,1.085,.035),'front',.004,.012,.04); p['raw']+=[(g,'#ffffff',dict(rough=.1,glow=.3))]
    for cx,cz,r in((.30,-.98,.09),(.52,-.72,.06),(.34,1.45,.08),(.60,1.28,.06)): p['decal']+=[dict(pts=circle(cx,cz,r),proj='top',c='#ffffff',m=dict(rough=.3,paint=2),r=.004,lift=.009,step=.06,two=1)]
    p['patch']=[dict(f=lambda x,y,z:np.maximum(y-.27,np.abs(z)-.62),t=.014,lo=(-1.1,.1,-.8),hi=(1.1,.3,.8),h=.02,n=80,c='#1c3a24',m=dict(rough=.55))]
    p['seams']=[([(-.56,.98),(-.60,.60),(-.52,.36)],'side'),([(.18,1.03),(.18,.62),(.12,.36),(-.52,.36)],'side')]
    return Car(p),dict(wheel='w2',c2='#ffe27a',wheels=[(s*.79,.37,z,.37,1.05) for z in(zf,zr) for s in(-1,1)],lights=[.56,.70,1.8])

CARS=dict(sport=sport,muscle=muscle,round=round_,wedge=wedge,police=police,suv=suv,formula=formula,dino=dino)
WHEELS=dict(w0=lambda:wheel(),w1=lambda:wheel(rim='#8f97a8',spokes=10,style=0),w2=lambda:wheel(rim='#d5dae3',spokes=6,style=1),w3=lambda:wheel(rim='#6d7484',spokes=6,style=0),w4=lambda:wheel(rim='#3a3e4a',spokes=8,style=0),wl=wheel_lite)

def one(k):
    t=time.time(); c,info=CARS[k]()
    if isinstance(c,Car): c.build()
    info=dict(info,wheels=[[round(float(v),3) for v in q] for q in info['wheels']],wr0=.345,L=c.p['L'],lights=info.get('lights',[.6,.735,2.1]))
    return k,(c.m,info),f"{k} {time.time()-t:.1f}초 {len(np.vstack(c.m.V))}점 {sum(len(f) for f in c.m.F)}면"

if __name__=='__main__':
    from multiprocessing import Pool
    names=[n for n in sys.argv[1:] if not n.endswith('.bin')] or list(CARS); out=next((n for n in sys.argv[1:] if n.endswith('.bin')),OUT)
    models={k:(f(),{}) for k,f in WHEELS.items()}
    with Pool(4) as pool:
        for k,m,msg in pool.imap(one,names): models[k]=m; print(msg)
    print(write(out,models)[1],'바이트')
