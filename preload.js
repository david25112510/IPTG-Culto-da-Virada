'use strict';
const {contextBridge,ipcRenderer}=require('electron');
const subscribe=(channel,fn)=>{if(typeof fn!=='function')return;const wrapped=(_e,data)=>fn(data);ipcRenderer.on(channel,wrapped);return ()=>ipcRenderer.removeListener(channel,wrapped);};
contextBridge.exposeInMainWorld('iptgDesktop',{
  displays:()=>ipcRenderer.invoke('iptg-displays'),
  open:(id,state)=>ipcRenderer.invoke('iptg-open',id,state),
  suspend:()=>ipcRenderer.invoke('iptg-suspend'),
  resume:(id,state)=>ipcRenderer.invoke('iptg-resume',id,state),
  sendState:state=>ipcRenderer.invoke('iptg-send-state',state),
  currentState:()=>ipcRenderer.invoke('iptg-current-state'),
  onStatus:fn=>subscribe('iptg-status',fn),
  onDisplays:fn=>subscribe('iptg-displays-changed',fn),
  onState:fn=>subscribe('iptg-state',fn)
});
