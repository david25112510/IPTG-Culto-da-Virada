(function(){
  'use strict';
  const E=globalThis.IPTG,native=globalThis.iptgDesktop;
  let state={...E.initial(),black:true};
  const stage=createIPTGStage(document.getElementById('outputStage'));
  function receive(s){
    if(!s||!['auto','manual','rehearsal'].includes(s.mode)||!E.SCENES.some(x=>x.id===s.manualScene))return;
    try{state={...s,config:E.validateConfig(s.config)};render();}catch{}
  }
  function render(){stage.render(E.frame(state));}
  if(native){native.onState(receive);native.currentState().then(receive).catch(()=>{});}
  else{const btn=document.getElementById('fullScreen');btn.hidden=false;
    let toolTimer;function showTools(){document.body.classList.add('show-tools');clearTimeout(toolTimer);toolTimer=setTimeout(()=>document.body.classList.remove('show-tools'),2300);}
    window.addEventListener('pointermove',showTools);window.addEventListener('pointerleave',()=>document.body.classList.remove('show-tools'));showTools();
    btn.onclick=()=>{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else document.documentElement.requestFullscreen().catch(()=>{});};
    document.addEventListener('fullscreenchange',()=>btn.textContent=document.fullscreenElement?'Sair da tela cheia':'⛶ Tela cheia');
    window.addEventListener('message',e=>{if(e.source===window.opener&&e.data?.type==='iptg-state'&&(e.origin===location.origin||e.origin==='null'))receive(e.data.state);});
    if(window.opener)window.opener.postMessage({type:'iptg-ready'},'*');
    setInterval(()=>{if(!window.opener||window.opener.closed){state={...state,black:true};render();}},1000);
  }
  render();setInterval(render,100);
})();
