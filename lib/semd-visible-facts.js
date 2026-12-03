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
 const isTest = refKey === 'federal:agreement:7';
 if(isFrloz || isTest) {
   const field=isTest?'test':'november';
   const threshold=isTest?100:1;
   const complete=rows.every(r=>r[field]!==null);
   const opComplete=rows.every(r=>r.operational!==null);
   return {key:refKey,kind:isTest?'test':'types',rows,
     november:complete?rows.filter(r=>r[field]>=threshold).length:null,
     operational:isTest?null:opComplete?rows.filter(r=>r.operational>0).length:null,
     total:rows.length,novemberPeriod:november.period,operationalPeriod:operational.period,
     testPeriod:isTest?november.patches?.['7']?.regionalPeriod??null:null};
 }
 return {key:refKey,kind:'registrations',rows,novemberPeriod:november.period,operationalPeriod:operational.period};
}
