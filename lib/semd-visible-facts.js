// Display-only registration facts. Never use these for plan assessment.
const compactLabels = new Map([
 ['Медицинское свидетельство о смерти','МСС'],
 ['Документ, содержащий сведения медицинского свидетельства о смерти в бумажной форме','МСС (бумажное)'],
 ['Медицинское свидетельство о перинатальной смерти','МСПС'],
 ['Документ, содержащий сведения медицинского свидетельства о перинатальной смерти в бумажной форме','МСПС (бумажное)'],
 ['Медицинское свидетельство о рождении','МСР'],
 ['Сведения о результатах диспансеризации или профилактического медицинского осмотра','Результаты ДОГВН/ПМО (сведения)'],
 ['Результаты профилактического медицинского осмотра / диспансеризации','Результаты ДОГВН/ПМО'],
 ['Сведения о медицинском осмотре по репродуктивному здоровью','Репродуктивное здоровье'],
 ['Эпикриз в стационаре выписной','Стационар'],
 ['Выписной эпикриз из родильного дома','Роддом'],
 ['Эпикриз по законченному случаю амбулаторный','Амбул. эпикриз'],
 ['Протокол консультации','Консультации'],
 ['Выписка из протокола решения врачебной комиссии','Выписка ВК'],
 ['Протокол консилиума врачей','Консилиум'],
 ['Льготный рецепт на лекарственный препарат, изделие медицинского назначения и специализированный продукт лечебного питания','Льготный рецепт'],
 ['Рецепт на лекарственный препарат','Рецепт'],
]);
const validCount = n => Number.isSafeInteger(n) && n >= 0 ? n : null;
export function getVisibleSemdFacts(november, operational, key, regionalId) {
 const refKey = november.references[key]?.length ? key : regionalId;
 if (!refKey || !november.references[refKey]?.length) return null;
 const nov = november.references[refKey];
 const op = operational.references[refKey] ?? [];
 const rows = nov.map(row => {
   const matches = op.filter(item => item.name === row.name && item.oid === row.oid);
   return {name:row.name, label:compactLabels.get(row.name) ?? row.name,
     november:validCount(row.count), operational:matches.length===1 ? validCount(matches[0].count) : null,
     test:validCount(row.testCount)};
 });
 const isFrloz = refKey === 'federal:agreement:6';
 const isSix = refKey === 'federal:agreement:7';
 if(isSix) {
   return {key:refKey,kind:'sixTypes',rows,
     november:rows.filter(r=>r.november!==null&&r.november>=100).length,
     operational:rows.filter(r=>r.operational!==null&&r.operational>=100).length,
     novemberMissing:rows.filter(r=>r.november===null).length,
     operationalMissing:rows.filter(r=>r.operational===null).length,
     total:rows.length,novemberPeriod:november.period,operationalPeriod:operational.period};
 }
 if(isFrloz) {
   return {key:refKey,kind:'types',rows,
     november:rows.every(r=>r.november!==null)?rows.filter(r=>r.november>0).length:null,
     operational:rows.every(r=>r.operational!==null)?rows.filter(r=>r.operational>0).length:null,
     total:rows.length,novemberPeriod:november.period,operationalPeriod:operational.period};
 }
 return {key:refKey,kind:'registrations',rows,novemberPeriod:november.period,operationalPeriod:operational.period};
}
