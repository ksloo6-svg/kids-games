"""자동차·소품 모델 도구. 거리 함수(SDF)로 모양을 만들고 삼각형으로 바꿔 작은 파일로 묶는다.
좌표: x 오른쪽, y 위, z 뒤쪽(차는 -z를 본다). 단위 m.
한 점의 정보: 위치, 법선, 색(rgb)+가려짐(ao), 재질(거칠기, 금속, 빛남, 칠하는 곳 번호)."""
import numpy as np, subprocess, tempfile, os
from scipy.interpolate import PchipInterpolator, CubicSpline
from skimage.measure import marching_cubes

# ---------- 섞기 ----------
def smax(a,b,k):
    if k<=0: return np.maximum(a,b)
    h=np.maximum(k-np.abs(a-b),0)/k
    return np.maximum(a,b)+h*h*k*.25
def smin(a,b,k): return -smax(-a,-b,k)
def curve(pts,smooth=True):
    p=np.array(pts,float); f=(PchipInterpolator if smooth else CubicSpline)(p[:,0],p[:,1],extrapolate=True)
    lo,hi=p[0,0],p[-1,0]
    return lambda t:f(np.clip(t,lo,hi))
def gauss(t,c,w): return np.exp(-((t-c)/w)**2)
# ---------- 기본 모양 ----------
def box(x,y,z,c,h,r=0):
    qx=np.abs(x-c[0])-h[0]+r; qy=np.abs(y-c[1])-h[1]+r; qz=np.abs(z-c[2])-h[2]+r
    return np.sqrt(np.maximum(qx,0)**2+np.maximum(qy,0)**2+np.maximum(qz,0)**2)+np.minimum(np.maximum(qx,np.maximum(qy,qz)),0)-r
def box2(a,b,ca,cb,ha,hb,r=0):
    qa=np.abs(a-ca)-ha+r; qb=np.abs(b-cb)-hb+r
    return np.sqrt(np.maximum(qa,0)**2+np.maximum(qb,0)**2)+np.minimum(np.maximum(qa,qb),0)-r
def cyl(a,b,l,ca,cb,rad,l0,l1,r=0):
    """축이 l 방향인 원기둥 (l0~l1), 모서리 둥글기 r"""
    qa=np.hypot(a-ca,b-cb)-rad+r; ql=np.abs(l-(l0+l1)/2)-(l1-l0)/2+r
    return np.sqrt(np.maximum(qa,0)**2+np.maximum(ql,0)**2)+np.minimum(np.maximum(qa,ql),0)-r
def ellipsoid(x,y,z,c,r):
    a=(x-c[0])/r[0]; b=(y-c[1])/r[1]; d=(z-c[2])/r[2]
    k=np.sqrt(a*a+b*b+d*d)+1e-9; k2=np.sqrt((a/r[0])**2+(b/r[1])**2+(d/r[2])**2)+1e-9
    return k*(k-1)/k2
def capsule(x,y,z,a,b,r):
    a=np.array(a,float); b=np.array(b,float); d=b-a
    t=np.clip(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/(d@d),0,1)
    return np.sqrt((x-a[0]-t*d[0])**2+(y-a[1]-t*d[1])**2+(z-a[2]-t*d[2])**2)-r
def poly2(a,b,pts,r=0):
    """2D 다각형까지의 거리. r이면 모서리를 둥글게"""
    P=np.array(pts,float); n=len(P); d=np.full(np.broadcast(a,b).shape,1e9); s=np.ones_like(d)
    for i in range(n):
        p=P[i]; q=P[i-1]; e=q-p; wa=a-p[0]; wb=b-p[1]
        t=np.clip((wa*e[0]+wb*e[1])/(e@e),0,1); d=np.minimum(d,(wa-e[0]*t)**2+(wb-e[1]*t)**2)
        c1=b>=p[1]; c2=b<q[1]; c3=e[0]*wb>e[1]*wa
        s=np.where((c1&c2&c3)|(~c1&~c2&~c3),-s,s)
    return s*np.sqrt(d)-r
def inset(pts,r):
    """둥근 모서리용: 다각형을 r만큼 안으로 줄인다 (볼록한 다각형)"""
    P=np.array(pts,float); n=len(P); area=0
    for i in range(n): area+=P[i-1][0]*P[i][1]-P[i][0]*P[i-1][1]
    sg=1 if area>0 else -1; out=[]
    for i in range(n):
        a,b,c=P[i-1],P[i],P[(i+1)%n]; u=(b-a)/np.linalg.norm(b-a); v=(c-b)/np.linalg.norm(c-b)
        nu=np.array([-u[1],u[0]])*sg; nv=np.array([-v[1],v[0]])*sg; m=nu+nv; m/=max(m@nu,.3); out.append(b+m*r)
    return out
def rpoly(a,b,pts,r): return poly2(a,b,inset(pts,r),r)

# ---------- 삼각형으로 ----------
def simplify(V,F,target):
    """tools/simplify.mjs(meshoptimizer)로 줄인다. MESHOPT_DIR = meshoptimizer를 설치한 폴더"""
    with tempfile.TemporaryDirectory() as d:
        a,b=d+'/a',d+'/b'; open(a,'wb').write(np.array([len(V),len(F)],'<u4').tobytes()+V.astype('<f4').tobytes()+F.astype('<u4').tobytes())
        subprocess.run(['node',os.path.join(os.path.dirname(os.path.abspath(__file__)),'simplify.mjs'),a,b,str(int(target))],check=True,cwd=os.environ.get('MESHOPT_DIR','.'))
        return np.fromfile(b,'<u4').reshape(-1,3).astype(np.int64)
def grad(f,p,e=.0025):
    g=np.zeros_like(p)
    for i in range(3):
        q=p.copy(); q[:,i]+=e; w=p.copy(); w[:,i]-=e
        g[:,i]=f(q[:,0],q[:,1],q[:,2])-f(w[:,0],w[:,1],w[:,2])
    return g/(np.linalg.norm(g,axis=1,keepdims=True)+1e-12)
def mesh(f,lo,hi,h,target,hide=None,sharp=0):
    """f<0 안쪽. lo~hi 상자를 h 간격으로 훑어 target개 정도의 삼각형으로. hide(p)<0인 면은 버린다(다른 부품 속)."""
    lo=np.array(lo,float); hi=np.array(hi,float); n=np.maximum(np.ceil((hi-lo)/h).astype(int)+1,4)
    ax=[lo[i]+np.arange(n[i])*h for i in range(3)]
    X,Y,Z=np.meshgrid(*ax,indexing='ij'); v=f(X,Y,Z).astype(np.float32)
    v=np.pad(v,1,constant_values=.05)
    if v.min()>=0: raise ValueError('빈 모양')
    V,F,_,_=marching_cubes(v,0); V=(V-1)*h+lo; F=F[:,::-1].astype(np.int64)
    # 바깥쪽을 보게
    q=F[::max(1,len(F)//3000)]; c=V[q].mean(1); nn=np.cross(V[q[:,1]]-V[q[:,0]],V[q[:,2]]-V[q[:,0]])
    if (nn*grad(f,c)).sum()<0: F=F[:,::-1]
    if target and len(F)>target:
        F=simplify(V,F,target); used=np.unique(F); m=-np.ones(len(V),int); m[used]=np.arange(len(used)); V=V[used]; F=m[F]
    # 표면으로 다시 붙이고 법선은 거리 함수에서
    for _ in range(2):
        g=grad(f,V); d=f(V[:,0],V[:,1],V[:,2]); V=V-g*np.clip(d,-h,h)[:,None]*.9
    if hide is not None: # 세 점이 모두 다른 부품 속이면 버린다 (먼저 줄이고 나서 버려야 가장자리가 매끈하다)
        c=V[F].mean(1); h1=hide(V[:,0],V[:,1],V[:,2])<=0; keep=~(h1[F].all(1)&(hide(c[:,0],c[:,1],c[:,2])<=0)); F=F[keep]
        used=np.unique(F); m=-np.ones(len(V),int); m[used]=np.arange(len(used)); V=V[used]; F=m[F]
    N=grad(f,V)
    if sharp: V,F,N=split_sharp(V,F,N,sharp)
    return V,F,N
def split_sharp(V,F,N,cosang=.6):
    """면 방향과 점 법선이 많이 다르면(각진 모서리) 그 면만 자기 법선을 쓰게 점을 나눈다"""
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12
    P=[];M=[];G=[];mp={}
    for i,t in enumerate(F):
        r=[]
        for v in t:
            if N[v]@fn[i]>=cosang: k=(v,)
            else: k=(v,)+tuple(np.round(fn[i]*2).astype(int))
            if k not in mp: mp[k]=len(P); P.append(V[v]); M.append(N[v] if len(k)==1 else fn[i])
            r.append(mp[k])
        G.append(r)
    return np.array(P),np.array(G),np.array(M)
def revolve(prof,seg,axis='x'):
    """돌려 만든 모양. prof=[(반지름,축위치)...] 각진 곳은 점을 두 번"""
    p=np.array(prof,float); t=np.arange(seg+1)/seg*2*np.pi; V=[];N=[];F=[];m=len(p)
    d=np.zeros_like(p)
    for i in range(m):
        a=p[max(i-1,0)]; b=p[min(i+1,m-1)]
        if i>0 and np.allclose(p[i],p[i-1]): a=p[i]
        if i<m-1 and np.allclose(p[i],p[i+1]): b=p[i]
        d[i]=b-a
    for k in range(seg+1):
        c,s=np.cos(t[k]),np.sin(t[k])
        for i in range(m):
            r,l=p[i]; V.append((l,r*c,r*s)); n=np.array([-d[i][0],d[i][1]*c,d[i][1]*s]); N.append(n/(np.linalg.norm(n)+1e-9))
    for k in range(seg):
        for i in range(m-1):
            if np.allclose(p[i],p[i+1]): continue
            a=k*m+i; b=a+1; c=a+m; e=c+1; F+=[(a,b,c),(b,e,c)]
    V,F,N=np.array(V),np.array(F),np.array(N)
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); 
    if (fn*N[F[:,0]]).sum()<0: F=F[:,::-1]
    return V,F,N

def rev(prof,at,seg=18,flip=False):
    """z축을 도는 작은 부품(전조등·배기구). prof=[(반지름,뒤쪽 길이)...], at=(x,y,z). flip이면 앞(-z)을 본다"""
    V,F,N=revolve(prof,seg); q=lambda a:np.stack([a[:,1],a[:,2],a[:,0]],1); V,N=q(V),q(N)
    if flip: V=V*[1,1,-1]; N=N*[1,1,-1]; F=F[:,::-1]
    return V+np.array(at,float),F,N
def seam(f,pts,proj,w=.009,lift=.002,step=.05,start=1.3,side=1):
    """차체 표면에 붙는 가는 틈 선. pts는 투영면 위의 꺾은선. proj: side(z,y) top(x,z) rear(x,y) front(x,y)"""
    P=[np.array(p,float) for p in pts]; L=[]
    for a,b in zip(P[:-1],P[1:]):
        n=max(1,int(np.ceil(np.linalg.norm(b-a)/step))); L+=[a+(b-a)*i/n for i in range(n)]
    L=np.array(L+[P[-1]]); d=np.gradient(L,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9; o=np.stack([-d[:,1],d[:,0]],1)*w/2
    Q=np.stack([L-o,L+o],1).reshape(-1,2); n=len(Q); s0=np.full(n,start)
    if proj=='side': D=np.array([-side,0,0.]); O=np.stack([np.full(n,start*side),Q[:,1],Q[:,0]],1)
    elif proj=='top': D=np.array([0,-1,0.]); O=np.stack([Q[:,0],np.full(n,start),Q[:,1]],1)
    elif proj=='rear': D=np.array([0,0,-1.]); O=np.stack([Q[:,0],Q[:,1],np.full(n,start+1.4)],1)
    else: D=np.array([0,0,1.]); O=np.stack([Q[:,0],Q[:,1],np.full(n,-start-1.4)],1)
    t=np.zeros(n)
    for _ in range(70): q=O+D*t[:,None]; t+=np.clip(f(q[:,0],q[:,1],q[:,2]),-.05,.12)*.7
    V=O+D*t[:,None]; N=grad(f,V); V=V+N*lift; F=[]
    for i in range(len(L)-1): a=2*i; F+=[(a,a+1,a+2),(a+1,a+3,a+2)]
    F=np.array(F); fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    F=np.where(((fn*N[F[:,0]]).sum(1)<0)[:,None],F[:,::-1],F); return V,F,N

def _cast(f,Q,proj,start,side=1):
    n=len(Q); st=np.full(n,start)
    if proj=='side': D=np.array([-side,0,0.]); O=np.stack([st*side,Q[:,1],Q[:,0]],1)
    elif proj=='top': D=np.array([0,-1,0.]); O=np.stack([Q[:,0],st,Q[:,1]],1)
    elif proj=='rear': D=np.array([0,0,-1.]); O=np.stack([Q[:,0],Q[:,1],st+1.4],1)
    else: D=np.array([0,0,1.]); O=np.stack([Q[:,0],Q[:,1],-st-1.4],1)
    t=np.zeros(n)
    for _ in range(90): q=O+D*t[:,None]; t+=np.clip(f(q[:,0],q[:,1],q[:,2]),-.05,.12)*.7
    V=O+D*t[:,None]; return V,grad(f,V)
def cast(f,Q,proj,start,side=1):
    """표면을 빗나간 점은 가운데로 조금씩 당겨서 다시 붙인다"""
    Q=Q.copy(); c=Q.mean(0); V,N=_cast(f,Q,proj,start,side)
    face={'side':lambda n:n[:,0]*side,'top':lambda n:n[:,1],'rear':lambda n:n[:,2],'front':lambda n:-n[:,2]}[proj]
    for _ in range(14):
        bad=(np.abs(f(V[:,0],V[:,1],V[:,2]))>.004)|(face(N)<.10)
        if not bad.any(): break
        Q[bad]+=(c-Q[bad])*.05; v,n=_cast(f,Q[bad],proj,start,side); V[bad]=v; N[bad]=n
    return V,N
def roundpoly(pts,r,k=5):
    P=np.array(pts,float); n=len(P); out=[]
    for i in range(n):
        a,b,c=P[i-1],P[i],P[(i+1)%n]; la,lc=np.linalg.norm(a-b),np.linalg.norm(c-b); q=min(r,la*.45,lc*.45); u=b+(a-b)/la*q; w=b+(c-b)/lc*q
        for t in np.linspace(0,1,k): out.append((1-t)**2*u+2*t*(1-t)*b+t*t*w)
    return np.array(out)
def decal(f,pts,proj,r=.05,lift=.004,step=.07,start=1.3,side=1,grow=0,ring=0):
    """2D 다각형을 표면에 붙인 조각 (창문·전조등·줄무늬). 테두리가 매끈하다"""
    from scipy.spatial import Delaunay
    B=roundpoly(inset(pts,-grow) if grow else pts,r+grow); E=[]
    for a,b in zip(B,np.roll(B,-1,0)):
        n=max(1,int(np.ceil(np.linalg.norm(b-a)/step))); E+=[a+(b-a)*i/n for i in range(n)]
    E=np.array(E); lo,hi=E.min(0),E.max(0); gx=np.arange(lo[0]+step*.5,hi[0],step); gy=np.arange(lo[1]+step*.5,hi[1],step*.87)
    G=np.array([(x+(step*.5 if j%2 else 0),y) for j,y in enumerate(gy) for x in gx]); 
    if len(G): G=G[poly2(G[:,0],G[:,1],E)<-step*.35]
    if ring: # 가운데가 빈 테: 유리 밑으로 ring만큼만 들어가고, 안쪽 끝은 유리보다 낮게 내린다
        t=np.roll(E,-1,0)-np.roll(E,1,0); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9; m=np.stack([-t[:,1],t[:,0]],1); n=len(E); i=np.arange(n); j=(i+1)%n
        if (E[:,0]*np.roll(E[:,1],-1)-np.roll(E[:,0],-1)*E[:,1]).sum()<0: m=-m
        Q=np.vstack([E,E+m*(grow+.007),E+m*(grow+ring)]); up=np.repeat([lift,lift,-.018],n)[:,None]
        T=np.vstack([np.vstack([np.stack([i+a,j+a,i+a+n],1),np.stack([j+a,j+a+n,i+a+n],1)]) for a in(0,n)])
    else:
        Q=np.vstack([E,G]) if len(G) else E; T=Delaunay(Q).simplices; c=Q[T].mean(1); T=T[poly2(c[:,0],c[:,1],E)<1e-4]; up=lift
    V,N=cast(f,Q,proj,start,side); V=V+N*up; fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]])
    T=np.where(((fn*N[T[:,0]]).sum(1)<0)[:,None],T[:,::-1],T); return V,T.astype(np.int64),N

def tuck(f,q,proj,keep,step=.008,mx=.30):
    """창문 다각형을 표면이 돌아서는 모서리(기둥·지붕 끝)에 닿기 전까지 당긴다. keep: 가운데 방향의 몇 배까지 허락할지"""
    q=np.array(q,float); c=q.mean(0); ax={'side':(0,(2,1)),'front':(2,(0,1)),'rear':(2,(0,1))}[proj]; n=len(q)
    for _ in range(int(mx/step)):
        t=np.tile(np.linspace(0,1,9)[:-1],n); i=np.repeat(np.arange(n),8); j=(i+1)%n; P=q[i]+(q[j]-q[i])*t[:,None]
        _,N=cast(f,np.vstack([P,c]),proj,1.3); N,N0=N[:-1],N[-1]; bad=np.where(np.abs(N[:,ax[0]])<keep*abs(N0[ax[0]]))[0]
        if not len(bad): break
        mv=set()
        for k in bad:
            d=np.abs(N[k]-N0)[list(ax[1])]; a=int(d[1]>d[0]*(3 if proj=='side' else 1))
            if t[k]<.7: mv.add((int(i[k]),a))
            if t[k]>.3: mv.add((int(j[k]),a))
        for v,a in mv: q[v,a]+=step*np.sign(c[a]-q[v,a])
    return [tuple(v) for v in q]

def bx(c,h,r=0,taper=1):
    """각진 상자 (면마다 법선). r이면 모서리를 비스듬히 깎은 상자"""
    V=[];F=[];N=[]
    for a in range(3):
        for sg in(-1,1):
            u,v=(a+1)%3,(a+2)%3; k=len(V)
            for i,j in((-1,-1),(1,-1),(1,1),(-1,1)):
                p=[0,0,0]; p[a]=sg*h[a]; p[u]=i*(h[u]-r); p[v]=j*(h[v]-r); V.append([p[0]+c[0],p[1]+c[1],p[2]+c[2]]); n=[0,0,0]; n[a]=sg; N.append(n)
            F+=[(k,k+1,k+2),(k,k+2,k+3)] if sg>0 else [(k,k+2,k+1),(k,k+3,k+2)]
    return np.array(V,float),np.array(F),np.array(N,float)
def extr(prof,x0,x1,nx=6,bend=lambda x:0*x,taper=lambda x:1+0*x):
    """날개: 옆모양 prof=[(z,y)...] (반시계)을 x0~x1로 늘인다. bend(x)만큼 위로 휜다"""
    P=np.array(prof,float); n=len(P); c=P.mean(0); d=np.roll(P,-1,0)-np.roll(P,1,0); nn=np.stack([d[:,1],-d[:,0]],1); nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9
    if ((P-c)*nn).sum()<0: nn=-nn
    V=[];N=[];F=[]; X=np.linspace(x0,x1,nx+1)
    for x in X:
        t=float(taper(x)); Q=c+(P-c)*t
        for (z,y),(a,b) in zip(Q,nn): V.append((x,y+float(bend(x)),z)); N.append((0,b,a))
    for i in range(nx):
        for j in range(n): a=i*n+j; b=i*n+(j+1)%n; F+=[(a,b,a+n),(b,b+n,a+n)]
    for x,sg in((x0,-1),(x1,1)):
        k=len(V); t=float(taper(x)); Q=c+(P-c)*t
        for z,y in Q: V.append((x,y+float(bend(x)),z)); N.append((sg,0,0))
        F+=[(k,k+j,k+j+1) for j in range(1,n-1)]
    V,F,N=np.array(V,float),np.array(F),np.array(N,float); fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    F=np.where(((fn*N[F[:,0]]).sum(1)<0)[:,None],F[:,::-1],F); return V,F,N
def foil(z,y,ch,th,ang):
    """날개 단면. (z,y) 가운데, 폭 ch, 두께 th, ang만큼 뒤가 들림"""
    P=np.array([(-.5,0),(-.38,.42),(-.1,.5),(.25,.3),(.5,.02),(.25,-.18),(-.1,-.35),(-.38,-.32)])*[ch,th]; c,s=np.cos(ang),np.sin(ang)
    return [(z+a*c-b*s,y+a*s+b*c) for a,b in P]
def join(L):
    V=[];F=[];N=[];k=0
    for v,f,n in L: V.append(v);F.append(f+k);N.append(n);k+=len(v)
    return np.vstack(V),np.vstack(F),np.vstack(N)

# ---------- 묶기 ----------
def ao(all_sdf,V,N,strength=1.0,ground=True):
    o=np.zeros(len(V)); w=1.0; tot=0
    for h in(.025,.06,.13,.26,.45):
        q=V+N*h; d=all_sdf(q[:,0],q[:,1],q[:,2])
        if ground: d=np.minimum(d,q[:,1]+.02)
        o+=w*np.clip((h-d)/h,0,1); tot+=w; w*=.8
    return np.clip(1-strength*o/tot,.12,1)
class Model:
    def __init__(s): s.V=[];s.N=[];s.C=[];s.M=[];s.F=[];s.k=0
    def add(s,m,color,rough=.5,metal=0,glow=0,paint=0,ao=None):
        V,F,N=m; n=len(V); col=color(V,N) if callable(color) else np.tile(np.array(hexc(color)),(n,1))
        a=np.ones(n) if ao is None else ao
        s.V.append(V);s.N.append(N);s.C.append(np.hstack([col,a[:,None]])); s.M.append(np.tile([rough,metal,glow,paint],(n,1)).astype(float)); s.F.append(F+s.k); s.k+=n
    def mirror(s,m): V,F,N=m; f=np.array([-1,1,1]); return V*f,F[:,::-1],N*f
    def add2(s,m,*a,**k): s.add(m,*a,**k); s.add(s.mirror(m),*a,**k)
    def pack(s):
        V=np.vstack(s.V);N=np.vstack(s.N);C=np.vstack(s.C);M=np.vstack(s.M);F=np.vstack(s.F)
        assert len(V)<65536
        return V,N,C,M,F
def hexc(h): h=h.lstrip('#'); return [int(h[i:i+2],16)/255 for i in(0,2,4)]
def write(path,models):
    """models: {이름:(Model, 덧붙일 정보)} → 한 파일. 머리글은 json, 뒤는 숫자들"""
    import json
    head={};blob=b''
    for k,(m,info) in models.items():
        V,N,C,M,F=m.pack(); sc=float(np.abs(V).max()); o=len(blob)
        blob+=np.round(V/sc*32767).astype('<i2').tobytes()
        if len(blob)%4: blob+=b'\0'*(4-len(blob)%4)
        o2=len(blob); blob+=np.hstack([np.round(N*127),np.zeros((len(N),1))]).astype('i1').tobytes()
        o3=len(blob); blob+=np.round(np.clip(C,0,1)*255).astype('u1').tobytes()
        o4=len(blob); blob+=np.round(np.clip(M*[255,255,255,1],0,255)).astype('u1').tobytes()
        o5=len(blob); blob+=F.astype('<u2').tobytes()
        if len(blob)%4: blob+=b'\0'*(4-len(blob)%4)
        head[k]=dict(info,n=len(V),f=len(F),s=sc,o=[o,o2,o3,o4,o5])
        if 'wheels' in info: # 멀리 있는 차: 같은 점을 쓰는 성긴 면 목록
            L=simplify(V.astype(np.float32),F,2300); head[k]['l']=[len(blob),len(L)]; blob+=L.astype('<u2').tobytes()
            if len(blob)%4: blob+=b'\0'*(4-len(blob)%4)
    h=json.dumps(head,separators=(',',':')).encode(); h+=b' '*((4-(len(h)+4)%4)%4)
    open(path,'wb').write(np.array([len(h)],'<u4').tobytes()+h+blob); return {k:(v['n'],v['f']) for k,v in head.items()},4+len(h)+len(blob)
