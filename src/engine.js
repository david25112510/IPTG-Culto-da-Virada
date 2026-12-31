/* Rules shared by Electron and the dependency-free browser edition. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.IPTG = api;
})(typeof globalThis === 'object' ? globalThis : this, function() {
  'use strict';
  const SCENES = [
    {id:'welcome', title:'Recepção', description:'Boas-vindas e início do culto'},
    {id:'service', title:'Culto da Virada', description:'Arte principal e relógio discreto'},
    {id:'countdown', title:'Contagem regressiva', description:'Relógio em destaque'},
    {id:'final', title:'Últimos segundos', description:'Contagem de 10 a 1'},
    {id:'celebrate', title:'Feliz 2027', description:'Celebração'},
    {id:'growth', title:'Ano do Crescimento', description:'Revelação do tema'},
    {id:'message', title:'Mensagem / versículo', description:'Texto personalizado'}
  ];
  const DEFAULTS = Object.freeze({start:'22:30:00', countdown:'23:55:00', midnight:'00:00:00', finalSeconds:10, celebrationSeconds:15, motion:true, audioEnabled:true, audioVolume:45});
  const validTime = t => typeof t === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(t);
  const secondsOf = t => t.split(':').reduce((n,x)=>n*60+Number(x),0);
  function eventTime(t, nextDay=false) {
    return Date.parse((nextDay?'2027-01-01':'2026-12-31')+'T'+t+'-03:00');
  }
  function validateConfig(input = {}) {
    const c = {...DEFAULTS,...input};
    for (const k of ['start','countdown','midnight']) if(!validTime(c[k])) throw new Error('Horário inválido: '+k);
    if (!Number.isInteger(c.finalSeconds)||c.finalSeconds<1||c.finalSeconds>60) throw new Error('Contagem final: 1 a 60 segundos.');
    if (!Number.isInteger(c.celebrationSeconds)||c.celebrationSeconds<1||c.celebrationSeconds>300) throw new Error('Celebração: 1 a 300 segundos.');
    if(typeof c.audioEnabled!=='boolean'||!Number.isInteger(c.audioVolume)||c.audioVolume<0||c.audioVolume>100) throw new Error('Som: volume de 0 a 100%.');
    const start=eventTime(c.start), countdown=eventTime(c.countdown), midnight=eventTime(c.midnight,true);
    if (!(start<countdown && countdown<midnight-c.finalSeconds*1000)) throw new Error('O início deve anteceder a preparação e a contagem final.');
    return {start:c.start,countdown:c.countdown,midnight:c.midnight,finalSeconds:c.finalSeconds,celebrationSeconds:c.celebrationSeconds,motion:c.motion!==false,audioEnabled:c.audioEnabled,audioVolume:c.audioVolume};
  }
  function schedule(config=DEFAULTS) {
    const c=validateConfig(config);
    const midnight=eventTime(c.midnight,true);
    return {start:eventTime(c.start), countdown:eventTime(c.countdown), final:midnight-c.finalSeconds*1000, midnight, growth:midnight+c.celebrationSeconds*1000};
  }
  function sceneAt(now, config=DEFAULTS) {
    const s=schedule(config);
    if(now<s.start) return 'welcome';
    if(now<s.countdown) return 'service';
    if(now<s.final) return 'countdown';
    if(now<s.midnight) return 'final';
    if(now<s.growth) return 'celebrate';
    return 'growth';
  }
  const remaining=(target, now)=>Math.max(0, Math.ceil((target-now)/1000));
  function formatTime(total) {
    const n=Math.max(0,Math.floor(total));
    const h=Math.floor(n/3600);
    return [h,Math.floor(n%3600/60),n%60].map(x=>String(x).padStart(2,'0')).join(':');
  }
  function timeInMode(state, realNow=Date.now()) {
    return state.mode==='rehearsal' && Number.isFinite(state.rehearsalOrigin) && Number.isFinite(state.rehearsalReal)
      ? state.rehearsalOrigin + Math.max(0,realNow-state.rehearsalReal):realNow;
  }
  function frame(state,realNow=Date.now(),override=null) {
    const now=timeInMode(state,realNow), s=schedule(state.config);
    const scene=override || (state.mode==='manual'?state.manualScene:sceneAt(now,state.config));
    const seconds=remaining(scene==='welcome'?s.start:s.midnight,now);
    return {scene,now,seconds,digits:formatTime(seconds),black:!override&&Boolean(state.black),motion:state.config.motion,mode:state.mode,message:state.message||'',reference:state.reference||''};
  }
  function initial(config=DEFAULTS) {
    return {mode:'auto',manualScene:'service',config:validateConfig(config),black:false,rehearsalOrigin:null,rehearsalReal:null,message:'',reference:''};
  }
  function rehearsal(state,seconds=10,now=Date.now()){
    return {...state,mode:'rehearsal',black:false,rehearsalOrigin:schedule(state.config).midnight-seconds*1000,rehearsalReal:now};
  }
  return {SCENES,DEFAULTS,validTime,secondsOf,eventTime,validateConfig,schedule,sceneAt,remaining,formatTime,timeInMode,frame,initial,rehearsal};
});
