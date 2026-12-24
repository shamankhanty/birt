"""Import dated control summaries and FRMO links without personal data."""
import json, hashlib, datetime, glob, pathlib, sys
import openpyxl
root=pathlib.Path(__file__).resolve().parents[1]
src=pathlib.Path(sys.argv[1])
def write(name,obj):
 (root/'app'/name).write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n')
def provenance(p):
 return {'name':p.name,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
def clean(v):
 return '' if v is None else str(v).strip()
def numeric(v):
 return v if isinstance(v,(int,float)) and not isinstance(v,bool) else None
p=next(src.glob('И_38.13*.xlsx'))
w=openpyxl.load_workbook(p,read_only=True,data_only=True)
rows=list(w['Итоги'].values)
orgs=[]
for r in rows[6:]:
 if not clean(r[0]).isdigit(): continue
 vals=[numeric(r[i]) for i in [2,3,6,9,10,11]]
 assert all(v is not None for v in vals),r[:2]
 a,b,target,done,left,rate=vals
 assert abs(target-done-left)<.001 and (not target or abs(left/target*100-rate)<.01),r[:2]
 orgs.append(dict(code=clean(r[0]),name=clean(r[1]),government=bool(r[4]),incident=bool(r[5]),recommendYes=a,recommendNo=b,target=target,done=done,left=left,remainingPercent=rate))
assert len(orgs)==105 and len({o['code'] for o in orgs})==105
totals={k:sum(o[k] for o in orgs) for k in ['recommendYes','recommendNo','target','done','left']}
assert [totals[k] for k in ['target','done','left']]==[5330,2801,2529],totals
write('vitrina-control-summary-20261221.json',{'date':'21.12.2026','source':provenance(p),'totals':totals,'organizations':orgs})
p=next(src.glob('Привязка*.xlsx'))
w=openpyxl.load_workbook(p,read_only=True,data_only=True)
s=list(w['СВОД на актуальную дату'].values)
summary={}
for r in s[3:]:
 if not clean(r[0]).isdigit():continue
 summary[clean(r[0])]={'id':clean(r[0]),'name':clean(r[1]),'current':numeric(r[2]),'previous':numeric(r[3]),'old':numeric(r[6]),'hasDetail':False}
records=[]; codes=set()
for r in w['Отделения и СП (филиалы)'].iter_rows(min_row=4,values_only=True):
 if not r[0] or not r[1] or not r[6]:continue
 code=clean(r[0]);codes.add(code)
 if code not in summary:summary[code]={'id':code,'name':clean(r[1]),'current':None,'previous':None,'old':None,'hasDetail':True}
 summary[code]['hasDetail']=True
 b,d=clean(r[4]),clean(r[8]); flags=[]
 if b and d and b!=d:flags.append('oid')
 if not b or not d:flags.append('missing')
 if clean(r[5])=='Нет' and clean(r[9])=='1':flags.append('inactive')
 date=r[10].date().isoformat() if isinstance(r[10],datetime.datetime) else clean(r[10]) or None
 if date:flags.append('excluded')
 if clean(r[3])!=clean(r[7]):flags.append('name')
 records.append(dict(mo=code,name=clean(r[1]),branchGis=clean(r[2]),branchFrmo=clean(r[3]),oidFrmo=b or None,branchActive=clean(r[5]),department=clean(r[6]),departmentBranch=clean(r[7]),departmentOid=d or None,departmentActive=clean(r[9]),excludedAt=date,flags=flags))
summaryCodes={c for c,v in summary.items() if v['current'] is not None}
assert sum(v['current'] or 0 for v in summary.values())==1919
assert sum(v['previous'] or 0 for v in summary.values())==1922
write('frmr-sp-audit-20261215.json',dict(sourceCut='15.12.2026',previousCut='07.12.2026',historicCut='19.10.2026',summary=list(summary.values()),records=records,summarySourceCount=len(summaryCodes),detailOrganizationCount=len(codes),summaryOnlyCount=len(summaryCodes-codes),detailOnlyCount=len(codes-summaryCodes),source=provenance(p)))
print('PASS',totals,'FRMO',len(records),len(summaryCodes),len(codes))
