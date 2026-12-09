'use strict';
(function(root){
 const DAY=86400000;
 function civil(y,m,d){if(![y,m,d].every(Number.isInteger)||y<1||y>9999||m<1||m>12||d<1||d>31)return null;const x=new Date(0);x.setUTCFullYear(y,m-1,d);return x.getUTCFullYear()===y&&x.getUTCMonth()===m-1&&x.getUTCDate()===d?x.getTime():null}
 function parse(s){const t=String(s).trim();let p=t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(p)return civil(+p[3],+p[2],+p[1]);p=t.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(p)return civil(+p[1],+p[2],+p[3]);p=t.match(/^(\d{2})(\d{2})(\d{4})$/);return p?civil(+p[3],+p[2],+p[1]):null}
 function parts(t){const x=new Date(t);return [x.getUTCFullYear(),x.getUTCMonth()+1,x.getUTCDate()]}
 function format(t){if(t===null||!Number.isFinite(t))return '';const [y,m,d]=parts(t);return `${String(d).padStart(2,'0')}/${String(m).padStart(2,'0')}/${String(y).padStart(4,'0')}`}
 function today(){const x=new Date();return civil(x.getFullYear(),x.getMonth()+1,x.getDate())}
 function monthDays(y,m){if(m===2)return y%4===0&&(y%100!==0||y%400===0)?29:28;return [4,6,9,11].includes(m)?30:31}
 function shift(t,months=0,days=0){if(t===null||!Number.isSafeInteger(months)||!Number.isSafeInteger(days))return null;const [y,m,d]=parts(t),index=(y-1)*12+m-1+months;if(index<0||index>=9999*12)return null;const yy=Math.floor(index/12)+1,mm=index%12+1;const result=civil(yy,mm,Math.min(d,monthDays(yy,mm)))+days*DAY;return result>=civil(1,1,1)&&result<=civil(9999,12,31)?result:null}
 function difference(a,b){return a===null||b===null?null:(b-a)/DAY}
 const api={civil,parse,parts,format,today,monthDays,shift,difference};if(typeof module==='object')module.exports=api;else root.OrbitarDatacalc=api;
})(globalThis);
