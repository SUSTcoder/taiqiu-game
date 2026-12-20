import assert from 'node:assert/strict'
import test from 'node:test'
import { pointerAim } from '../../packages/ui/table-aim.ts'

const white = {x:0,y:0}
const mouse = (clientX,clientY=300) => ({pointerType:'mouse',clientX,clientY,shiftKey:false})
const view = camera => ({
  aimCamera:()=>camera,
  sightMagnification:()=>1,
  pick:()=>assert.fail('A following camera must not re-project the cursor onto the table'),
})
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-10,`${a} differs from ${b}`)

for (const camera of ['player','cue']) {
  test(`${camera} follows horizontal travel independently of event count and stops on the last pixel`,()=>{
    const v=view(camera)
    const start=0.3
    const end=pointerAim(mouse(780),680,v,white,start,false)
    let angle=start
    for(let x=681;x<=780;x++) angle=pointerAim(mouse(x),x-1,v,white,angle,false)
    close(angle,end)
    assert.ok(end<start)
    assert.equal(pointerAim(mouse(780,500),780,v,white,end,false),null)
    assert.equal(pointerAim(mouse(780),null,v,white,end,false),null)
    close(pointerAim(mouse(680),780,v,white,end,false),start)
  })
}

test('slow motion gives finer steps, fast sweeps keep full travel and stopping never drifts',()=>{
  const v=view('player')
  const move=(px,ms)=>pointerAim(mouse(px),0,v,white,0,false,ms)
  close(move(1,20),-.0032*.14)
  close(move(16,8),-.0032*16)
  close(move(8,20),2*move(4,10))
  close(move(-8,20),-move(8,20))
  assert.equal(move(0,200),null)
  assert.ok(Math.abs(move(8,20))<Math.abs(move(8,6)))
  close(pointerAim(mouse(1),0,v,white,0,true,20),-.0032*.08)
})

test('zoom and fine aim scale only the new movement',()=>{
  const v=view('player')
  const turn=pointerAim(mouse(100),0,v,white,0,false)
  v.sightMagnification=()=>1.25
  close(pointerAim(mouse(100),0,v,white,1,true),1+turn*0.08/1.25)
  close(pointerAim({...mouse(100),shiftKey:true},0,v,white,1,false),1+turn*0.08/1.25)
})

test('fixed cameras and touch still point at the table position',()=>{
  for(const camera of ['broadcast','overhead','player']){
    const v={...view(camera),pick:(x,y)=>({x,y})}
    const e={...mouse(1,1),pointerType:camera==='player'?'touch':'mouse'}
    close(pointerAim(e,null,v,white,1,false),-Math.PI/4)
    assert.equal(pointerAim(e,null,v,{x:1,y:1},1,false),null)
  }
})
