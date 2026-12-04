/** I38.13 v5: Q=4, R=2, S=1, T=8, U=16. P is the exact Excel predicate, not a guessed status. */
export const VITRINA_FLAGS = [
 {key:"mode",bit:4,letter:"Q",label:"Установка для витрины",meaning:"Допустимый режим приёма для должности ФРМР",action:"Сверить должность ФРМР и режим приёма ресурса с таблицей допустимых сочетаний отчёта."},
 {key:"position",bit:2,letter:"R",label:"Расписание на должность",meaning:"Должность в перечне T=1 и заполнено поле H",action:"Проверить специальность по ФРМР и привязку должности к ресурсу; проверить расписание в МИС отдельно."},
 {key:"federal",bit:1,letter:"S",label:"Запись через федеральный сервис",meaning:"Наличие федерального разрешения должно соответствовать признаку T",action:"Сверить разрешение федеральной записи в МИС с перечнем должностей T. Для T=0 не включать запись автоматически."},
 {key:"specialty",bit:8,letter:"T",label:"14 специальностей",meaning:"Должность ФРМР найдена в перечне контролируемых должностей",action:"Сверить фактическую должность с ФРМР и перечнем; не менять должность ради показателя."},
 {key:"participation",bit:16,letter:"U",label:"Вид СП участвует в И38",meaning:"Вид СП по ФРМР входит в перечень участвующих СП",action:"Проверить вид СП по ФРМР и перечню отчёта; корректный неучаствующий СП не требует исправления."}
];
export const sourcePass = mask => !(mask&16) || (mask&7)===7;
export const resourceStatus = mask => !(mask&16) ? "outside" : (mask&7)===7 ? "pass" : "fail";
export const emptyVitrinaCounts = () => ({yes:0,no:0,controlledYes:0,controlled:0,outside:0,mode:0,position:0,federal:0,specialty:0,specialtyAll:0});
export function countVitrinaResources(rows){
 const c=emptyVitrinaCounts();
 for(const {mask} of rows){
  const u=Boolean(mask&16),p=sourcePass(mask);
  c.yes+=Number(p);c.no+=Number(!p);c.controlled+=Number(u);c.outside+=Number(!u);c.controlledYes+=Number(u&&p);
  for(const {key,bit} of VITRINA_FLAGS.slice(0,4))c[key]+=Number(u&&!(mask&bit));
  c.specialtyAll+=Number(!(mask&8));
 }
 return c;
}
export function sumVitrinaCounts(rows){
 const c=emptyVitrinaCounts();for(const r of rows)for(const k of Object.keys(c))c[k]+=r[k];return c;
}
export const vitrinaRate = (n,d) => d>0 ? n/d*100 : null;

/** Sort displayed values only. Missing numeric values are always last; counts outside the control scope are not errors. */
export function compareVitrinaOrganizations(a,b,key,direction){
 const value=o=>{
  const total=o.yes+o.no;
  if(key==="name")return o.name;
  if(!total)return null;
  if(key==="total")return total;
  if(key==="yes")return o.controlledYes;
  if(key==="rate")return vitrinaRate(o.controlledYes,o.controlled);
  if(key==="reportRate")return vitrinaRate(o.yes,total);
  if(["mode","position","federal","specialty"].includes(key)&&!o.controlled)return null;
  return o[key];
 };
 const av=value(a),bv=value(b);
 const tie=()=>b.no-a.no||a.name.localeCompare(b.name,"ru")||a.code.localeCompare(b.code,"ru");
 if(av==null||bv==null)return av!=null?-1:bv!=null?1:tie();
 const delta=typeof av==="string"?av.localeCompare(bv,"ru"):av-bv;
 return (direction==="desc"?-delta:delta)||tie();
}

/** Visual tones only: absence of a denominator is not zero performance. */
export function vitrinaCoverageTone(n,d){
 if(!(d>0))return "neutral";
 if(n===0)return "critical";
 if(n*2<d)return "low";
 if(n<d)return "partial";
 return "good";
}
export function vitrinaIssueTone(n,d){
 if(!(d>0))return "neutral";
 return n>0?"low":"good";
}
