(function(root){
  'use strict';
  const artwork={
    welcome:'welcome.webp',service:'service.webp',countdown:'countdown.webp',final:'final.webp',
    celebrate:'celebrate.webp',growth:'growth.webp',message:'message.webp'
  };
  const church='IGREJA PENTECOSTAL TEMPLO DA GLÓRIA';
  function createStage(element, options={}){
    const make=(tag,cls,parent=element)=>{const e=document.createElement(tag);e.className=cls;parent.append(e);return e;};
    element.replaceChildren();
    const a=make('div','art art-a'), b=make('div','art art-b'), light=make('div','light-sweep'), glow=make('div','glow'), particles=make('div','particles');
    for(let i=0;i<(options.preview?12:42);i++){const p=make('i','particle',particles);p.style.setProperty('--x',((i*37.77)%100).toFixed(2)+'%');p.style.setProperty('--y',((i*19.23)%100).toFixed(2)+'%');p.style.setProperty('--d',(-i*0.71)+'s');p.style.setProperty('--t',(6+i%8)+'s');p.style.setProperty('--s',(0.13+i%5*0.05)+'cqw');}
    const opening=make('div','celebration-opening');opening.setAttribute('aria-hidden','true');
    opening.style.backgroundImage='url("src/assets/'+artwork.final+'")';
    const openingChurch=make('div','celebration-opening-church',opening);openingChurch.textContent=church;
    const openingTitles=make('div','celebration-opening-titles',opening);
    const openingGreeting=make('div','celebration-opening-greeting',openingTitles);openingGreeting.textContent='FELIZ ANO NOVO';
    const openingYear=make('div','celebration-opening-year',openingTitles);openingYear.textContent='2027';
    const celebration=make('canvas','celebration-canvas');celebration.setAttribute('aria-hidden','true');celebration.hidden=true;
    const fireworks=typeof root.createIPTGFireworks==='function'?root.createIPTGFireworks(celebration,options):null;
    const content=make('div','stage-content');
    const header=make('div','stage-church',content);header.textContent=church;
    const title=make('div','project-title',content), value=make('div','project-value',content), sub=make('div','project-sub',content);
    const clock=make('div','project-clock',element), clockLabel=make('span','clock-label',clock), clockDigits=make('strong','clock-digits',clock);
    const black=make('div','black-layer');black.setAttribute('aria-hidden','true');
    let lastScene='',lastDigits='',active=0;
    // Load all local backgrounds early; no network dependencies.
    const preload=Object.values(artwork).map(file=>{const img=new Image();img.src='src/assets/'+file;return img;});
    function setScene(scene){
      if(scene===lastScene)return;
      const incoming=active===0?a:b, outgoing=active===0?b:a;
      incoming.style.backgroundImage='url("src/assets/'+artwork[scene]+'")';
      incoming.classList.add('active');outgoing.classList.remove('active');active=1-active;
      element.dataset.scene=scene;lastScene=scene;lastDigits='';
      title.textContent='';value.textContent='';sub.textContent='';value.style.fontSize='';value.classList.remove('wide-number');
    }
    function render(f){
      const scene=Object.hasOwn(artwork,f.scene)?f.scene:'service';
      setScene(scene);
      element.classList.toggle('still',!f.motion);
      element.classList.toggle('is-black',Boolean(f.black));
      if(fireworks)fireworks.setActive(scene==='celebrate'&&f.motion&&!f.black);
      header.hidden=!['countdown','final','growth','message'].includes(scene);
      content.hidden=!['countdown','final','growth','message'].includes(scene);
      clock.hidden=!['welcome','service','message'].includes(scene);
      clockLabel.textContent=scene==='welcome'?'INÍCIO DO CULTO EM':'FALTAM PARA 2027';
      if(clockDigits.textContent!==f.digits)clockDigits.textContent=f.digits;
      if(scene==='countdown'||scene==='final'){
        title.textContent=scene==='final'?'2027 ESTÁ CHEGANDO':'FALTAM PARA 2027';
        const digits=scene==='final'&&f.seconds<=60?String(f.seconds):f.digits;
        value.classList.toggle('wide-number',scene==='final'&&f.seconds>60);
        if(lastDigits!==digits){value.textContent=digits;lastDigits=digits;if(scene==='final'&&f.motion){value.classList.remove('pulse');void value.offsetWidth;value.classList.add('pulse');}}
        sub.textContent=scene==='countdown'?'HORAS  ·  MINUTOS  ·  SEGUNDOS':'SEGUNDOS';
      }else if(scene==='message'){
        value.textContent=f.message||'';
        value.dataset.length=String((f.message||'').length);
        value.style.fontSize=(f.message||'').length>230?'2.85cqw':(f.message||'').length>130?'3.45cqw':'4.4cqw';
        sub.textContent=f.reference||'';
      }
      if(scene==='growth'){title.textContent='';value.textContent='';sub.textContent='';}
    }
    return {render,preload};
  }
  root.createIPTGStage=createStage;
})(globalThis);
