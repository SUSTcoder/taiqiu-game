import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {trainingTable} from './entry.mjs'

const url=new URL(process.env.ROOKIE_URL??'http://127.0.0.1:4175/')
url.searchParams.set('backend','webgl2')
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'no-preference'})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.addInitScript(()=>{
    // Count distinct table-painting callbacks, not individual WebGL passes.
    const request=requestAnimationFrame.bind(window),clear=WebGL2RenderingContext.prototype.clear
    const paints=window.paints=[]
    let frame
    window.requestAnimationFrame=callback=>request(stamp=>{
      frame={stamp,paint:false}
      try{callback(stamp)}finally{
        if(frame.paint&&window.sendShot)paints.push(stamp)
        frame=null
      }
    })
    WebGL2RenderingContext.prototype.clear=function(...args){
      if(frame&&this.canvas.closest?.('.world'))frame.paint=true
      return clear.apply(this,args)
    }
    // Hold the request until after the full delivery. No artificial physics result.
    const post=Worker.prototype.postMessage
    Worker.prototype.postMessage=function(message,...args){
      if(!message?.shot)return post.call(this,message,...args)
      window.sendShot=()=>post.call(this,message,...args)
    }
  })
  await page.goto(url.href)
  await trainingTable(page,'snooker','rack')
  await page.locator('.strike:enabled').waitFor()
  await page.waitForFunction(()=>!document.querySelector('.venue-intro,canvas[data-travelling]'))
  await page.mouse.move(640,400)
  await page.mouse.down()
  await page.waitForFunction(()=>Number(document.querySelector('.draw-meter')?.getAttribute('aria-valuenow'))>=20)
  await page.mouse.up()
  await page.waitForFunction(()=>!!window.sendShot)
  await page.waitForTimeout(300)
  const before=await page.evaluate(()=>({
    frames:window.paints.length,
    impacts:performance.getEntriesByName('rookie:impact').length,
    sounds:performance.getEntriesByName('rookie:sound-scheduled').length
  }))
  assert.ok(before.frames>=2,'The cue must advance while the worker is busy')
  assert.equal(before.impacts,0)
  assert.equal(before.sounds,0)
  await page.evaluate(()=>window.sendShot())
  await page.waitForFunction(()=>performance.getEntriesByName('rookie:first-motion').length>0)
  const frames=await page.evaluate(()=>window.paints)
  assert.ok(frames.length>=before.frames+2)
  assert.equal(new Set(frames).size,frames.length,'A stale cue pose and impact shared one display frame')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
