#!/usr/bin/env python3
from __future__ import annotations
import hashlib,json,shutil,tempfile
from datetime import date
from pathlib import Path
import openpyxl
from openpyxl import Workbook

ROOT=Path(__file__).resolve().parents[2]
import sys
sys.path.insert(0,str(ROOT/'scripts/pipeline'))
from adapters import (parse_certificates,adapt_egpu,adapt_hospital,adapt_ambulatory_cases,adapt_certificates,adapt_max,adapt_errors,adapt_physicians,adapt_preventive,adapt_waybill,
 adapt_tvsp_subunits,adapt_tvsp_buildings,adapt_presence,adapt_short_input,adapt_fap,adapt_asu_smp)
from transactional_stage import invoke
from staging_runner import stage

def sha_tree(p):
 return {x.relative_to(p).as_posix():hashlib.sha256(x.read_bytes()).hexdigest() for x in p.rglob('*') if x.is_file()}

def wb_save(path,sheets):
 wb=Workbook(); wb.remove(wb.active)
 for name,writer in sheets:
  ws=wb.create_sheet(name); writer(ws)
 wb.save(path)

def oid_name():
 reg=json.loads((ROOT/'app/mo-registry.json').read_text(encoding='utf-8'))['organizations'][0]
 return reg['oid'],reg['name']

def build_sources(d:Path):
 oid,name=oid_name(); end='30.09.2026'
 p=d/f'ПР_2_{end}.xlsx'
 def eg(ws): ws.cell(4,3,name);ws.cell(4,4,oid);ws.cell(4,5,100);ws.cell(4,6,98);ws.cell(4,7,90)
 wb_save(p,[('Отчет',eg)])
 h=d/f'Отчет_по_госпитализациям_{end}.xlsx'
 def hosp(ws):ws.cell(6,2,name);ws.cell(6,3,oid);ws.cell(6,4,100);ws.cell(6,5,40);ws.cell(6,6,35)
 wb_save(h,[('Лист3',hosp)])
 a=d/f'Отчет_по_законченному_случаю_амбулаторный_{end}.xlsx'
 def amb(ws):ws.cell(5,1,name);ws.cell(5,2,oid);ws.cell(5,3,100);ws.cell(5,4,88)
 wb_save(a,[('1',amb)])
 b=d/f'Свидетельства_о_рождении_01.01-30.09.2026.xlsx'
 def cert(ws):
  ws.append(['Учреждение','Номер свидетельства','Дата события','Статус'])
  ws.cell(3,1,name);ws.cell(3,2,'B1');ws.cell(3,3,date(2026,9,30));ws.cell(3,4,'Зарегистрирован')
  ws.cell(4,1,name);ws.cell(4,2,'B2');ws.cell(4,3,'29.09.2026');ws.cell(4,4,'Создан')
  ws.cell(5,1,name);ws.cell(5,2,'B3');ws.cell(5,3,date(2026,10,1));ws.cell(5,4,'Зарегистрирован')
 wb_save(b,[('Лист1',cert)])
 de=d/f'I_Свид-ва о смерти_01.01-30.09.2026.xlsx';wb_save(de,[('Лист1',cert)])
 mx=d/f'ТМК_МАХ_{end}.xlsx'
 def maxw(ws):
  ws.append(['Наименование МО','Создано слотов на ТМК','Занято','Количество проведенных ТМК','Количество закрытых ЭЛН (по МАХ)'])
  ws.cell(3,1,name);ws.cell(3,4,12);ws.cell(3,5,7)
 wb_save(mx,[('Лист1',maxw)])
 er=d/f'Отчёт - Отказы_{end}.xlsx'
 def erw(ws):
  ws.cell(7,2,oid);ws.cell(7,3,name);ws.cell(7,9,'Ошибка тест');ws.cell(7,10,15)
  ws.cell(8,9,'Ошибка без МО');ws.cell(8,10,5)
 wb_save(er,[('Лист1',erw)])
 rem=d/f'1.Отчет СЭМД_РЭМД_{end}.xlsx'
 def remw(ws):ws.cell(8,2,name);ws.cell(8,3,oid);ws.cell(8,81,80);ws.cell(8,108,75)
 wb_save(rem,[('Отчет РЭМД по МО',remw)])
 fo=d/f'Количество_СЭМД_Результаты_{end}.xlsx'
 def fow(ws):ws.cell(5,2,name);ws.cell(5,3,oid);ws.cell(5,4,100)
 wb_save(fo,[('Лист1',fow)])
 comb=d/f'Закрытые_случаи_ДОГВН_ПМО_{end}.xlsx'
 def combw(ws):ws.cell(5,2,name);ws.cell(5,3,oid);ws.cell(5,10,80);ws.cell(5,14,75)
 wb_save(comb,[('1',combw)])
 ph=d/f'Отчёт_по_врачам_{end}.xlsx'
 specs=['Акушер-гинеколог','Врач общей практики','Кардиолог','Онколог','Офтальмолог','Педиатр','Стоматолог','Терапевт','Хирург']
 def allw(ws):ws.cell(9,1,'Республика Татарстан');ws.cell(9,2,oid);ws.cell(9,3,name);ws.cell(9,4,'III уровень');ws.cell(9,5,10);ws.cell(9,7,8)
 def spw(ws):
  for i,sp in enumerate(specs,9):
   ws.cell(i,1,'Республика Татарстан');ws.cell(i,2,oid);ws.cell(i,3,name);ws.cell(i,5,sp);ws.cell(i,6,10);ws.cell(i,7,9);ws.cell(i,8,2);ws.cell(i,9,1);ws.cell(i,10,6);ws.cell(i,14,60)
 def subj(ws):
  for i,sp in enumerate(specs,10):ws.cell(i,1,'Республика Татарстан');ws.cell(i,2,sp);ws.cell(i,3,10);ws.cell(i,7,6)
 wb_save(ph,[('Все врачи_Детализация по МО',allw),('Врачи по спец-тям_По МО',spw),('Врачи по спец-тям_По субъекту',subj)])
 way=d/f'Отчёт_по_использованию_системы_24.09.2026_30.09.2026.xlsx'
 def wayw(ws):ws['B2']='тест';vals=[1,name,10,4,6,8,5,1,1,12,5,7,4];
 def fillway(ws):
  ws['B2']='Отчет по использованию Системы "Электронный путевой лист"'; ws.cell(6,2,'Организации');ws.cell(6,3,1);ws.cell(7,2,'Транспортные средства');ws.cell(7,3,12);ws.cell(7,5,9);ws.cell(7,8,9)
  ws.cell(13,1,'№ п/п');ws.cell(13,2,'Наименование организации'); vals=[1,name,10,4,6,8,5,1,1,12,5,7,4]
  for j,v in enumerate(vals,1):ws.cell(14,j,v)
  child=[None,'Подразделение',2,0,2,1,1,0,0,1,0,1,1]
  total=[None,'Итого',12,4,8,9,6,1,1,13,5,8,5]
  for j,v in enumerate(child,1):ws.cell(15,j,v)
  for j,v in enumerate(total,1):ws.cell(16,j,v)
 wb_save(way,[('Лист1',fillway)])
 def spfile(filename):
  path=d/filename
  def summary(ws): ws.cell(7,3,1);ws.cell(7,4,1)
  def detail(ws): ws.cell(7,1,'Республика Татарстан');ws.cell(7,2,name);ws.cell(7,3,oid);ws.cell(7,4,'23575');ws.cell(7,5,oid+'.0.1');ws.cell(7,6,oid+'.0.1')
  wb_save(path,[('Сводный',summary),('Детализация по СП',detail)]);return path
 tvspa=spfile(f'Отчет_Доля_ТВСП_СЭМД_Эпикриз по законченному_{end}.xlsx')
 tvsps=spfile(f'Отчет_Доля_ТВСП_СЭМД_Эпикриз_в_стационаре_{end}.xlsx')
 tvspl=spfile(f'Отчет_Доля_ТВСП_СЭМД_Протокол лабораторного_{end}.xlsx')
 def building(filename,rownum):
  path=d/filename
  def wr(ws):ws.cell(rownum,2,'Республика Татарстан');ws.cell(rownum,3,name);ws.cell(rownum,4,oid);ws.cell(rownum,5,'23575');ws.cell(rownum,6,'Тестовый объект');ws.cell(rownum,7,'Да')
  wb_save(path,[('Факт передачи',wr)]);return path
 diag=building(f'Доля_ТВСП_диагностических_{end}.xlsx',8); smpt=building(f'Отчет_СМП_ТВСП_{end}.xlsx',7)
 tmk=d/f'Отчет_ТМК_РЭМД_{end}.xlsx'
 def tmkw(ws):
  planned=json.loads((ROOT/'app/organization-status.json').read_text(encoding='utf-8'))['tmkRemd']['rows']
  for i,row in enumerate(planned,7):
   ws.cell(i,2,'Республика Татарстан');ws.cell(i,3,row['name']);ws.cell(i,4,row['oid']);ws.cell(i,5,5 if row['oid']==oid else 0)
 wb_save(tmk,[('Детализированный отчет',tmkw)])
 elmk=d/f'Медкнижки_{end}.xlsx'
 def elmkw(ws):
  planned=json.loads((ROOT/'app/organization-status.json').read_text(encoding='utf-8'))['elmk']['rows']
  for i,row in enumerate(planned,8):
   ws.cell(i,2,row['name']);ws.cell(i,3,row['oid']);ws.cell(i,10,35 if row['oid']==oid else 0);ws.cell(i,11,40 if row['oid']==oid else 0);ws.cell(i,126,9 if row['oid']==oid else 0)
 wb_save(elmk,[('Отчет РЭМД по МО',elmkw)])
 short=d/f'Случаи краткого ввода_{end}.xlsx'
 def shortw(ws):ws.cell(7,1,name);ws.cell(7,2,oid);ws.cell(7,4,2);ws.cell(7,5,1);ws.cell(7,6,1);ws.cell(7,7,3)
 wb_save(short,[('Краткий ввод',shortw)])
 fap=d/f'Отчет_по_ФАП_и_ФП_{end}.xlsx'
 def fapw(ws):
  ws.cell(5,1,name);ws.cell(5,4,12)
  ws.cell(6,1,name);ws.cell(6,2,'Тестовый ФАП');ws.cell(6,3,oid+'.0.12345');ws.cell(6,4,0)
  ws.cell(7,1,name);ws.cell(7,2,'Нет результата');ws.cell(7,3,oid+'.0.12346')
 wb_save(fap,[('Лист1',fapw)])
 asu=d/f'АСУ_ССМП_{end}.xlsx'
 wb=Workbook();ws=wb.active;ws.cell(5,1,"Станция СМП");ws.cell(5,2,"Количество карт")
 for col,value in {1:"Всего",2:120,3:0,4:5,5:1,6:1,7:2,8:1,9:0,10:1,11:111,12:0}.items():ws.cell(7,col,value)
 for row,label,cards,completion,signature,sent,rejected,registered in [(8,name,20,1,1,0,0,18),(9,name+" 2",100,4,1,1,1,93)]:
  ws.cell(row,1,label);ws.cell(row,1).font=openpyxl.styles.Font(bold=True);ws.cell(row,2,cards)
  for col,value in {3:0,4:completion,5:0,6:0,7:signature,8:sent,9:0,10:rejected,11:registered,12:0}.items():ws.cell(row,col,value)
 wb.save(asu)
 return {'egpu':p,'hospital':h,'ambulatory':a,'birth':b,'death':de,'max':mx,'errors':er,'remd':rem,'foms':fo,'combined':comb,'physicians':ph,'waybill':way,
 'tvspa':tvspa,'tvsps':tvsps,'tvspl':tvspl,'diag':diag,'smpt':smpt,'tmk':tmk,'elmk':elmk,'short':short,'fap':fap,'asu':asu}

def fresh(base:Path,label):
 p=base/label;shutil.copytree(ROOT/'app',p);return p

def main():
 canonical=sha_tree(ROOT/'app'); results=[]
 with tempfile.TemporaryDirectory() as td:
  d=Path(td);src=build_sources(d);end=date(2026,9,30);test_oid,_=oid_name()
  cases=[
   ('egpu',lambda a:adapt_egpu(a,src['egpu'],end)),('hospital',lambda a:adapt_hospital(a,src['hospital'],end)),('ambulatory',lambda a:adapt_ambulatory_cases(a,src['ambulatory'],end)),
   ('birth',lambda a:adapt_certificates(a,src['birth'],end,'birth','birth_certificates')),('death',lambda a:adapt_certificates(a,src['death'],end,'death','death_certificates')),
   ('max',lambda a:adapt_max(a,src['max'],end)),('errors',lambda a:adapt_errors(a,src['errors'],end)),
   ('physicians',lambda a:adapt_physicians(a,src['physicians'],end,ROOT/'app/mo-registry.json')),
   ('preventive',lambda a:adapt_preventive(a,src['remd'],src['foms'],end,ROOT/'app/mo-registry.json')),
   ('preventive-combined',lambda a:adapt_preventive(a,src['combined'],src['foms'],end,ROOT/'app/mo-registry.json')),
   ('waybill',lambda a:adapt_waybill(a,src['waybill'],end)),
   ('tvsp-ambulatory',lambda a:adapt_tvsp_subunits(a,src['tvspa'],end,'tvspAmbulatory','tvsp_ambulatory','Амбулаторные ТВСП, передающие эпикриз/талон и/или протокол консультации','объект контроля с ТВСП')),
   ('tvsp-stationary',lambda a:adapt_tvsp_subunits(a,src['tvsps'],end,'tvspStationary','tvsp_stationary','ТВСП, передающие выписные эпикризы','объект контроля с ТВСП')),
   ('tvsp-laboratory',lambda a:adapt_tvsp_subunits(a,src['tvspl'],end,'tvspLaboratory','tvsp_laboratory','КДЛ, передающие протокол лабораторного исследования','КДЛ / лаборатория')),
   ('tvsp-diagnostic',lambda a:adapt_tvsp_buildings(a,src['diag'],end,'tvspDiagnostic','tvsp_diagnostic','ТВСП, передающие протоколы диагностических исследований','объект контроля',8)),
   ('smp-tvsp',lambda a:adapt_tvsp_buildings(a,src['smpt'],end,'smpFederal','smp_tvsp','Станции и подстанции СМП, передающие карты вызова','станция / подстанция СМП',7)),
   ('tmk-remd',lambda a:adapt_presence(a,src['tmk'],end,'tmk_remd')),
   ('elmk',lambda a:adapt_presence(a,src['elmk'],end,'elmk')),
   ('short-input',lambda a:adapt_short_input(a,src['short'],end)),
   ('fap',lambda a:adapt_fap(a,src['fap'],end)),
   ('asu-smp',lambda a:adapt_asu_smp(a,src['asu'],end)),
  ]
  for label,fn in cases:
   a=fresh(d,'app-'+label);r=fn(a);assert r.status=='PASS',(label,r);assert r.changedFiles
   if label=='errors':
    payload=json.loads((a/'error-categories.json').read_text(encoding='utf-8')); bd=payload['organizationBreakdown']
    assert payload['total']==20,payload['total'];assert bd['attributedErrors']==15,bd;assert bd['unassignedErrors']==5,bd;assert bd['coveragePercent']==75.0,bd
    assert bd['organizations'][0]['oid']==test_oid,bd['organizations'][0];assert bd['organizations'][0]['topCategories'][0]['name']=='Ошибка тест'
   if label=='fap':
    row=json.loads((a/'operational-mo.json').read_text(encoding='utf-8'))['fapSemdCount']['rows'][0]
    assert row['zeroUnitDetails']==[{'name':'Тестовый ФАП','oid':test_oid+'.0.12345'}],row
    assert row['zeroUnits']==2 and row['fact']==12,row
   if label=='waybill':
    payload=json.loads((a/'electronic-waybill-weekly.json').read_text(encoding='utf-8'))['current']
    assert payload['detail']['vehicles']==12 and payload['detail']['vehiclesWithMovement']==9
    assert len(payload['rows'])==1 and len(payload['rows'][0]['components'])==2
   results.append({'adapter':label,'changed':r.changedFiles,'facts':r.facts})
  # A structurally valid but empty physician export (all regional totals are
  # zero and no MO/specialty rows exist) must not erase the last good weekly
  # snapshot. Missing data are not an observed zero.
  empty_physicians=d/'physicians-empty.xlsx'
  wb_save(empty_physicians,[
   ('Все врачи_Детализация по МО',lambda ws:None),
   ('Врачи по спец-тям_По МО',lambda ws:None),
   ('Врачи по спец-тям_По субъекту',lambda ws:None),
   ('Все врачи_Детализация по врачам',lambda ws:None),
  ])
  app=fresh(d,'app-physicians-empty');before=sha_tree(app)
  try:adapt_physicians(app,empty_physicians,date(2026,12,9),ROOT/'app/mo-registry.json')
  except ValueError as error:assert 'прежний оперативный срез сохранён' in str(error),str(error)
  else:raise AssertionError('Empty physician export must be rejected')
  assert sha_tree(app)==before,'Rejected empty physician export changed the candidate'
  # RMIAC report period is source-level metadata. "Дата выдачи" is the date
  # for each certificate and must not be required to match an event-date field.
  report_cert=d/'Свидетельства_о_рождении_01.01-09.12.2026.xlsx'
  def report_cert_rows(ws):
   ws.append(['Выданные медицинские свидетельства о рождении РТ'])
   ws.append(['Учреждение выдавшее МСР','Номер свид','Дата выдачи','СЭМД'])
   ws.append(['Тестовая МО','B2026-1',date(2026,1,5),'Зарегистрирован'])
   ws.append(['Тестовая МО','B2026-2',date(2026,12,8),'Создан'])
  wb_save(report_cert,[('Лист1',report_cert_rows)])
  app=fresh(d,'app-report-period-certificates')
  mo_path=app/'mo-data.json';mo_data=json.loads(mo_path.read_text(encoding='utf-8'));mo_data['birth']={};mo_path.write_text(json.dumps(mo_data,ensure_ascii=False),encoding='utf-8')
  history_path=app/'operational-history.json';history=json.loads(history_path.read_text(encoding='utf-8'));history['birth']=[];history_path.write_text(json.dumps(history,ensure_ascii=False),encoding='utf-8')
  cert_result=invoke(app,'birth_certificates','birth',{'path':str(report_cert),'name':report_cert.name,
   'startDate':'2026-01-01','endDate':'2026-12-09'},None)
  assert cert_result.status=='PASS',cert_result
  accepted_birth=json.loads((app/'mo-data.json').read_text(encoding='utf-8'))['birth']
  assert accepted_birth['date']=='09.12.2026' and accepted_birth['numerator']==1 and accepted_birth['denominator']==2,accepted_birth
  assert 'весь согласованный отчёт' in accepted_birth['note'],accepted_birth['note']
  # Missing numerator is unknown, even for an external provider. An explicit
  # numeric zero remains a valid observation in the same source perimeter.
  external_oid='1.2.643.5.1.13.13.12.2.99.9001'
  for value in (None,0):
   source=d/('ambulatory-external-' + str(value) + '.xlsx')
   book=openpyxl.load_workbook(src['ambulatory']);sheet=book.active
   sheet.cell(6,1,'Частная медицинская организация');sheet.cell(6,2,external_oid)
   sheet.cell(6,3,12);sheet.cell(6,4,value);book.save(source);book.close()
   app=fresh(d,'app-ambulatory-external-' + str(value))
   if value is None:
    before=sha_tree(app)
    try:adapt_ambulatory_cases(app,source,end)
    except ValueError as error:
     assert external_oid in str(error) and 'пустой числитель' in str(error),str(error)
    else:raise AssertionError('Missing external numerator must fail')
    assert sha_tree(app)==before,'Failed ambulatory import changed candidate'
   else:
    adapted=adapt_ambulatory_cases(app,source,end)
    assert adapted.status=='PASS',adapted
  # An out-of-region FOMS row must be audited but never included in either
  # side of the regional fraction, even if both source reports contain it.
  izhevsk_oid='1.2.643.5.1.13.13.12.2.18.1384'
  remd_izhevsk=d/'preventive-izhevsk-remd.xlsx'
  book=openpyxl.load_workbook(src['combined']);sheet=book.active
  sheet.cell(6,2,'Тестовая МО Ижевска');sheet.cell(6,3,izhevsk_oid)
  sheet.cell(6,10,7);sheet.cell(6,14,9);book.save(remd_izhevsk);book.close()
  foms_izhevsk=d/'preventive-izhevsk-foms.xlsx'
  book=openpyxl.load_workbook(src['foms']);sheet=book.active
  sheet.cell(6,2,'Тестовая МО Ижевска');sheet.cell(6,3,izhevsk_oid)
  sheet.cell(6,4,13);book.save(foms_izhevsk);book.close()
  app=fresh(d,'app-preventive-izhevsk')
  adapted=adapt_preventive(app,remd_izhevsk,foms_izhevsk,end,ROOT/'app/mo-registry.json')
  assert adapted.status=='PASS' and adapted.facts['numerator']==80 and adapted.facts['denominator']==100,adapted
  audit=json.loads((app/'preventive-semd-audit.json').read_text(encoding='utf-8'))
  assert audit['excluded']==[{'oid':izhevsk_oid,'name':'Тестовая МО Ижевска','denominator':13,'reason':'out_of_region_organization'}],audit['excluded']
  assert all(row['oid']!=izhevsk_oid for row in audit['rows']),audit['rows']
  assert izhevsk_oid not in json.loads((app/'mo-detail-oids.json').read_text(encoding='utf-8'))['semd228']
  # A missing child value or a broken grand total must not become a healthy zero.
  for label in ['blank-child','bad-total']:
   bad=d/(label+'.xlsx');book=openpyxl.load_workbook(src['waybill'])
   if label=='blank-child':book.active.cell(15,6).value=None
   else:book.active.cell(16,3).value=999
   book.save(bad);book.close()
   try:adapt_waybill(fresh(d,'app-'+label),bad,end)
   except ValueError:pass
   else:raise AssertionError('Invalid waybill input must fail: '+label)
  # The valid presence fixture covers every planned OID. An absent row must
  # still fail: fixing the fixture must never turn absence into an implicit zero.
  missing_oid_source=d/'tmk-missing-oid.xlsx'
  book=openpyxl.load_workbook(src['tmk']);book.active.delete_rows(7);book.save(missing_oid_source);book.close()
  try:
   adapt_presence(fresh(d,'app-missing-oid'),missing_oid_source,end,'tmk_remd')
  except ValueError as error:
   assert 'отсутствует строка плановой МО' in str(error),str(error)
  else:
   raise AssertionError('Missing planned OID must fail')
  # Certificate reports may contain records after the stated filename cutoff.
  cert_cutoff=d/'certificate-period-test.xlsx'
  def cert_dates(ws):
   ws.append(['Учреждение','Номер свидетельства','Дата события','Статус'])
   ws.append(['Тестовая МО','A1',date(2026,11,30),'Зарегистрирован'])
   ws.append(['Тестовая МО','A2','30.11.2026','Создан'])
   ws.append(['Тестовая МО','A3',date(2026,12,1),'Зарегистрирован'])
   ws.append(['Тестовая МО','A4','02.12.2026','Создан'])
  wb_save(cert_cutoff,[('Лист1',cert_dates)])
  for metric in ('birth','death'):
   filtered=parse_certificates(cert_cutoff,date(2026,11,30),metric)
   assert filtered==[{'name':'Тестовая МО','fact':50.0,'count':1,'volume':2}],filtered
  missing_event=d/'certificate-no-event-date.xlsx'
  def missing_date(ws):
   ws.append(['Учреждение','Номер свидетельства','Дата выдачи','Статус'])
   ws.append(['Тестовая МО','A1',date(2026,11,30),'Зарегистрирован'])
  wb_save(missing_event,[('Лист1',missing_date)])
  try:parse_certificates(missing_event,date(2026,11,30),'death')
  except ValueError as error:assert 'колонка даты события' in str(error),str(error)
  else:raise AssertionError('An issue date cannot silently substitute for event date')
  # End-to-end staging can be formally PASS on a non-rating operational source.
  # When the current production already contains the fixture values, staging is
  # intentionally idempotent and therefore has no changed files.
  inp=d/'only-errors';inp.mkdir();shutil.copy2(src['errors'],inp/src['errors'].name);out=d/'candidate';m=stage(inp,out);assert m['status']!='FAIL',m;assert m['formalValidation']['status']!='FAIL',m['formalValidation'];assert not m['formalValidation']['summary']['blocking'],m['formalValidation'];assert m['changedFiles'] in ([],['error-categories.json','error-organizations.json']),m['changedFiles']
 assert sha_tree(ROOT/'app')==canonical,'canonical app changed'
 print(json.dumps({'status':'PASS','adapters':len(results),'adapterResults':results,'canonicalUnchanged':True,'missingOidRejected':True,'endToEndStaging':'PASS'},ensure_ascii=False,indent=2))
if __name__=='__main__':main()
