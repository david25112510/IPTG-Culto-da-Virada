(function(){
  'use strict';
  const E=globalThis.IPTG, native=globalThis.iptgDesktop, $=id=>document.getElementById(id);
  let saved={};
  try{saved=JSON.parse(localStorage.getItem('iptg-2027')||'{}');}catch{}
  let state;
  try{state=E.initial(saved.config);}catch{state=E.initial();}
  let preview='service', output=null, outputOpen=false, suspended=false, displayId=String(saved.display||''), noticeTimer;
  let draftMessage=String(saved.message||'').slice(0,350),draftReference=String(saved.reference||'').slice(0,80);
  state.message=draftMessage;state.reference=draftReference;
  const stagePreview=createIPTGStage($('previewStage'),{preview:true}),stageLive=createIPTGStage($('liveStage'),{preview:true});
  const sceneNames=Object.fromEntries(E.SCENES.map(s=>[s.id,s.title]));
  const sceneCards=new Map();
  const names={welcome:'welcome',service:'service',countdown:'countdown',final:'final',celebrate:'celebrate',growth:'growth',message:'message'};
  const dateFormatter=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  $('message').value=draftMessage;$('reference').value=draftReference;
  function persist(){try{localStorage.setItem('iptg-2027',JSON.stringify({config:state.config,display:displayId,message:draftMessage,reference:draftReference}));}catch{notify('Não foi possível salvar preferências neste navegador.');}}
  function notify(msg){$('notice').textContent=msg;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').textContent='',4300);}
  function status(){const text=suspended?'Telão suspenso':outputOpen?'Telão aberto':'Telão fechado';$('connection').textContent=text;$('connection').classList.toggle('online',outputOpen&&!suspended);$('liveState').textContent=!outputOpen?'Saída fechada':suspended?'Saída suspensa':state.black?'Tela preta':'Saída ativa';$('suspend').disabled=!outputOpen||suspended;$('resume').disabled=!suspended;$('openOutput').textContent=outputOpen&&!suspended?'Selecionar / abrir telão':'Abrir telão';}
  function send(){if(native){native.sendState(state).catch(e=>notify('Falha ao atualizar telão: '+e.message));}else if(output&&!output.closed){output.postMessage({type:'iptg-state',state},'*');}}
  function update(){send();render();status();}
  function render(){
    const now=Date.now();
    const live=E.frame(state,now), pre=E.frame({...state,message:draftMessage,reference:draftReference},now,preview);
    stageLive.render(live); stagePreview.render(pre);
    $('wallClock').textContent=dateFormatter.format(now);
    $('previewName').textContent=sceneNames[preview];$('liveName').textContent=state.black?'Tela preta':sceneNames[live.scene];
    document.querySelectorAll('[data-mode]').forEach(btn=>{const active=btn.dataset.mode===state.mode;btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active));});
    $('blackout').classList.toggle('active',state.black);$('blackout').setAttribute('aria-pressed',String(state.black));$('blackout').textContent=state.black?'Retirar tela preta':'Tela preta';
    for(const [id,card] of sceneCards){card.classList.toggle('is-preview',id===preview);card.classList.toggle('is-live',id===live.scene&&!state.black);card.querySelector('small').textContent=id===live.scene&&!state.black?'Ao vivo':id===preview?'Prévia':'';card.setAttribute('aria-pressed',String(id===preview));}
    const s=E.schedule(state.config), virtual=E.timeInMode(state,now);
    const upcoming=[['service',s.start],['countdown',s.countdown],['final',s.final],['celebrate',s.midnight],['growth',s.growth]].find(([,t])=>virtual<t);
    $('scheduleLabel').textContent=state.mode==='rehearsal'?'ENSAIO · RELÓGIO SIMULADO':state.mode==='manual'?'MANUAL · PRÓXIMO MARCO':'PRÓXIMA ETAPA';
    $('nextScene').textContent=upcoming?sceneNames[upcoming[0]]:'Sequência concluída';
    $('nextTime').textContent=upcoming?dateFormatter.format(upcoming[1])+' · '+E.formatTime(E.remaining(upcoming[1],virtual)):dateFormatter.format(virtual);
  }
  function configureFields(){for(const k of ['start','countdown','midnight','finalSeconds','celebrationSeconds'])$(k).value=state.config[k];$('motion').checked=state.config.motion;$('audioEnabled').checked=state.config.audioEnabled;$('audioVolume').value=state.config.audioVolume;$('audioVolumeValue').textContent=state.config.audioVolume+'%';}
  function choosePreview(id){preview=id;render();}
  for(const scene of E.SCENES){const b=document.createElement('button');b.className='scene-card';b.title=scene.description;const img=document.createElement('img');img.className='scene-thumb';img.src='src/assets/'+names[scene.id]+'.webp';img.alt='';const cap=document.createElement('span');cap.className='scene-caption';const strong=document.createElement('strong');strong.textContent=scene.title;const badge=document.createElement('small');cap.append(strong,badge);b.append(img,cap);b.addEventListener('click',()=>choosePreview(scene.id));b.addEventListener('dblclick',()=>take());$('scenes').append(b);sceneCards.set(scene.id,b);}
  function take(){
    if(preview==='message'&&!draftMessage.trim()){notify('Escreva a mensagem antes de enviar.');$('message').focus();return;}
    state={...state,mode:'manual',manualScene:preview,message:draftMessage,reference:draftReference,black:false};
    update();notify('Cena ao vivo: '+sceneNames[preview]+'. Modo manual.');
  }
  $('take').addEventListener('click',take);
  function mode(m){
    if(m==='rehearsal'){state=E.rehearsal(state,120);}
    else if(m==='auto'){state={...state,mode:'auto',rehearsalOrigin:null,rehearsalReal:null};}
    else {state={...state,mode:'manual',manualScene:E.frame(state).scene,rehearsalOrigin:null,rehearsalReal:null};}
    update();
  }
  document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>mode(b.dataset.mode)));
  function test(n){state=E.rehearsal(state,n);update();notify('Modo ensaio ativo. Volte ao Automático para o culto.');}
  $('test10').onclick=()=>test(10);$('test120').onclick=()=>test(120);
  function toggleBlack(){state={...state,black:!state.black};update();}
  $('blackout').onclick=toggleBlack;
  $('audioEnabled').onchange=()=>{state={...state,config:{...state.config,audioEnabled:$('audioEnabled').checked}};persist();update();};
  $('audioVolume').oninput=()=>{const volume=Number($('audioVolume').value);$('audioVolumeValue').textContent=volume+'%';state={...state,config:{...state.config,audioVolume:volume}};persist();update();};
  $('motion').onchange=()=>{state={...state,config:{...state.config,motion:$('motion').checked}};persist();update();};
  $('message').oninput=e=>{draftMessage=e.target.value;persist();render();};
  $('reference').oninput=e=>{draftReference=e.target.value;persist();render();};
  $('messagePreview').onclick=()=>{choosePreview('message');notify('Mensagem preparada. Envie ao vivo quando desejar.');};
  function normalizedTime(v){return /^\d\d:\d\d$/.test(v)?v+':00':v;}
  $('scheduleForm').onsubmit=e=>{e.preventDefault();try{const config=E.validateConfig({...state.config,start:normalizedTime($('start').value),countdown:normalizedTime($('countdown').value),midnight:normalizedTime($('midnight').value),finalSeconds:Number($('finalSeconds').value),celebrationSeconds:Number($('celebrationSeconds').value)});state={...state,config};persist();configureFields();update();notify('Horários salvos.');}catch(e){notify(e.message);}};
  $('resetSchedule').onclick=()=>{state={...state,config:E.validateConfig({...E.DEFAULTS,audioEnabled:state.config.audioEnabled,audioVolume:state.config.audioVolume})};persist();configureFields();update();notify('Horários originais restaurados.');};
  function applyOutputStatus(info){outputOpen=Boolean(info.open);suspended=Boolean(info.suspended);status();if(info.warning)notify(info.warning);}
  async function listDisplays(){
    if(!native){$('display').disabled=true;$('outputHelp').textContent='Modo navegador: mova a janela de saída para o telão e pressione F11.';return;}
    try{const list=await native.displays();$('display').replaceChildren();const opt=document.createElement('option');opt.value='';opt.textContent='Secundário automático';$('display').append(opt);
      for(const d of list){const o=document.createElement('option');o.value=String(d.id);o.textContent=d.label+' · '+d.width+'×'+d.height+(d.primary?' (principal)':'');$('display').append(o);}
      if(!list.some(d=>String(d.id)===displayId))displayId='';
      $('display').value=displayId;$('outputHelp').textContent=list.length>1?'Saída nativa no monitor escolhido.':'Apenas um monitor detectado. Use Win+P → Estender.';
    }catch(e){notify('Não foi possível consultar os monitores.');}
  }
  $('display').onchange=()=>{displayId=$('display').value;persist();};
  async function open(){
    try{if(native){const result=await native.open(displayId,state);applyOutputStatus(result);}
      else {if(output&&!output.closed){output.focus();outputOpen=true;suspended=false;send();}else{output=window.open('telao.html','iptg-telao','popup=yes,width=1280,height=720');if(!output){notify('O navegador bloqueou a janela. Permita pop-ups.');return;}outputOpen=true;suspended=false;send();notify('Mova a janela para o telão e pressione F11.');}status();}
    }catch(e){notify(e.message);}
  }
  async function suspend(){
    if(native){try{applyOutputStatus(await native.suspend());}catch(e){notify(e.message);}return;}
    if(output&&!output.closed)output.close();output=null;outputOpen=false;suspended=true;status();notify('Saída suspensa. O relógio continua.');
  }
  async function resume(){if(native){try{applyOutputStatus(await native.resume(displayId,state));}catch(e){notify(e.message);}}else await open();}
  $('openOutput').onclick=open;$('suspend').onclick=suspend;$('resume').onclick=resume;
  if(native){native.onStatus(applyOutputStatus);native.onDisplays(listDisplays);}else{
    window.addEventListener('message',e=>{if(e.source===output&&e.data?.type==='iptg-ready'&&(e.origin===location.origin||e.origin==='null'))send();});
    window.addEventListener('beforeunload',()=>{if(output&&!output.closed)output.close();});
    setInterval(()=>{if(output&&output.closed){output=null;outputOpen=false;status();}if(output&&!output.closed)send();},1000);
  }
  window.addEventListener('keydown',e=>{if(e.repeat||e.target.closest('input,textarea,select,button,summary'))return;if(e.key.toLowerCase()==='b'){e.preventDefault();toggleBlack();}else if(e.key==='Enter'){e.preventDefault();take();}else if(e.key==='Escape'&&outputOpen){e.preventDefault();suspend();}});
  configureFields();listDisplays();status();update();setInterval(render,125);
})();
