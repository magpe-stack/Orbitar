'use strict';
(function(root){
const iterations=600000, enc=new TextEncoder();
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a)));
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function validate(v){if(v==null)return null;if(v.version!==1||v.iterations!==iterations||typeof v.salt!=='string'||typeof v.iv!=='string'||typeof v.data!=='string'||v.data.length>100000||bytes(v.salt).length!==16||bytes(v.iv).length!==12||bytes(v.data).length<16)throw Error('Cofre inválido.');return {version:1,iterations,salt:v.salt,iv:v.iv,data:v.data};}
async function derive(password,salt){const base=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
async function seal(keys,key,salt){const iv=crypto.getRandomValues(new Uint8Array(12));const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(keys)));return {version:1,iterations,salt:b64(salt),iv:b64(iv),data:b64(data)};}
async function unlock(v,password){v=validate(v);const salt=bytes(v.salt),key=await derive(password,salt);const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(v.iv)},key,bytes(v.data));return {key,salt,keys:JSON.parse(new TextDecoder().decode(raw))};}
async function create(password){if(password.length<12&&!/^\d{4,8}$/.test(password))throw Error('Use PIN de 4 a 8 dígitos ou senha com pelo menos 12 caracteres.');const salt=crypto.getRandomValues(new Uint8Array(16));return {salt,key:await derive(password,salt),keys:{}};}
root.OrbitVault={validate,seal,unlock,create};
})(globalThis);
