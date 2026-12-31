'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),E=require('../src/engine');
const s=E.schedule();
test('Horários absolutos de Brasília correspondem ao UTC',()=>{
  assert.equal(new Date(s.start).toISOString(),'2027-01-01T01:30:00.000Z');
  assert.equal(new Date(s.countdown).toISOString(),'2027-01-01T02:55:00.000Z');
  assert.equal(new Date(s.midnight).toISOString(),'2027-01-01T03:00:00.000Z');
});
test('Limites de todas as cenas, incluindo milissegundos',()=>{
 const pairs=[[s.start-1,'welcome'],[s.start,'service'],[s.countdown-1,'service'],[s.countdown,'countdown'],[s.final-1,'countdown'],[s.final,'final'],[s.midnight-1,'final'],[s.midnight,'celebrate'],[s.growth-1,'celebrate'],[s.growth,'growth']];
 for(const [t,name] of pairs)assert.equal(E.sceneAt(t),name);
});
test('Contagem final inclui 10 e 1, nunca exibe zero na sequência automática',()=>{
 const state=E.initial();assert.equal(E.frame(state,s.final).seconds,10);assert.equal(E.frame(state,s.midnight-1).seconds,1);assert.equal(E.frame(state,s.midnight).scene,'celebrate');
});
test('Relógio da recepção conta para início, culto conta para virada',()=>{
 const state=E.initial();assert.equal(E.frame(state,s.start-60000).digits,'00:01:00');assert.equal(E.frame(state,s.start).digits,'01:30:00');
});
test('Relógios não ficam negativos e preservam horas superiores a 24',()=>{
 assert.equal(E.remaining(s.midnight,s.midnight+10000),0);assert.equal(E.formatTime(100000),'27:46:40');
});
test('Ensaio isolado reproduz a virada e o tema, sem alterar data do sistema',()=>{
 const real=Date.UTC(2039,0,1),state=E.rehearsal(E.initial(),10,real);
 assert.equal(E.frame(state,real).scene,'final');assert.equal(E.frame(state,real).seconds,10);assert.equal(E.frame(state,real+10000).scene,'celebrate');assert.equal(E.frame(state,real+25000).scene,'growth');
});
test('Manual mantém a cena selecionada, com relógio absoluto real',()=>{
 const state={...E.initial(),mode:'manual',manualScene:'service'};
 assert.equal(E.frame(state,s.midnight+10000).scene,'service');assert.equal(E.frame(state,s.start).digits,'01:30:00');
});
test('Previa não muda ao vivo e ignora o blackout',()=>{
 const st={...E.initial(),black:true};assert.equal(E.frame(st,s.start).black,true);assert.equal(E.frame(st,s.start,'growth').black,false);assert.equal(E.frame(st,s.start,'growth').scene,'growth');assert.equal(E.frame(st,s.start).scene,'service');
});
test('Horários configuráveis e validação de entradas inválidas',()=>{
 assert.throws(()=>E.validateConfig({start:'24:00:00'}));assert.throws(()=>E.validateConfig({start:'23:58:00'}));assert.throws(()=>E.validateConfig({finalSeconds:0}));assert.throws(()=>E.validateConfig({celebrationSeconds:999}));assert.throws(()=>E.validateConfig({start:'22:30'}));
 const conf=E.validateConfig({start:'21:30:00',countdown:'23:50:00',midnight:'00:00:10',finalSeconds:20,celebrationSeconds:30});const t=E.schedule(conf);assert.equal(t.midnight-t.final,20000);assert.equal(t.growth-t.midnight,30000);assert.equal(E.sceneAt(t.start,conf),'service');
});
test('Retomada depois de projeção suspensa refaz fase pelo relógio',()=>{
 const config=E.initial();assert.equal(E.frame(config,s.start).scene,'service');assert.equal(E.frame(config,s.midnight+1).scene,'celebrate');assert.equal(E.frame(config,s.growth+15000).scene,'growth');
});
test('Todos os arquivos de arte possuem assinatura WebP e estão locais',()=>{
 const fs=require('node:fs'),path=require('node:path');for(const scene of E.SCENES){const b=fs.readFileSync(path.join(__dirname,'../src/assets',scene.id+'.webp'));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length>10000);}
});
