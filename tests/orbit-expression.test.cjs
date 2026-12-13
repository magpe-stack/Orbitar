const {test}=require('node:test');const assert=require('node:assert/strict');const a=require('../orbit/architecture.js');const fs=require('node:fs');
test('gesture allowlist',()=>{assert.equal(a.normalize({fala:'oi',gesto:'saudacao'}).gesto,'saudacao');assert.equal(a.normalize({fala:'oi',gesto:'invalid'}).gesto,'neutro');});
test('prompt exposes gestures',()=>assert.match(a.systemPrompt('Orbit',['alegria']),/saudacao.*celebracao.*despedida/));
test('demo gesture',async()=>assert.equal((await a.request({messages:[{role:'user',text:'oi'}]})).gesto,'saudacao'));
test('floating pet script parses',()=>new Function(fs.readFileSync('orbit-window.js','utf8')));
