import {loadBilliards, type PhysicsRequest} from './solve.ts';
const wasmUrl = new URL('./rookie-billiards.wasm',import.meta.url);
let engine:ReturnType<typeof loadBilliards> | undefined;
function getEngine() {
  return engine ??= fetch(wasmUrl).then(r=>{
    if(!r.ok)throw Error('The billiards module could not be loaded.');
    return r.arrayBuffer();
  }).then(bytes=>loadBilliards(bytes)).catch(error=>{engine=undefined;throw error});
}
// Start loading during table setup. An early shot shares this promise, a later one can retry.
void getEngine().catch(()=>{});
self.onmessage=async function({data}:{data:PhysicsRequest & {id:number}}) {
  try {
    const result=await (await getEngine())(data);
    self.postMessage({id:data.id,result}, {transfer:result.frames.map(f=>f.data.buffer)});
  } catch(e) {self.postMessage({id:data.id,error:e instanceof Error?e.message:'The simulation worker failed.'});}
};
