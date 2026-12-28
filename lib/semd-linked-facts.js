// All quantities are regional, by source name; operational registration status is not a federal status.
const names = {
  birth: ['Медицинское свидетельство о рождении'],
  death: ['Медицинское свидетельство о смерти','Документ, содержащий сведения медицинского свидетельства о смерти в бумажной форме','Медицинское свидетельство о перинатальной смерти','Документ, содержащий сведения медицинского свидетельства о перинатальной смерти в бумажной форме'],
  semd228: ['Сведения о результатах диспансеризации или профилактического медицинского осмотра','Результаты профилактического медицинского осмотра / диспансеризации','Сведения о медицинском осмотре по репродуктивному здоровью'],
  hospital: ['Эпикриз в стационаре выписной','Выписной эпикриз из родильного дома'],
  ambulatoryCase: ['Эпикриз по законченному случаю амбулаторный'],
  tvspDiagnostic: ['Протокол инструментального исследования'],
  tvspAmbulatory: ['Эпикриз по законченному случаю амбулаторный','Протокол консультации'],
  tvspLaboratory: ['Протокол лабораторного исследования'],
  smpFederal: ['Карта вызова скорой медицинской помощи'],
  tvspStationary: ['Эпикриз в стационаре выписной','Выписной эпикриз из родильного дома'],
  smp: ['Карта вызова скорой медицинской помощи'],
  elmk: ['Медицинское заключение по результатам медицинского осмотра работника для предоставления в подсистему ЭЛМК'],
  tmkRemd: ['Протокол телемедицинской консультации'],
  oncologyCouncil: ['Протокол консилиума врачей онкологического'],
  'federal:agreement:4': ['Протокол инструментального исследования'],
  'federal:agreement:34': ['Справка о постановке на учет по беременности'],
  'federal:agreement:37': ['Экстренное извещение об инфекционном заболевании, пищевом, остром профессиональном отравлении, необычной реакции на прививку'],
  'federal:agreement:38': ['Выписка из протокола решения врачебной комиссии','Протокол консилиума врачей'],
  'federal:agreement:39': ['Льготный рецепт на лекарственный препарат, изделие медицинского назначения и специализированный продукт лечебного питания','Рецепт на лекарственный препарат'],
  'federal:collegium:1.15': ['Сведения о результатах диспансеризации или профилактического медицинского осмотра','Результаты профилактического медицинского осмотра / диспансеризации'],
  'federal:collegium:1.16': ['Первичный осмотр врачом приемного отделения (дежурным врачом или лечащим врачом)'],
  'federal:collegium:1.18': ['Выписной эпикриз из родильного дома'],
  'federal:collegium:1.18.1': ['Выписной эпикриз из родильного дома','Медицинское свидетельство о рождении','Медицинское свидетельство о перинатальной смерти','Документ, содержащий сведения медицинского свидетельства о перинатальной смерти в бумажной форме'],
  'federal:collegium:1.21': ['Протокол цитологического исследования'],
  'federal:collegium:1.22': ['Протокол прижизненного патолого-анатомического исследования биопсийного (операционного) материала']
};
const fmt = n => new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(n);
export function createSemdLinkedFacts(report, frloz, test, frllo, contract, control) {
  const count = name => {
    const matches = report.items.filter(x => x.name === name);
    return matches.length === 1 && Number.isSafeInteger(matches[0].count) && matches[0].count >= 0 ? matches[0].count : null;
  };
  const lookup = (name, oid = null, sourceName = name) => ({name, oid, count:count(sourceName)});
  const linked = {...names};
  for (const x of contract.items) linked['federal:agreement:'+x.agreementId] = [x.semdName];
  linked['federal:agreement:39.1'] = [names['federal:agreement:39'][0]];
  linked['federal:agreement:39.2'] = [names['federal:agreement:39'][1]];
  for (const source of ['agreement','collegium']) for (const row of control[source]) {
    if (row.regionalId && linked[row.regionalId]) linked['federal:'+source+':'+row.id] = linked[row.regionalId];
  }
  const references = Object.fromEntries(Object.entries(linked).map(([key,list])=>[key,list.map(name=>lookup(name))]));
  const frlozSnapshot=report.frlozSnapshot;
  const frlozRows=frloz.types.map(x=>({
    ...lookup(x.name,x.oid,x.sourceName??x.name),
    ...(frlozSnapshot ? {count:Number.isSafeInteger(frlozSnapshot.counts?.[x.oid]) && frlozSnapshot.counts[x.oid]>=0 ? frlozSnapshot.counts[x.oid] : null} : {})
  }));
  const frlozRegistered=frlozRows.filter(x=>x.count!==null&&x.count>0).length;
  const frlozMissing=frlozRows.filter(x=>x.count===null).length;
  const sixRows=test.types.map(x=>lookup(x.name,x.oid));
  references['federal:agreement:6']=frlozRows;
  references['federal:agreement:7']=sixRows;
  const period=report.period;
  const note='Сводная промышленная выгрузка РЭМД за '+period+'; сформирована '+report.formed+'. Сопоставление по точному названию, без OID и детализации по датам/МО. Количество регистраций не подтверждает выполнение дополнительных условий.';
  const referencePatch=(id, text, reason) => ({regionalFact:text,regionalPeriod:period,regionalManualStatus:'reference',status:'Справочно',sourceNote:note+' '+reason,semdEvidence:contract.items.find(x=>x.agreementId===id)});
  const patches={};
  if(frlozRows.length===35&&new Set(frlozRows.map(x=>x.oid)).size===35) patches['6']=referencePatch('6',frlozRegistered+' из 35 · '+fmt(frlozRegistered/35*100)+'%'+(frlozMissing?' (неполный срез)':' (предварительно)'), 'Проверить OID 76/118 и 77/332 как единые виды и автоматизированное формирование; неизвестных видов: '+frlozMissing+'.');
  if(patches['6'] && frlozSnapshot) {
    patches['6'].regionalPeriod=frlozSnapshot.period;
    patches['6'].sourceNote=frlozSnapshot.source+'; период '+frlozSnapshot.period+', сформирован '+frlozSnapshot.formed+'. CDA и PDF/A-1 учтены по одному разу. Регистрация не подтверждает автоматизированное формирование.';
  }
  // Preserve the approved regional decision for the matching snapshot only.
  const approvedFrloz=control.agreement.find(x=>x.id==='6' && /ФРЛОЗ/iu.test(x.name));
  const normalizePeriod=p=>(p??'').replace(/^(\d{2}\.\d{2})\.\d{4}([–-])/u,'$1$2');
  if(patches['6'] && approvedFrloz?.regionalManualStatus==='achieved' &&
     normalizePeriod(approvedFrloz.regionalPeriod)===normalizePeriod(patches['6'].regionalPeriod) &&
     frlozRegistered===35 && frlozMissing===0){
    patches['6']={...patches['6'],regionalFact:approvedFrloz.regionalFact,
      regionalManualStatus:'achieved',status:'Достигнут',sourceNote:approvedFrloz.sourceNote};
  }
  // Regional BIRT working criterion; the historical federal assessment is retained separately.
  if(sixRows.length===6 && new Set(sixRows.map(x=>x.oid)).size===6 && ['324','330','331','332','333','334'].every(oid=>sixRows.some(x=>x.oid===oid))){
    const ready=sixRows.filter(x=>x.count!==null&&x.count>=100).length;
    const missing=sixRows.filter(x=>x.count===null).length;
    const failed=6-ready-missing;
    const manual=ready===6?'achieved':failed>0?'notAchieved':'reference';
    patches['7']={name:'Доля видов СЭМД для ВМП, специализированной помощи и СКЛ, зарегистрированных в промышленном РЭМД',regionalFact:fmt(ready/6*100)+'%'+(missing?' подтверждено':'')+' · '+ready+' из 6'+(missing?' · без данных: '+missing:''),regionalPeriod:period,regionalManualStatus:manual,status:manual==='achieved'?'Достигнут':manual==='notAchieved'?'Отклонение':'Нет расчёта',sourceNote:'BI ЕГИСЗ, РЭМД, '+period+'; сформирован '+report.formed+'. Рабочий расчёт BIRT по точному названию вида (выгрузка без OID). Федеральная оценка сохранена отдельно.'};
  }
  if(frllo.target===5&&frllo.types.length===5&&new Set(frllo.types.map(x=>x.id)).size===5&&frllo.types.every(x=>x.registered===0||x.registered===1)){
    const completed=frllo.types.reduce((n,x)=>n+x.registered,0);
    patches['8']={regionalFact:completed+' из 5 · '+fmt(completed/5*100)+'%',regionalPeriod:frllo.period,regionalManualStatus:undefined,status:completed===5?'Достигнут':'Отклонение',sourceNote:'Отдельный федеральный срез: '+frllo.source+'. Не рассчитывается по сводке СЭМД.'};
  }
  for(const id of ['11','12','13','14','15','37','38','39','39.1','39.2']){
    const rows=references['federal:agreement:'+id]??[];
    const fact=rows.length&&rows[0].count!==null?fmt(rows[0].count)+' СЭМД':'Нет данных';
    const reason=id==='15'?'Критерий: ≥1 заключения водителя именно в тестовом РЭМД за II полугодие. Для оперативной оценки РТ регистрация в промышленном РЭМД принимается как подтверждение внедрения; федеральный зачёт отдельно.':id==='38'?'Критерий: ≥1 СЭМД OID 307/312/334 с целью назначения незарегистрированного в РФ ЛП за II полугодие. Общий объём выписок не подтверждает цель; нужны целевая выборка и отчёт о внедрении.':id==='39'?'Критерий: одновременно ≥1 льготного и ≥1 обычного рецепта в промышленном РЭМД за II полугодие; отдельно нужен отчёт о внедрении.':id==='37'?'Критерий: ≥1 СЭМД в промышленном РЭМД за II полугодие; отдельно нужен отчёт о внедрении.':['11','12','13','14'].includes(id)?'Критерий: ≥1 СЭМД указанного вида в промышленном РЭМД; итог года — IV квартал, отдельно нужен отчёт о внедрении.':'Компонент показателя 39, годовой итог за II полугодие.';
    const text=id==='39'?rows.map(x=>x.count===null?'Нет данных':fmt(x.count)).join(' / ')+' СЭМД':fact;
    patches[id]=referencePatch(id,text,reason);
    // BIRT operational policy: positive registration evidence is sufficient for the
    // working status, not for the official federal result or implementation report.
    // 15 accepts production registration for regional operational assessment; 38 requires a specific clinical purpose.
    // Preserve the explicitly approved regional decision for agreement 38.
    // The federal assessment and the clinical-purpose evidence remain separate.
    const approved38=control.agreement.find(x=>x.id===id);
    const approvedEnd=approved38?.regionalPeriod?.match(/\d{2}\.\d{2}\.\d{4}$/)?.[0];
    if(id==='38' && approved38?.regionalManualStatus==='achieved' && approvedEnd && period.endsWith(approvedEnd)){
      patches[id]={...patches[id],regionalManualStatus:'achieved',regionalRegistrationOperational:true,status:'Достигнут',sourceNote:patches[id].sourceNote+' Статус РТ «Достигнут» установлен по управленческому решению. Целевое назначение и федеральный зачёт требуют отдельного подтверждения.'};
    }
    const simpleProduction=['11','12','13','14','15','37'].includes(id);
    const bothPrescriptions=id==='39';
    const required=bothPrescriptions?2:1;
    if((simpleProduction||bothPrescriptions)&&rows.length===required){
      if(rows.every(x=>x.count!==null&&x.count>=1)){
        const start=['11','12','13','14'].includes(id)?'01.09.2026':'01.07.2026';
        patches[id]={...patches[id],regionalManualStatus:'achieved',regionalRegistrationOperational:true,status:'Достигнут',sourceNote:patches[id].sourceNote+' Оперативный критерий BIRT: регистрация подтверждена; это не федеральный зачёт. Накопительный срез не позволяет подтвердить дату каждой регистрации относительно '+start+' и итогового периода. Отчёт о внедрении проверяется отдельно.'};
      }else if(rows.some(x=>x.count===0)&&/^01\.01\.2026/.test(period)){
        patches[id]={...patches[id],regionalManualStatus:'notAchieved',status:'Отклонение',sourceNote:patches[id].sourceNote+' В накопительном срезе отсутствует хотя бы один обязательный вид; критерий регистрации на дату среза не выполнен.'};
      }
    }
  }
  return {references,frlozRows,frlozRegistered,frlozMissing,sixRows,patches,period,formed:report.formed,source:report.source};
}
