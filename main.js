'use strict';
const { app, BrowserWindow, screen, ipcMain, powerSaveBlocker, session }=require('electron');
const path=require('node:path');
const E=require('./src/engine');
let control=null,output=null,outputDisplay=null,suspended=false,blocker=null;
let state={...E.initial(),black:true};
function createWindow(opts){const {autoplayPolicy,...windowOpts}=opts;const win=new BrowserWindow({...windowOpts,backgroundColor:'#10130f',webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true,allowRunningInsecureContent:false,backgroundThrottling:false,...(autoplayPolicy?{autoplayPolicy}:{})}});win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());return win;}
function displays(){const primary=screen.getPrimaryDisplay();return screen.getAllDisplays().map((d,i)=>({id:d.id,label:d.label||'Monitor '+(i+1),width:d.size.width,height:d.size.height,primary:d.id===primary.id}));}
function selected(id){const all=screen.getAllDisplays(),primary=screen.getPrimaryDisplay();if(id==='')return all.find(d=>d.id!==primary.id)||primary;const found=all.find(d=>String(d.id)===String(id));if(!found)throw new Error('O monitor selecionado foi desconectado. Selecione novamente.');return found;}
function info(warning){return {open:Boolean(output&&!output.isDestroyed()),suspended,displayId:outputDisplay,warning};}
function notify(warning){if(control&&!control.isDestroyed())control.webContents.send('iptg-status',info(warning));}
function validate(s){if(!s||!['auto','manual','rehearsal'].includes(s.mode)||!E.SCENES.some(x=>x.id===s.manualScene))throw new Error('Estado inválido.');if(s.mode==='rehearsal'&&(!Number.isFinite(s.rehearsalOrigin)||!Number.isFinite(s.rehearsalReal)))throw new Error('Relógio de ensaio inválido.');return {mode:s.mode,manualScene:s.manualScene,config:E.validateConfig(s.config),black:Boolean(s.black),rehearsalOrigin:Number.isFinite(s.rehearsalOrigin)?s.rehearsalOrigin:null,rehearsalReal:Number.isFinite(s.rehearsalReal)?s.rehearsalReal:null,message:String(s.message||'').slice(0,350),reference:String(s.reference||'').slice(0,80)};}
function broadcast(){if(output&&!output.isDestroyed()&&!output.webContents.isLoading())output.webContents.send('iptg-state',{...state,audioLive:!suspended});}
function keepAwake(enable){if(enable&&blocker===null)blocker=powerSaveBlocker.start('prevent-display-sleep');else if(!enable&&blocker!==null){powerSaveBlocker.stop(blocker);blocker=null;}}
async function open(id,newState){
  state=validate(newState);const d=selected(id);outputDisplay=d.id;suspended=false;
  if(!output||output.isDestroyed()){
    output=createWindow({x:d.bounds.x,y:d.bounds.y,width:d.bounds.width,height:d.bounds.height,show:false,frame:false,autoHideMenuBar:true,skipTaskbar:false,title:'IPTG · Telão',autoplayPolicy:'no-user-gesture-required'});
    const win=output;
    win.on('closed',()=>{if(output===win){output=null;outputDisplay=null;suspended=false;keepAwake(false);notify();}});
    win.webContents.on('before-input-event',(e,input)=>{if(input.type==='keyDown'&&input.key==='Escape'){e.preventDefault();suspend();}});
    await win.loadFile('telao.html');if(win.isDestroyed())throw new Error('Janela de projeção fechada.');
  }else{output.setFullScreen(false);output.setBounds(d.bounds);}
  output.setBounds(d.bounds);output.setFullScreen(true);broadcast();output.showInactive();keepAwake(true);notify();return info();
}
function suspend(){if(output&&!output.isDestroyed()){output.setFullScreen(false);output.hide();suspended=true;broadcast();keepAwake(false);}notify();return info();}
function checkControl(e){if(!control||e.sender!==control.webContents||e.senderFrame!==control.webContents.mainFrame)throw new Error('Comando não autorizado.');}
function handle(channel,fn){ipcMain.handle(channel,(e,...args)=>{checkControl(e);return fn(...args);});}
app.whenReady().then(()=>{
  session.defaultSession.setPermissionRequestHandler((_wc,_perm,cb)=>cb(false));session.defaultSession.setPermissionCheckHandler(()=>false);
  handle('iptg-displays',displays);handle('iptg-open',open);handle('iptg-resume',open);handle('iptg-suspend',suspend);
  handle('iptg-send-state',s=>{state=validate(s);broadcast();return true;});
  ipcMain.handle('iptg-current-state',e=>{if(!output||e.sender!==output.webContents||e.senderFrame!==output.webContents.mainFrame)throw new Error('Origem inválida.');return {...state,audioLive:!suspended};});
  control=createWindow({width:1440,height:900,minWidth:900,minHeight:620,title:'IPTG · Controle de projeção',autoHideMenuBar:true});
  control.loadFile('index.html');
  control.on('closed',()=>{control=null;if(output&&!output.isDestroyed())output.close();keepAwake(false);app.quit();});
  const changed=()=>{if(control&&!control.isDestroyed())control.webContents.send('iptg-displays-changed');};
  screen.on('display-added',changed);screen.on('display-metrics-changed',changed);
  screen.on('display-removed',(_e,d)=>{if(d.id===outputDisplay){suspend();notify('Monitor de projeção desconectado. Selecione a saída e retome quando estiver pronta.');}changed();});
});
app.on('window-all-closed',()=>app.quit());
