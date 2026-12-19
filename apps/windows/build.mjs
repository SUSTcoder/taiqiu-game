import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

if (process.platform !== 'win32' || process.arch !== 'x64') throw Error('Build on Windows x64')
const dir = fileURLToPath(new URL('.', import.meta.url))
const root = path.resolve(dir,'../..')
const temp = path.join(dir,'dist/temp')
mkdirSync(temp,{recursive:true})
const run = (cmd,args) => execFileSync(cmd,args,{
  cwd:root,stdio:'inherit',windowsHide:true,env:{...process.env,TMP:temp,TEMP:temp},
})
run(process.execPath,[process.env.npm_execpath,'ci','--prefix','apps/windows/tools','--no-fund','--no-audit','--ignore-scripts'])
run(process.execPath,['node_modules/typescript/bin/tsc','--noEmit'])
run(process.execPath,['node_modules/vite/bin/vite.js','build','--mode','windows','--config','vite.config.ts',
  '--outDir',path.join(dir,'dist/web'),'--emptyOutDir'])
run(process.execPath,['tools/offline-pack.mjs','apps/windows/dist/web'])
run(process.execPath,['apps/windows/tools/package.mjs'])
