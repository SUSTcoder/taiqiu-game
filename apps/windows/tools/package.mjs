import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Data } from 'resedit'
import { Resvg } from '@resvg/resvg-js'
import { PHYSICS_HASH } from '../../../packages/physics/pins.ts'

const dir = fileURLToPath(new URL('../',import.meta.url))
const root = path.resolve(dir,'../..')
const dist = path.join(dir,'dist')
const version = JSON.parse(readFileSync(path.join(root,'package.json'))).version
const setup = 'SnookerPool-'+version+'-win-x64-Setup.exe'
const sha = data => createHash('sha256').update(data).digest('hex')
const run = (cmd,args) => execFileSync(cmd,args,{stdio:'inherit',windowsHide:true})
mkdirSync(path.join(dist,'tools'),{recursive:true})
process.chdir(dist)
function sign(file) {
  const identity = process.env.SNOOKER_SIGN_SHA1
  if (!identity) return
  if (!/^[a-f0-9]{40}$/i.test(identity)) throw Error('Invalid certificate thumbprint')
  const args = ['sign','/sha1',identity,'/fd','SHA256']
  const timestamp = process.env.SNOOKER_TIMESTAMP_URL
  if (timestamp) args.push('/tr',timestamp,'/td','SHA256')
  run(process.env.SIGNTOOL_PATH || 'signtool.exe',[...args,file])
}
function get(name,url,hash) {
  const file = path.join('tools',name)
  if(!existsSync(file)) run('curl.exe',['-fsSL','--retry','2',url,'-o',file])
  if(hash && sha(readFileSync(file))!==hash) throw Error('Unexpected checksum: '+name)
  return file
}

const nsis = get('nsis.7z','https://github.com/electron-userland/electron-builder-binaries/releases/download/nsis-3.0.4.1/nsis-3.0.4.1.7z',
  '9877df902530f96357d13a7a31ae2b9df67f48b11ffc9a1700a7c961574ec5fa')
const sdk = get('webview2.zip','https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.3537.50/microsoft.web.webview2.1.0.3537.50.nupkg',
  '5ea526bbd728adda0da4d31219267e96460494a427e4894c4e09d9f320f4b9aa')
get('MicrosoftEdgeWebview2Setup.exe','https://go.microsoft.com/fwlink/p/?LinkId=2124703')
run('powershell.exe',['-NoProfile','-NonInteractive','-Command',
  "Import-Module \"$PSHOME/Modules/Microsoft.PowerShell.Security/Microsoft.PowerShell.Security.psd1\";",
  "$sig=Get-AuthenticodeSignature -LiteralPath 'tools/MicrosoftEdgeWebview2Setup.exe'; if($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notlike 'CN=Microsoft Corporation,*'){throw 'Invalid Microsoft signature'}"])
for (const folder of ['sdk','nsis','windows-x64/licenses']) mkdirSync(folder,{recursive:true})
run('tar.exe',['-xf',nsis,'-C','nsis'])
run('tar.exe',['-xf',sdk,'-C','sdk'])

const ico = new Data.IconFile()
const svg = readFileSync('web/club.svg')
for (const size of [16,24,32,48,64,128,256]) {
  const png = new Resvg(svg,{fitTo:{mode:'width',value:size}}).render().asPng()
  ico.icons.push({data:new Data.RawIconItem(png,size,size,32)})
}
writeFileSync('game.ico',Buffer.from(ico.generate()))

// Package only the resources in this release, even when earlier builds are present.
const manifest = JSON.parse(readFileSync('web/offline.json'))
if (!manifest.entries.some(e=>e.url.endsWith('.wasm') && e.hash===PHYSICS_HASH)) throw Error('Physics mismatch')
if (/github|开源|源码|<a\s/i.test(readFileSync('web/index.html','utf8'))) throw Error('Cover contains a project link')
const files = ['SnookerPool.exe']
function stage(src,name,hash) {
  const output = path.join('windows-x64',name)
  mkdirSync(path.dirname(output),{recursive:true})
  if (hash && sha(readFileSync(src))!==hash) throw Error('Unexpected checksum: '+src)
  copyFileSync(src,output)
  files.push(name)
}
for (const {url,hash} of manifest.entries) {
  if (!/^[\w./-]+$/.test(url) || url.startsWith('/') || url.includes('..')) throw Error('Invalid asset path: '+url)
  stage(path.join('web',url),path.join('game',url),hash)
}
stage('web/offline.json','game\\offline.json')
stage(path.join(root,'LICENSE'),'licenses\\Game.txt')
stage('sdk/LICENSE.txt','licenses\\WebView2.txt')
stage('sdk/NOTICE.txt','licenses\\WebView2-Notice.txt')
for (const name of ['Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll'])
  stage('sdk/lib/net462/'+name,name)
stage('sdk/runtimes/win-x64/native/WebView2Loader.dll','WebView2Loader.dll')
writeFileSync('Version.cs','[assembly:System.Reflection.AssemblyVersion("'+version+'.0")]')
run(path.join(process.env.WINDIR,'Microsoft.NET/Framework64/v4.0.30319/csc.exe'),[
  '/nologo','/target:winexe','/platform:x64','/codepage:65001','/optimize+',
  '/win32manifest:..\\game.manifest','/win32icon:game.ico','/out:windows-x64\\SnookerPool.exe',
  '/reference:windows-x64\\Microsoft.Web.WebView2.WinForms.dll','/reference:windows-x64\\Microsoft.Web.WebView2.Core.dll',
  '..\\Game.cs','Version.cs',
])

sign('windows-x64\\SnookerPool.exe')
// Both directions follow the same manifest. Leave save data and unrelated files alone.
const checks = [...files, 'Uninstall.exe'].flatMap(file => [
  'StrCpy $1 "'+file+'"',
  'IfFileExists "$INSTDIR\\$1" 0 +5',
  'ClearErrors',
  'FileOpen $3 "$INSTDIR\\$1" a',
  'IfErrors locked',
  'FileClose $3',
])
writeFileSync('check.nsh','\ufeff'+checks.join('\r\n'))
const folders = new Set()
const add = [], remove = []
let current
for (const file of files.sort()) {
  const folder = path.dirname(file)
  if (current !== folder) {
    current=folder
    add.push('SetOutPath "$INSTDIR'+(folder==='.'?'':'\\'+folder)+'"')
    for(let p=folder;p!=='.';p=path.dirname(p)) folders.add(p)
  }
  add.push('File "windows-x64\\'+file+'"')
  remove.push('Delete "$INSTDIR\\'+file+'"')
}
add.push('SetOutPath "$INSTDIR"')
for(const folder of [...folders].sort((a,b)=>b.length-a.length)) remove.push('RMDir "$INSTDIR\\'+folder+'"')
writeFileSync('files.nsh','\ufeff'+add.join('\r\n'))
writeFileSync('remove.nsh','\ufeff'+remove.join('\r\n'))
run('nsis/makensis.exe',['/V2','/INPUTCHARSET','UTF8','/NOCD','/DVERSION='+version,'/DSETUP='+setup,'../setup.nsi'])
sign(setup)
console.log(path.join(dist,setup),sha(readFileSync(setup)))
