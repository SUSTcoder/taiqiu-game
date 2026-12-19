import {parentPort} from 'node:worker_threads';
import {readFile} from 'node:fs/promises';
import {loadBilliards} from './solve.ts';
import {physicsVersion,PHYSICS_HASH} from './pins.ts';
const engines=new Map();
// An owner dispatches a new job only after receiving the previous result. No timer or idle tick.
parentPort.on('message',async ({id,request})=>{
  try {
    const hash=request.physicsHash??PHYSICS_HASH;
    const version=physicsVersion(hash);
    if(!version)throw Error('Unsupported physics version.');
    if(!engines.has(hash))engines.set(hash,readFile(new URL(version.file,import.meta.url)).then(b=>loadBilliards(Uint8Array.from(b).buffer,hash)));
    const simulate=await engines.get(hash);
    const result=await simulate(request);parentPort.postMessage({id,result},result.frames.map(f=>f.data.buffer));
  }
  catch(e){parentPort.postMessage({id,error:e instanceof Error?e.message:String(e)});}
});
