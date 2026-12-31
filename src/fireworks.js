/* Realtime celebration. All particles are procedural and offline. */
(function(root){
  'use strict';
  const W=1600,H=900,TAU=Math.PI*2;
  const palette=[[255,211,119],[255,242,193],[255,172,61],[255,252,228],[192,235,181],[232,191,120]];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const rgba=(c,a)=>'rgba('+c[0]+','+c[1]+','+c[2]+','+clamp(a,0,1).toFixed(3)+')';
  function createFireworks(canvas,options={}){
    const ctx=canvas.getContext('2d',{alpha:true});
    if(!ctx)return {setActive(){},reset(){}};
    const preview=Boolean(options.preview), density=preview?.48:1, cap=preview?650:1800;
    let active=false,raf=0,previous=0,elapsed=0,lastDraw=0,nextBeat=0,particles=[],rockets=[],blooms=[],confetti=[],nextFlake=1.1,seed=93471;
    const beats=[
      {t:0,x:.22,y:.30,s:1.12,k:'chrysanthemum'}, {t:.17,x:.78,y:.27,s:1.12,k:'chrysanthemum'},
      {t:.46,x:.13,y:.20,s:.90,k:'peony'}, {t:.57,x:.36,y:.12,s:.70,k:'ring'}, {t:.72,x:.87,y:.17,s:.86,k:'peony'}, {t:.80,x:.69,y:.12,s:.68,k:'ring'},
      {t:1.2,x:.10,y:.50,s:.86,k:'willow',r:1},{t:1.47,x:.91,y:.48,s:.89,k:'willow',r:1},
      {t:1.57,x:.25,y:.20,s:.87,k:'chrysanthemum'}, {t:1.76,x:.75,y:.20,s:.87,k:'peony'},
      {t:2.45,x:.22,y:.22,s:1.10,k:'peony',r:1},{t:2.78,x:.78,y:.21,s:1.05,k:'peony',r:1},
      {t:3.55,x:.08,y:.34,s:.64,k:'ring'},{t:3.75,x:.92,y:.34,s:.71,k:'ring'},
      {t:4.25,x:.32,y:.17,s:.83,k:'chrysanthemum',r:1},{t:4.55,x:.69,y:.15,s:.85,k:'chrysanthemum',r:1},
      {t:5.35,x:.14,y:.46,s:1.16,k:'willow'},{t:5.55,x:.87,y:.45,s:1.16,k:'willow'},
      {t:6.45,x:.16,y:.21,s:1.00,k:'peony',r:1},{t:6.62,x:.84,y:.20,s:1.00,k:'peony',r:1},
      {t:7.45,x:.32,y:.10,s:.66,k:'ring'},{t:7.57,x:.68,y:.10,s:.66,k:'ring'},
      {t:8.05,x:.10,y:.43,s:1.10,k:'chrysanthemum'},{t:8.25,x:.91,y:.43,s:1.10,k:'chrysanthemum'},
      {t:9.2,x:.21,y:.28,s:1.08,k:'willow',r:1},{t:9.4,x:.79,y:.28,s:1.08,k:'willow',r:1},
      {t:10.25,x:.09,y:.20,s:.77,k:'ring'},{t:10.4,x:.91,y:.20,s:.79,k:'ring'},
      {t:11.1,x:.25,y:.16,s:.90,k:'chrysanthemum'},{t:11.3,x:.75,y:.16,s:.93,k:'chrysanthemum'},
      {t:12.0,x:.13,y:.39,s:1.24,k:'willow'},{t:12.17,x:.87,y:.39,s:1.24,k:'willow'},
      {t:13.0,x:.32,y:.13,s:.82,k:'peony'},{t:13.18,x:.68,y:.13,s:.87,k:'peony'},
      {t:13.55,x:.08,y:.25,s:.85,k:'ring'},{t:13.7,x:.92,y:.25,s:.85,k:'ring'}
    ];
    function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    const between=(a,b)=>a+(b-a)*rnd();
    const pick=arr=>arr[Math.floor(rnd()*arr.length)];
    function centerMask(x,y){
      // Preserve the title baked into the artwork, while sparks wrap around it.
      const horizontal=clamp((Math.abs(x/W-.5)-.18)/.15,0,1);
      const vertical=clamp((.25-y/H)/.13,0,1);
      return .21+.79*Math.max(horizontal,vertical);
    }
    function burst(x,y,size,kind){
      if(typeof options.onBurst==='function')options.onBurst({x:x/W,y:y/H,size,kind});
      const ring=kind==='ring',willow=kind==='willow';
      const count=Math.floor((ring?106:willow?158:186)*density);
      const main=pick([palette[0],palette[1],palette[3],palette[4]]);
      blooms.push({x,y,age:0,life:1.15,radius:size*250,color:main});
      for(let i=0;i<count;i++){
        const angle=TAU*i/count+between(-.035,.035),spread=ring?between(.88,1.06):Math.pow(rnd(),.45)*.82+.20;
        const speed=(ring?215:willow?250:292)*size*spread;
        const color=rnd()<.70?main:pick(palette);
        const life=willow?between(2.0,3.45):between(1.25,2.6);
        particles.push({x,y,px:x,py:y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,age:0,life,color,
          width:between(.75,1.85)*size,drag:willow?.91:between(.86,.97),g:willow?94:between(55,88),trail:willow?1.0:between(.23,.65),phase:rnd()*TAU,glitter:rnd()<.22});
      }
      // Tiny silver and gold core sparks create a rich, layered explosion.
      for(let i=0;i<Math.floor(28*density);i++){
        const a=rnd()*TAU,v=between(85,230)*size;
        particles.push({x,y,px:x,py:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,age:0,life:between(.38,.95),color:palette[3],width:between(1.2,2.6),drag:.83,g:55,trail:.35,phase:rnd()*TAU,glitter:false});
      }
      if(particles.length>cap)particles.splice(0,particles.length-cap);
    }
    function launch(b){
      const x=W*b.x,y=H*b.y,from=x+(x<W/2?-1:1)*between(40,105);
      rockets.push({x:from,y:H+18,x0:from,y0:H+18,tx:x,ty:y,age:0,life:between(.62,.85),b,trail:[]});
    }
    function drawTrail(p,alpha){
      const length=(p.trail*4+1.5),dx=(p.x-p.px)*length,dy=(p.y-p.py)*length;
      ctx.lineCap='round';
      ctx.strokeStyle=rgba(p.color,alpha*.25);ctx.lineWidth=p.width*4.2;
      ctx.beginPath();ctx.moveTo(p.x-dx,p.y-dy);ctx.lineTo(p.x,p.y);ctx.stroke();
      ctx.strokeStyle=rgba(p.color,alpha*.95);ctx.lineWidth=p.width;
      ctx.beginPath();ctx.moveTo(p.x-dx*.77,p.y-dy*.77);ctx.lineTo(p.x,p.y);ctx.stroke();
      ctx.fillStyle=rgba(p.color,alpha);ctx.beginPath();ctx.arc(p.x,p.y,p.width*.9,0,TAU);ctx.fill();
      if(p.glitter){ctx.fillStyle=rgba(palette[3],alpha*.78);ctx.fillRect(p.x-.45,p.y-.45,.9,.9);}
    }
    function update(dt){
      elapsed+=dt;
      const cycle=(elapsed%15),phase=Math.floor(elapsed/15);
      if(nextBeat>=beats.length&&(phase>Math.floor((elapsed-dt)/15)))nextBeat=0;
      while(nextBeat<beats.length&&beats[nextBeat].t<=cycle){const b=beats[nextBeat++];if(b.r)launch(b);else burst(b.x*W,b.y*H,b.s,b.k);}
      for(let i=rockets.length-1;i>=0;i--){const r=rockets[i];r.age+=dt;const p=clamp(r.age/r.life,0,1),e=p*(2-p);r.x=r.x0+(r.tx-r.x0)*p;r.y=r.y0+(r.ty-r.y0)*e;r.trail.push([r.x,r.y]);if(r.trail.length>13)r.trail.shift();if(p>=1){burst(r.tx,r.ty,r.b.s,r.b.k);rockets.splice(i,1);}}
      for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.age+=dt;if(p.age>=p.life){particles.splice(i,1);continue;}p.px=p.x;p.py=p.y;const drag=Math.pow(p.drag,dt*5);p.vx*=drag;p.vy=p.vy*drag+p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;}
      for(let i=blooms.length-1;i>=0;i--){blooms[i].age+=dt;if(blooms[i].age>=blooms[i].life)blooms.splice(i,1);}
      // Low golden fountains keep the frame moving during the rocket launches.
      for(const side of [-1,1])for(let j=0;j<(preview?1:2);j++){
        const x=W*(side<0?.105:.895)+between(-9,9),y=H*.91+between(-5,4);
        particles.push({x,y,px:x,py:y,vx:side*between(8,112)+between(-55,55),vy:-between(235,500),age:0,life:between(.63,1.48),color:pick([palette[0],palette[1],palette[2],palette[3]]),width:between(.8,1.9),drag:.94,g:290,trail:.78,phase:rnd()*TAU,glitter:rnd()<.25});
      }
      if(particles.length>cap)particles.splice(0,particles.length-cap);
      // Gold foil falls in the foreground. Rotation creates changing reflections.
      while(elapsed>=nextFlake){
        const side=rnd()<.5?0:1,x=(side?between(.75,.99):between(.01,.25))*W;
        if(confetti.length<(preview?28:70))confetti.push({x,y:-20,vx:between(-15,15),vy:between(62,112),angle:rnd()*TAU,turn:between(-2.8,2.8),w:between(2.8,6.5),h:between(5.5,14),phase:rnd()*TAU,color:pick([palette[0],palette[1],palette[2],palette[4]])});
        nextFlake+=preview?.21:.105;
      }
      for(let i=confetti.length-1;i>=0;i--){const p=confetti[i];p.y+=p.vy*dt;p.x+=(p.vx+Math.sin(p.phase+elapsed*1.6)*19)*dt;p.angle+=p.turn*dt;if(p.y>H+20)confetti.splice(i,1);}
    }
    function draw(){
      const rect=canvas.getBoundingClientRect();if(rect.width<1||rect.height<1)return;
      const dpr=Math.min(root.devicePixelRatio||1,preview?1.15:1.5),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      ctx.setTransform(w/W,0,0,h/H,0,0);ctx.clearRect(0,0,W,H);ctx.globalCompositeOperation='lighter';
      for(const b of blooms){const t=b.age/b.life,f=Math.pow(1-t,2),rad=30+b.radius*Math.pow(t,.46);const g=ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,rad);g.addColorStop(0,rgba(b.color,.48*f));g.addColorStop(.13,rgba(b.color,.17*f));g.addColorStop(1,rgba(b.color,0));ctx.fillStyle=g;ctx.fillRect(b.x-rad,b.y-rad,rad*2,rad*2);ctx.strokeStyle=rgba(b.color,.10*f);ctx.lineWidth=2;ctx.beginPath();ctx.arc(b.x,b.y,rad*.84,0,TAU);ctx.stroke();}
      for(const r of rockets){for(let i=1;i<r.trail.length;i++){const a=r.trail[i-1],b=r.trail[i];ctx.strokeStyle=rgba(palette[0],i/r.trail.length*.9);ctx.lineWidth=1+i/r.trail.length*3;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();}ctx.fillStyle=rgba(palette[3],.98);ctx.beginPath();ctx.arc(r.x,r.y,3.2,0,TAU);ctx.fill();}
      for(const p of particles){const life=1-p.age/p.life,fade=Math.min(1,p.age*20)*Math.pow(life,.60);const flicker=p.glitter?.67+.33*Math.sin(p.phase+p.age*13):1;const alpha=fade*flicker*centerMask(p.x,p.y);if(alpha>.015)drawTrail(p,alpha);}
      ctx.globalCompositeOperation='source-over';
      for(const p of confetti){const flip=Math.cos(p.angle),alpha=(.4+.36*Math.abs(flip))*centerMask(p.x,p.y);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle*.68);ctx.fillStyle=rgba(p.color,alpha);ctx.fillRect(-p.w*Math.abs(flip)*.5,-p.h*.5,p.w*Math.abs(flip)+.5,p.h);ctx.fillStyle=rgba(palette[3],alpha*.6);ctx.fillRect(-.45,-p.h*.5,.9,p.h);ctx.restore();}
    }
    function loop(now){
      if(!active||!canvas.isConnected){active=false;raf=0;return;}
      raf=root.requestAnimationFrame(loop);
      if(now-lastDraw<1000/32)return;
      const dt=previous?clamp((now-previous)/1000,0,.075):.035;previous=now;lastDraw=now;
      update(dt);draw();
    }
    function reset(){previous=0;lastDraw=0;elapsed=0;nextBeat=0;nextFlake=1.1;seed=93471;particles=[];rockets=[];blooms=[];confetti=[];ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);}
    function setActive(on){
      const reduced=root.matchMedia&&root.matchMedia('(prefers-reduced-motion: reduce)').matches;
      on=Boolean(on&&!reduced);
      if(on===active)return;
      active=on;canvas.hidden=!on;
      if(on){reset();raf=root.requestAnimationFrame(loop);}
      else{if(raf)root.cancelAnimationFrame(raf);raf=0;reset();}
    }
    canvas.hidden=true;
    return {setActive,reset};
  }
  root.createIPTGFireworks=createFireworks;
})(globalThis);
