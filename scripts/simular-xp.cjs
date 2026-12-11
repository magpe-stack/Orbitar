'use strict';
const profiles=[['Casual',30,1,2,3],['Moderado',60,3,2,5],['Regular',120,5,5,5],['Dedicado',180,8,8,5],['Intensivo',360,10,8,5]];
function simulate({minutes,tasks,habits,days,weeks=46,cost=267300,balance=0}) {
 for(const [k,v] of Object.entries({minutes,tasks,habits,days,weeks,cost,balance})) if(!Number.isSafeInteger(v)||v<0) throw new RangeError(k);
 if(days>7||weeks>52||minutes>1440) throw new RangeError('calendário');
 const daily=minutes+10*tasks+5*habits, annual=daily*days*weeks, remaining=Math.max(0,cost-balance), activeDays=remaining===0?0:daily?Math.ceil(remaining/daily):Infinity;
 return {daily,annual,remaining,activeDays,years:remaining===0?0:annual?remaining/annual:Infinity,focusHours:activeDays===0?0:minutes===0?0:activeDays*minutes/60};
}
module.exports={simulate,profiles};
if(require.main===module) console.table(profiles.map(([profile,minutes,tasks,habits,days])=>({profile,...simulate({minutes,tasks,habits,days})})));
