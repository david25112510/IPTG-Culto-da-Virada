/* Audio local: samples originais, reprodução exclusiva na saída de projeção. */
(function(root){
  'use strict';
  function createCueTracker(){
    let last=null;
    return {count(frame,limit){
      if(frame.scene!=='final'||!Number.isInteger(frame.seconds)||frame.seconds<1||frame.seconds>limit){last=null;return null;}
      if(last===frame.seconds)return null;
      last=frame.seconds;return last;
    },reset(){last=null;}};
  }
  function createAudio(samples=root.IPTGAudioSamples){
    const tracker=createCueTracker(),buffers={},voices=new Set();
    let ctx,master,ready=false,failed=false,loading,enabled=true,volume=.45,scene='',live=false,lastBurst=-Infinity,countCues=0,fireCues=0;
    const AudioContext=root.AudioContext||root.webkitAudioContext;
    function stop(){for(const v of voices){try{v.source.stop();}catch{}}voices.clear();}
    function prepare(){
      if(!AudioContext||!samples){failed=true;return Promise.resolve(false);}
      if(!ctx){
        try{
          ctx=new AudioContext();master=ctx.createGain();master.gain.value=volume;
          const compressor=ctx.createDynamicsCompressor();
          compressor.threshold.value=-16;compressor.knee.value=14;compressor.ratio.value=5;compressor.attack.value=.004;compressor.release.value=.18;
          master.connect(compressor);compressor.connect(ctx.destination);
          loading=Promise.all(Object.entries(samples).map(async ([key,b64])=>{
            const data=Uint8Array.from(root.atob(b64),c=>c.charCodeAt(0));
            buffers[key]=await ctx.decodeAudioData(data.buffer);
          })).then(()=>{ready=!!buffers.count&&!!buffers.fire;return ready;}).catch(()=>{failed=true;return false;});
        }catch{failed=true;return Promise.resolve(false);}
      }
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
      return loading||Promise.resolve(ready);
    }
    function configure(on,level){
      const next=Boolean(on),v=Number.isFinite(level)?Math.max(0,Math.min(100,level))/100:.45;
      if((enabled&&!next)||(volume>0&&v===0))stop();
      enabled=next;volume=v;
      if(master)master.gain.setTargetAtTime(v,ctx.currentTime,.025);
    }
    function play(key,gain=1,rate=1,pan=0){
      if(!enabled||!live||volume===0||!ready||ctx.state!=='running'||!buffers[key])return false;
      // Keep overlapping firework tails under control and avoid clipping the PA.
      if(voices.size>=4){const oldest=voices.values().next().value;try{oldest.source.stop();}catch{}voices.delete(oldest);}
      const source=ctx.createBufferSource(),g=ctx.createGain();source.buffer=buffers[key];source.playbackRate.value=rate;g.gain.value=gain;source.connect(g);
      let panner;
      if(ctx.createStereoPanner){panner=ctx.createStereoPanner();panner.pan.value=pan;g.connect(panner);panner.connect(master);}else g.connect(master);
      const voice={source};voices.add(voice);
      source.onended=()=>{voices.delete(voice);source.disconnect();g.disconnect();if(panner)panner.disconnect();};
      source.start();return true;
    }
    function tick(frame,config,visible=true){
      configure(config.audioEnabled,config.audioVolume);
      const nextLive=visible&&!frame.black&&(frame.scene==='final'||frame.scene==='celebrate');
      if(scene!==frame.scene||(!nextLive&&live))stop();
      if(scene!==frame.scene||!nextLive)lastBurst=-Infinity;
      scene=frame.scene;live=nextLive;
      const second=tracker.count(frame,config.finalSeconds);
      if(live&&second!==null&&play('count',second<=3?1.25:1,second<=3?.91:1))countCues++;
    }
    function burst({x=.5,size=1}={}){
      if(!live||scene!=='celebrate'||!enabled||!ctx)return;
      const now=ctx.currentTime;
      if(now-lastBurst<.22)return;
      if(play('fire',Math.min(1.05,.60+size*.35),.91+(fireCues%4)*.055,(x-.5)*.9)){lastBurst=now;fireCues++;}
    }
    function reset(){stop();tracker.reset();scene='';live=false;lastBurst=-Infinity;}
    function status(){return failed?'unavailable':ready&&ctx?.state==='running'?'ready':ctx?.state==='suspended'?'locked':'loading';}
    return {prepare,tick,burst,reset,status,stats:()=>({countCues,fireCues,voices:voices.size})};
  }
  root.createIPTGAudio=createAudio;
  if(typeof module!=='undefined'&&module.exports)module.exports={createCueTracker,createAudio};
})(globalThis);
