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
 function duration(a,b){if(a===null||b===null||a>b)return null;const [y,m]=parts(a),[yy,mm]=parts(b);let n=(yy-y)*12+mm-m;if(shift(a,n)>b)n--;return {years:Math.floor(n/12),months:n%12,totalMonths:n,days:difference(shift(a,n),b),totalDays:difference(a,b)}}
 function weekday(t){return t===null?'':new Date(t).toLocaleDateString('pt-BR',{weekday:'long',timeZone:'UTC'})}
 function info(t){if(t===null)return null;const [y,m]=parts(t),thursday=t+(4-(new Date(t).getUTCDay()||7))*DAY,isoYear=parts(thursday)[0],jan=new Date(0);jan.setUTCFullYear(isoYear,0,1);return {weekday:weekday(t),ordinal:difference(civil(y,1,1),t)+1,isoWeek:Math.floor((thursday-jan.getTime())/DAY/7)+1,isoYear,quarter:Math.ceil(m/3),semester:Math.ceil(m/6),monthDays:monthDays(y,m),yearDays:monthDays(y,2)===29?366:365,remaining:difference(t,civil(y,12,31))}}
 function workCount(a,b,week,holidays=[],inclusive=false){if(a===null||b===null||!Array.isArray(week)||week.length!==7)return null;const lo=Math.min(a,b),hi=Math.max(a,b)+(inclusive?DAY:0),n=(hi-lo)/DAY;let total=Math.floor(n/7)*week.filter(Boolean).length;for(let i=0;i<n%7;i++)if(week[new Date(lo+i*DAY).getUTCDay()])total++;for(const h of new Set(holidays))if(h>=lo&&h<hi&&week[new Date(h).getUTCDay()])total--;return total}
 function workShift(a,n,week,holidays=[]){if(a===null||!Number.isSafeInteger(n)||!Array.isArray(week)||week.length!==7||!week.some(Boolean))return null;if(!n)return a;const dir=Math.sign(n),goal=Math.abs(n),limit=dir>0?civil(9999,12,31):civil(1,1,1);let lo=1,hi=Math.abs(difference(a,limit));const count=k=>dir>0?workCount(a+DAY,a+k*DAY,week,holidays,true):workCount(a-k*DAY,a-DAY,week,holidays,true);if(!hi||count(hi)<goal)return null;while(lo<hi){const mid=Math.floor((lo+hi)/2);if(count(mid)>=goal)hi=mid;else lo=mid+1}return a+dir*lo*DAY}
 function countdown(a,b){const n=difference(a,b);return n===null?null:{days:Math.abs(n),direction:Math.sign(n),weeks:Math.floor(Math.abs(n)/7),remainder:Math.abs(n)%7}}
 function historyAdd(items,entry){return [entry,...items.filter(x=>JSON.stringify(x)!==JSON.stringify(entry))].slice(0,50)}
 function transferDate(t){if(!Number.isFinite(t))return null;const [y,m,d]=parts(t);if(civil(y,m,d)!==t)return null;return `${String(y).padStart(4,"0")}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`}
 function birthday(a,b,march=false){if(a===null||b===null||a>b)return null;const [y,m,d]=parts(a);let yy=parts(b)[0];const at=year=>m===2&&d===29&&monthDays(year,2)===28?civil(year,march?3:2,march?1:28):civil(year,m,d);let next=at(yy);if(next<b){yy++;next=at(yy)}return next===null?null:{date:next,age:yy-y,days:difference(b,next)}}
 function progress(a,b,t){if(a===null||b===null||t===null||b<=a)return null;return Math.max(0,Math.min(100,100*(t-a)/(b-a)))}
 const api={birthday,progress,transferDate,countdown,historyAdd,workCount,workShift,civil,parse,parts,format,today,monthDays,shift,difference,duration,weekday,info};if(typeof module==='object')module.exports=api;else root.OrbitarDatacalc=api;
})(globalThis);
