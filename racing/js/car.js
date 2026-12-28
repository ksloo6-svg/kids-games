/* 자동차 모델 읽기와 재질. 모델은 tools/cars.py가 만든 cars.bin 하나에 모두 들어 있다.
   차 한 대 = 몸통 1번 + 바퀴 1번(인스턴스 4개) 그리기. 색은 uPaint/uPaint2로 바꾼다. */
let THREE=null;
export const WHEEL={};
export function carMaterial(T,wheel){
  const m=new T.MeshStandardMaterial({roughness:.4,metalness:0,envMapIntensity:1});
  m.userData.u={uPaint:{value:new T.Color('#1f6bff')},uPaint2:{value:new T.Color('#ffffff')},uFlash:{value:0},uBrake:{value:0},uGlow:{value:1},uRim:{value:new T.Color('#7fb4ff').multiplyScalar(.16)},uSkyR:{value:new T.Color('#8fc0ff').multiplyScalar(.55)}};
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,m.userData.u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aM,aC;varying vec4 vM,vC;').replace('#include <color_vertex>','#include <color_vertex>\nvC=aC;vM=aM;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vM,vC;uniform vec3 uPaint,uPaint2;uniform float uFlash,uBrake,uGlow;uniform vec3 uRim,uSkyR;')
      .replace('#include <color_fragment>','float pk=vM.w;vec3 base=vC.rgb*vC.rgb;base=mix(base,base*uPaint,step(.5,pk)*(1.-step(1.5,pk)));base=mix(base,base*uPaint2,step(1.5,pk));\n#ifdef USE_COLOR\nbase=mix(base,base*vColor,step(.5,pk)*(1.-step(1.5,pk)));\n#endif\ndiffuseColor.rgb*=base;')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=vM.x;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=vM.y;')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=base*vM.z*(3.2+uBrake*3.)*uGlow;')
      .replace('#include <opaque_fragment>','outgoingLight*=mix(1.,vC.a,.85);{vec3 tn=pk>1.5?uPaint2:uPaint;tn/=max(max(tn.r,tn.g),max(tn.b,.02));outgoingLight*=mix(vec3(1.),tn,.62*step(.5,pk)*step(vM.z,.01));}float fr=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.5);outgoingLight+=fr*uRim*vC.a*step(vM.z,.01)*step(vM.x,.4);if(vM.x<.36&&vM.z<.01){float ry=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix).y;outgoingLight+=uSkyR*(.10+.9*fr)*(smoothstep(.02,.30,ry)*(1.-.45*smoothstep(.45,1.,ry)))*vC.a;}outgoingLight+=vec3(uFlash);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey=()=>'car3';
  return m;
}
export async function loadCars(T,url){
  THREE=T;
  const buf=await(await fetch(url)).arrayBuffer(),n=new Uint32Array(buf,0,1)[0],head=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),B=4+n,geo={};
  const get=k=>{
    if(geo[k])return geo[k];
    const h=head[k],g=new T.BufferGeometry(),P=new Int16Array(buf,B+h.o[0],h.n*3),p=new Float32Array(h.n*3);
    for(let i=0;i<p.length;i++)p[i]=P[i]/32767*h.s;
    g.setAttribute('position',new T.BufferAttribute(p,3));
    const N=new Int8Array(buf,B+h.o[1],h.n*4),nn=new Int8Array(h.n*4);nn.set(N);
    const ib=new T.InterleavedBuffer(nn,4);g.setAttribute('normal',new T.InterleavedBufferAttribute(ib,3,0,true));
    g.setAttribute('aC',new T.BufferAttribute(new Uint8Array(buf,B+h.o[2],h.n*4),4,true));
    const M=new Uint8Array(buf,B+h.o[3],h.n*4),a=new Float32Array(h.n*4);for(let i=0;i<h.n;i++){a[i*4]=M[i*4]/255;a[i*4+1]=M[i*4+1]/255;a[i*4+2]=M[i*4+2]/255;a[i*4+3]=M[i*4+3];}
    g.setAttribute('aM',new T.BufferAttribute(a,4));
    g.setIndex(new T.BufferAttribute(new Uint16Array(buf,B+h.o[4],h.f*3),1));g.computeBoundingSphere();
    if(h.l){const q=new T.BufferGeometry();for(const n in g.attributes)q.setAttribute(n,g.attributes[n]);q.setIndex(new T.BufferAttribute(new Uint16Array(buf,B+h.l[0],h.l[1]*3),1));q.boundingSphere=g.boundingSphere;g.userData.far=q;}
    return geo[k]=g;
  };
  const M4=new T.Matrix4(),Qn=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),S=new T.Vector3();
  return {head,names:Object.keys(head).filter(k=>head[k].wheels),get,
    make(name,color,o={}){
      const h=head[name],root=new T.Group(),mat=carMaterial(T),body=new T.Mesh(get(name),mat);
      if(color)mat.userData.u.uPaint.value.set(color);if(o.color2||h.c2)mat.userData.u.uPaint2.value.set(o.color2||h.c2);
      body.castShadow=body.receiveShadow=true;root.add(body);
      const w=new T.InstancedMesh(get(o.lite?'wl':h.wheel),mat,4);w.castShadow=true;root.add(w);
      const car={name,root,body,w,mat,h,spin:0,steer:0,
        wheels(spin,steer){h.wheels.forEach(([x,y,z,r,wd],i)=>{E.set(-spin/r,(z<0?steer:0)+(x<0?Math.PI:0),0,'YXZ');if(x<0)E.x=-E.x;Qn.setFromEuler(E);M4.compose(V.set(x,y,z),Qn,S.set(wd,r/h.wr0,r/h.wr0));w.setMatrixAt(i,M4);});w.instanceMatrix.needsUpdate=true;}};
      car.wheels(0,0);w.computeBoundingSphere();car.far=on=>{body.geometry=on&&body.userData.far||body.userData.near;};body.userData.near=get(name);body.userData.far=get(name).userData.far;return car;
    }};
}
