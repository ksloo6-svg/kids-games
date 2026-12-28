// 삼각형 줄이기 (meshoptimizer). node simplify.mjs 입력 출력 목표개수  — npm i meshoptimizer 필요
import {readFileSync,writeFileSync} from 'fs';import {createRequire} from 'module';
const {MeshoptSimplifier:S}=createRequire(process.cwd()+'/')('meshoptimizer');await S.ready;
const b=readFileSync(process.argv[2]),n=b.readUInt32LE(0),m=b.readUInt32LE(4),P=new Float32Array(b.buffer.slice(b.byteOffset+8,b.byteOffset+8+n*12)),I=new Uint32Array(b.buffer.slice(b.byteOffset+8+n*12,b.byteOffset+8+n*12+m*12));
let [r,e]=S.simplify(I,P,3,(+process.argv[4])*3,1);
writeFileSync(process.argv[3],Buffer.from(r.buffer,r.byteOffset,r.byteLength));
