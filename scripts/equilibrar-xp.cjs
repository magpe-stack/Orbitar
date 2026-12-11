'use strict';
const {profiles,simulate}=require('./simular-xp.cjs');
// Cenários de estudo, não regras de produção. Bônus por dia ativo, sem sequência.
function compare(input,bonus=100){
 if(!Number.isSafeInteger(bonus)||bonus<0)throw new RangeError('bonus');
 const base=simulate(input), daily=base.daily+(base.daily>0?bonus:0), annual=daily*input.days*(input.weeks??46);
 return {baseYears:base.years,daily,annual,years:base.remaining===0?0:annual?base.remaining/annual:Infinity};
}
module.exports={compare};
if(require.main===module)console.table(profiles.map(([profile,minutes,tasks,habits,days])=>({profile,...compare({minutes,tasks,habits,days})})));
