'use strict';
const {_electron}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const app=await _electron.launch({args:[path.resolve(__dirname,'..')]});
 try{
  const p=await app.firstWindow();await p.locator('#scenes .scene-card').nth(1).click();await p.locator('#take').click();
  const created=app.waitForEvent('window');await p.locator('#openOutput').click();const out=await created;
  await out.waitForFunction(()=>document.querySelector('#outputStage')?.dataset.scene==='service'&&!document.querySelector('#outputStage').classList.contains('is-black'));
  await p.locator('#blackout').click();await out.waitForFunction(()=>document.querySelector('#outputStage').classList.contains('is-black'));
  await p.locator('#blackout').click();await out.waitForFunction(()=>!document.querySelector('#outputStage').classList.contains('is-black'));
  await p.locator('#suspend').click();await p.waitForFunction(()=>document.querySelector('#connection').textContent==='Telão suspenso');
  await p.locator('#resume').click();await p.waitForFunction(()=>document.querySelector('#connection').textContent==='Telão aberto');
  assert.equal(await out.locator('#outputStage').getAttribute('data-scene'),'service');
  console.log('OK: Electron, IPC, janela de saída, blackout, suspensão e retomada.');
 }finally{await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
