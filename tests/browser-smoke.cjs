'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.IPTG_CHROMIUM_PATH?{executablePath:process.env.IPTG_CHROMIUM_PATH}: {})});
 try{
  const ctx=await browser.newContext({viewport:{width:1440,height:900},offline:true});
  const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  await page.locator('#scenes .scene-card').nth(1).click();
  await page.locator('#take').click();
  await page.waitForFunction(()=>document.querySelector('#liveStage').dataset.scene==='service');
  const popupPromise=page.waitForEvent('popup');await page.locator('#openOutput').click();let popup=await popupPromise;
  popup.on('pageerror',e=>errors.push(e.message));
  await popup.waitForFunction(()=>document.querySelector('#outputStage').dataset.scene==='service'&&!document.querySelector('#outputStage').classList.contains('is-black'));
  assert.match(await popup.locator('.clock-digits').textContent(),/^\d+:\d\d:\d\d$/);
  await page.locator('#blackout').click();await popup.waitForFunction(()=>document.querySelector('#outputStage').classList.contains('is-black'));
  await page.locator('#blackout').click();await popup.waitForFunction(()=>!document.querySelector('#outputStage').classList.contains('is-black'));
  await page.locator('#message').fill('Deus é fiel.');await page.locator('#reference').fill('Mensagem de teste');await page.locator('#messagePreview').click();
  assert.equal(await page.locator('#liveStage').getAttribute('data-scene'),'service');
  await page.locator('#take').click();await popup.waitForFunction(()=>document.querySelector('#outputStage').dataset.scene==='message'&&document.querySelector('.project-value').textContent==='Deus é fiel.');
  await page.locator('#test10').click();await popup.waitForFunction(()=>document.querySelector('#outputStage').dataset.scene==='final');
  await popup.waitForFunction(()=>document.querySelector('#outputStage').dataset.scene==='celebrate',{},{timeout:15000});
  await popup.waitForFunction(()=>document.querySelector('#outputStage').dataset.scene==='growth',{},{timeout:20000});
  await page.locator('#suspend').click();await page.waitForFunction(()=>document.querySelector('#connection').textContent==='Telão suspenso');
  const resumed=page.waitForEvent('popup');await page.locator('#resume').click();popup=await resumed;
  await popup.waitForFunction(()=>document.querySelector('#outputStage').dataset.scene==='growth');
  assert.deepEqual(errors,[]);
  await page.screenshot({path:'browser-smoke.png',fullPage:true});
  console.log('OK: projeção offline em janela separada, preview, mensagem, blackout, virada, suspensão e retorno.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
