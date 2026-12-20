import assert from 'node:assert/strict'
import test from 'node:test'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {TABLES,createLayout,guidedAim} from '../../packages/domain/index.ts'
import {contactFor,objectPath} from '../../packages/renderer/src/sightline.ts'

const bundle=await build({stdin:{resolveDir:fileURLToPath(new URL('../../',import.meta.url)),contents:`
  export {NullEngine} from '@babylonjs/core/Engines/nullEngine'
  export {Scene} from '@babylonjs/core/scene'
  export {buildGuide} from './packages/renderer/src/guide.ts'
`},bundle:true,platform:'node',format:'esm',write:false,logLevel:'error',
  define:{'import.meta.url':JSON.stringify(new URL('../../packages/renderer/src/guide.ts',import.meta.url).href)}})
const {NullEngine,Scene,buildGuide}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))

test('the next frame draws the latest aim and can hide it immediately',()=>{
  const engine=new NullEngine(),scene=new Scene(engine),guide=buildGuide(scene,()=>{})
  try{
    const marks=scene.getMeshByName('practice alignment marks')
    const aim=(angle,visible=true)=>guide.update('pool',[{id:0,x:0,y:0,pocketed:false}],{angle,visible})
    const frame=()=>scene.onBeforeRenderObservable.notifyObservers(scene)
    aim(0);aim(Math.PI/2);frame()
    assert.ok(marks.getVerticesData('position')[0]<-0.03)
    aim(-Math.PI/2);frame()
    assert.ok(marks.getVerticesData('position')[0]>0.03)
    aim(0,false);frame()
    assert.equal(marks.isEnabled(),false)
  }finally{guide.dispose();scene.dispose();engine.dispose()}
})

for(const sport of ['pool','snooker'])test(sport+' ghost and path distinguish clear pots, cuts, blockers and rails',()=>{
  const engine=new NullEngine(),scene=new Scene(engine),guide=buildGuide(scene,()=>{})
  const ball=(id,x,y)=>({id,x,y,pocketed:false})
  const r=TABLES[sport].radius
  const cue=ball(0,-.53,0),object=ball(1,-.25,0),blocker=ball(2,.14,0)
  const draw=(balls,options={})=>{
    guide.update(sport,balls,{angle:-Math.PI/2,visible:true,longGuide:true,...options})
    scene.onBeforeRenderObservable.notifyObservers(scene)
  }
  const ghost=scene.getMeshByName('aim ghost ball'),rim=scene.getMeshByName('ghost ball outline')
  try{
    const hit=contactFor(sport,[cue,object],cue,1,0)
    const clear=objectPath(sport,[cue,object],hit)
    assert.ok(clear.pot&&clear.length>.8)
    draw([cue,object])
    assert.ok(ghost.isEnabled()&&rim.isEnabled()&&!ghost.isPickable)
    assert.ok(Math.abs(ghost.position.x-(object.x-2*r))<1e-8)
    assert.equal(ghost.scaling.x,r)
    const green=rim.color
    const blocked=objectPath(sport,[cue,object,blocker],hit)
    assert.ok(!blocked.pot&&Math.abs(blocked.length-(blocker.x-object.x-2*r))<1e-8)
    draw([cue,object,blocker]);assert.notDeepEqual(rim.color,green)
    assert.ok(objectPath(sport,[cue,object,{...blocker,pocketed:true}],hit).pot)
    const cut=createLayout(sport,'guided'),angle=guidedAim(sport)
    const contact=contactFor(sport,cut,cut[0],-Math.sin(angle),Math.cos(angle))
    assert.ok(objectPath(sport,cut,contact).pot)
    draw(cut,{angle});assert.equal(rim.color,green)
    draw([cue],{angle:0});assert.ok(!ghost.isEnabled()&&!rim.isEnabled())
    for(const options of [{guide:false},{visible:false},{longGuide:false},{elevation:.3}]){
      draw([cue,object],options);assert.equal(ghost.isEnabled(),false)
    }
  }finally{guide.dispose();assert.ok(ghost.isDisposed()&&rim.isDisposed());scene.dispose();engine.dispose()}
})

test('one physical destination ring belongs to the guide, survives hidden drills and releases its GPU material on teardown',()=>{
  const engine=new NullEngine(),scene=new Scene(engine),guide=buildGuide(scene,()=>{})
  try{
    const ring=()=>scene.getMeshByName('training destination')
    guide.setZone(null);assert.equal(ring(),null)
    guide.setZone({x:0,y:0,radius:1})
    const first=ring(),material=first.material,geometry=first.geometry
    assert.equal(first.position.y,.00115)
    for(const zone of [{x:.41,y:-.34,radius:.09},{x:-.16,y:.6,radius:.17}]){
      guide.setZone(zone);guide.setZone({...zone})
      assert.equal(ring(),first);assert.equal(ring().geometry,geometry);assert.equal(ring().material,material)
      assert.deepEqual(first.position.asArray(),[zone.x,.00115,-zone.y]);assert.deepEqual(first.scaling.asArray(),[zone.radius,1,zone.radius])
      guide.setZone(null);assert.equal(first.isEnabled(),false)
      guide.setZone(zone);assert.equal(first.isEnabled(),true)
    }
    guide.dispose();assert.equal(first.isDisposed(),true);assert.equal(ring(),null)
    assert.equal(scene.materials.includes(material),false);assert.equal(scene.geometries.includes(geometry),false)
  }finally{scene.dispose();engine.dispose()}
})
