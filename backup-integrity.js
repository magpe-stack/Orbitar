/* Verificação de corrupção acidental do arquivo portátil. Não é assinatura nem cifra. */
(function(root,factory){'use strict';const api=factory(root.crypto);if(typeof module==='object'&&module.exports)module.exports=api;else root.OrbitarBackupIntegrity=api;})(globalThis,function(crypto){
 'use strict';
 const LIMIT=20*1024*1024,FORMAT='orbitar-backup',VERSION=1,ALGORITHM='SHA-256',encoder=new TextEncoder();
 const own=(o,k)=>!!o&&Object.hasOwn(o,k);
 function core(doc){
  if(!doc||doc.format!==FORMAT||typeof doc.exportedAt!=='string'||!doc.state||typeof doc.state!=='object'||Array.isArray(doc.state))throw Error('Formato do backup incompatível.');
  return {format:doc.format,exportedAt:doc.exportedAt,state:doc.state};
 }
 // Order of JSON object properties and whitespace are not part of the content.
 function canonical(doc){
  return JSON.stringify(core(doc),(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
 }
 async function digest(doc){
  if(!crypto?.subtle)throw Error('Verificação de integridade indisponível neste navegador.');
  const bytes=encoder.encode(canonical(doc));
  if(bytes.length>LIMIT)throw Error('O arquivo excede 20 MB.');
  try{return Array.from(new Uint8Array(await crypto.subtle.digest(ALGORITHM,bytes)),b=>b.toString(16).padStart(2,'0')).join('');}
  finally{bytes.fill(0);}
 }
 async function seal(payload){
  const doc=typeof payload==='string'?JSON.parse(payload):payload;
  const data=core(doc),hash=await digest(data);
  const result=JSON.stringify({...data,integrity:{version:VERSION,algorithm:ALGORITHM,digest:hash}},null,2);
  if(encoder.encode(result).length>LIMIT)throw Error('O arquivo excede o limite de abertura de 20 MB.');
  return result;
 }
 async function verify(doc){
  // Historic exports have no integrity metadata. Never treat a present but
  // invalid field as a legacy file, or normalize the state before checking.
  if(!own(doc,'integrity'))return false;
  const i=doc.integrity;
  if(!i||typeof i!=='object'||Array.isArray(i)||Object.keys(i).length!==3||i.version!==VERSION||i.algorithm!==ALGORITHM||typeof i.digest!=='string'||!/^[0-9a-f]{64}$/.test(i.digest)||Object.keys(doc).length!==4)throw Error('Verificação de integridade do backup inválida.');
  if(await digest(doc)!==i.digest)throw Error('A integridade do backup não confere. O arquivo pode estar corrompido ou alterado. Nenhum dado local foi substituído.');
  return true;
 }
 return Object.freeze({LIMIT,seal,verify});
});
