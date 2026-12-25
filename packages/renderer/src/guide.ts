import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Matrix,Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Viewport } from '@babylonjs/core/Maths/math.viewport';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { CreateLines, CreateLineSystem } from '@babylonjs/core/Meshes/Builders/linesBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Scene } from '@babylonjs/core/scene';
import { TABLES,type Ball,type Sport,type PracticeZone } from '../../domain';
import type { AimState } from './pieces';
import { contactFor, cueDeflection, objectPath } from './sightline';
import { world } from './geometry';
import { color } from './materials';
import { ribbons,type XYZ } from './ribbons';

export type Zone=PracticeZone;
export function buildGuide(scene:Scene,requestFrame:()=>void){
  const ink=new StandardMaterial('practice sight strokes',scene);
  ink.disableLighting=true;ink.emissiveColor=Color3.White();ink.diffuseColor=Color3.White();ink.backFaceCulling=false;
  ink.transparencyMode=StandardMaterial.MATERIAL_ALPHABLEND;ink.disableDepthWrite=true;
  const marks=ribbons(scene,'practice alignment marks',ink,200);
  const glass=new StandardMaterial('ghost ball glass',scene);
  glass.disableLighting=true;glass.emissiveColor=new Color3(.85,.96,1);
  glass.alpha=.29;glass.disableDepthWrite=true;
  const ghost=CreateSphere('aim ghost ball',{diameter:2,segments:24},scene);
  ghost.material=glass;ghost.isPickable=false;ghost.setEnabled(false);
  const rim=CreateLines('ghost ball outline',{points:Array.from({length:49},(_,i)=>
    new Vector3(Math.cos(i*Math.PI/24),Math.sin(i*Math.PI/24),0))},scene);
  rim.billboardMode=Mesh.BILLBOARDMODE_ALL;rim.isPickable=false;rim.alpha=.94;rim.setEnabled(false);
  const clear=color('#80ffb3'),white=color('#effaff');
  const warm=[.97,.91,.76] as const,neutral=[.94,.94,.84] as const;
  const z=.00115;
  let target:ReturnType<typeof CreateLines>|null=null;
  let pocketTip:ReturnType<typeof CreateLineSystem>|null=null;
  let previousLine:PracticeZone['previousLine'];
  let lastInput:{sport:Sport;balls:readonly Ball[];aim:AimState}|null=null;
  let viewFlag=-1,projectionFlag=-1,dirty=false;
  const viewProjection=Matrix.Identity();
  let screen:Viewport|null=null,pixelRatio=1;
  function setZone(zone:Zone|null){
    previousLine=zone?.previousLine;
    pocketTip?.setEnabled(false);
    if(!zone){target?.setEnabled(false);return;}
    if(!target){
      const points=Array.from({length:65},(_,i)=>world(Math.cos(i*Math.PI/32),Math.sin(i*Math.PI/32),0));
      target=CreateLines('training destination',{points},scene);
      target.position.y=z;target.color=color('#e4ca85');target.alpha=.83;target.isPickable=false;
    }
    target.position.copyFromFloats(zone.x,zone.pocket ? .063 : z,-zone.y);
    target.scaling.copyFromFloats(zone.radius,1,zone.radius);
    if(zone.pocket){
      if(!pocketTip){
        const lines=[[world(-.037,0,.15),world(0,0,.108),world(.037,0,.15)],
          [world(0,-.037,.15),world(0,0,.108),world(0,.037,.15)]];
        pocketTip=CreateLineSystem('called training pocket',{lines},scene);
        pocketTip.color=color('#d5ff73');pocketTip.isPickable=false;
      }
      pocketTip.position.copyFromFloats(zone.x,0,-zone.y);pocketTip.setEnabled(true);
    }
    target.setEnabled(true);
  }
  function segment(a:XYZ,b:XYZ,width:number,c:readonly[number,number,number],alpha:number,endAlpha=alpha){
    const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1;
    const nx=dy/length,ny=-dx/length;
    // These are ground-plane marks. Compensate their apparent width in steep and oblique views.
    if(screen){
      const p=Vector3.Project(world(a[0],a[1],a[2]),Matrix.IdentityReadOnly,viewProjection,screen);
      const q=Vector3.Project(world(a[0]+nx*.025,a[1]+ny*.025,a[2]),Matrix.IdentityReadOnly,viewProjection,screen);
      const screenSpan=Math.hypot(p.x-q.x,p.y-q.y);
      if(screenSpan>.03)width=Math.min(.0065,Math.max(.0010,.025*(width/.002)*.98*pixelRatio/screenSpan));
    }
    const n:XYZ=[nx*width,ny*width,0];
    marks.strip(a,b,n,n,c,alpha,endAlpha);
  }
  function update(sport:Sport,balls:readonly Ball[],a:AimState){
    lastInput={sport,balls,aim:a};dirty=true;requestFrame();
  }
  function draw(sport:Sport,balls:readonly Ball[],a:AimState){
    marks.begin();
    ghost.setEnabled(false);rim.setEnabled(false);
    const cue=balls.find(b=>b.id===0&&!b.pocketed);
    if(!a.visible||a.guide===false||a.elevation||!cue){marks.finish();return;}
    const camera=scene.activeCamera;
    if(camera){
      // Scene.getTransformMatrix() can still describe the preceding pass at this point.
      const view=camera.getViewMatrix(),projection=camera.getProjectionMatrix();
      view.multiplyToRef(projection,viewProjection);
      viewFlag=view.updateFlag;projectionFlag=projection.updateFlag;
      const engine=scene.getEngine(),rw=engine.getRenderWidth();
      screen=camera.viewport.toGlobal(rw,engine.getRenderHeight());
      pixelRatio=rw/(engine.getRenderingCanvas()?.clientWidth||rw);
    }
    const r=TABLES[sport].radius,dx=-Math.sin(a.angle),dy=Math.cos(a.angle),hit=contactFor(sport,balls,cue,dx,dy);
    if(previousLine){
      const {x,y,dx,dy}=previousLine,length=Math.hypot(dx,dy);
      const at=(d:number):XYZ=>[x+dx*d/length,y+dy*d/length,z+.0004];
      for(let d=r*1.4;d<length;d+=.051)
        segment(at(d),at(Math.min(d+.026,length)),.0022,[.59,.83,.94],.79);
    }
    const limit=a.longGuide?Math.hypot(TABLES[sport].length,TABLES[sport].width):r*11;
    const hasContact=hit.length<=limit;
    const from=r*1.36,until=Math.min(limit,hit.length-(hasContact?r*.93:0));
    const at=(d:number):XYZ=>[cue.x+dx*d,cue.y+dy*d,z];
    if(until>from){
      const length=until-from;
      // A continuous tapered sight stays quiet on the cloth and terminates before the contact mark.
      const stops=[0,.08,.30,.72,1],opacity=[.12,.72,.63,.52,.25];
      for(let i=1;i<stops.length;i++)
        segment(at(from+length*stops[i-1]),at(from+length*stops[i]),.00152,neutral,opacity[i-1],opacity[i]);
    }
    if(hasContact&&hit.kind!=='pocket'){
      const cx=cue.x+dx*hit.length,cy=cue.y+dy*hit.length,axis=Math.atan2(hit.ny,hit.nx);
      // Keep the short contact marks for cushion shots and restricted guides.
      if((!hit.ball||!a.longGuide)&&hit.length>r*.35)for(const sign of [-1,1]){
        for(let i=0;i<10;i++){
          const aa=axis+sign*(.72+1.29*i/10),bb=axis+sign*(.72+1.29*(i+1)/10);
          const alpha=.39+.35*Math.sin(Math.PI*(i+.5)/10);
          segment([cx+Math.cos(aa)*r,cy+Math.sin(aa)*r,z],[cx+Math.cos(bb)*r,cy+Math.sin(bb)*r,z],.0015,warm,alpha);
        }
      }
      if(hit.ball){
        // Place the tiny contact pip on the approached hemisphere of the real object ball.
        const b=hit.ball,spot:XYZ=[b.x-hit.nx*(r+.00055),b.y-hit.ny*(r+.00055),b.z??r];
        const lateral:XYZ=[-hit.ny*.0025,hit.nx*.0025,0];
        marks.strip([spot[0],spot[1],spot[2]-.0018],[spot[0],spot[1],spot[2]+.0018],lateral,lateral,warm,.93);
        {
          // An equal-mass object ball initially leaves along the common normal.
          // End the prediction at its next occupied ball, actual jaw, or drop.
          const path=objectPath(sport,balls,hit)!;
          const end=Math.min(a.longGuide?limit:r*3.25,path.length);
          const pot=a.longGuide&&path.pot;
          if(a.longGuide&&hit.length>r*.05){
            ghost.position.set(cx,r,-cy);ghost.scaling.setAll(r);
            rim.position.copyFrom(ghost.position);rim.scaling.setAll(r);
            rim.color=pot?clear:white;
            ghost.setEnabled(true);rim.setEnabled(true);
          }
          const start=r*1.10;
          const split=cueDeflection(sport,balls,hit,dx,dy);
          if(split){
            const tip=Math.min(split.length,r*(a.longGuide?6:3.25));
            if(tip>start+.004){
              const exit=(d:number):XYZ=>[cx+split.dx*d,cy+split.dy*d,z+.00025];
              segment(exit(start),exit(tip),.0026,[.42,.86,1],.98,.27);
            }
          }
          if(end>start+.004){
            const along=(d:number):XYZ=>[b.x+hit.nx*d,b.y+hit.ny*d,z+.00025];
            const middle=start+(end-start)*.71;
            const exitColor=pot?[.30,1,.56] as const:[1,.74,.32] as const;
            segment(along(start),along(middle),.0027,exitColor,.94,.76);
            segment(along(middle),along(end),.0023,exitColor,.76,a.longGuide?.78:.08);
            if(pot){
              const [px,py]=along(end);
              const ring=(i:number):XYZ=>[px+r*.72*Math.cos(i*Math.PI/16),py+r*.72*Math.sin(i*Math.PI/16),.007];
              for(let i=0;i<32;i++)segment(ring(i),ring(i+1),.0021,exitColor,.95);
            }
          }
        }
      }
    }
    marks.finish();
  }
  // Use the latest bearing and camera together, once per rendered frame.
  const beforeRender=scene.onBeforeRenderObservable.add(()=>{
    if(!lastInput)return;
    const camera=scene.activeCamera;
    if(!dirty&&(!lastInput.aim.visible||lastInput.aim.guide===false||!camera||
      (camera.getViewMatrix().updateFlag===viewFlag&&camera.getProjectionMatrix().updateFlag===projectionFlag)))return;
    dirty=false;
    draw(lastInput.sport,lastInput.balls,lastInput.aim);
  });
  return {update,setZone,dispose(){scene.onBeforeRenderObservable.remove(beforeRender);marks.dispose();ink.dispose();ghost.dispose();glass.dispose();rim.dispose();target?.dispose();pocketTip?.dispose();}};
}
