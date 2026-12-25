"""Isolated per-indicator candidates. Failed transactions never reach the final tree."""
from __future__ import annotations
import copy
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import re

from adapters import (SPECIALTIES, adapt_egpu, adapt_max, adapt_short_input,
                      adapt_physicians, adapt_preventive, adapt_hospital, adapt_hospital_count, run_family, parse_iso)
from adapters import parse_max, source_rows
from source_catalog import scan
from replay_gate import run as compare_trees
from egpu_movement import refresh_attachment_volume_snapshots

ROOT = Path(__file__).resolve().parents[2]
METRICS = {
    'egpu_attachment': ['egpu', 'egpu2days'], 'hospital_cases': ['hospital', 'hospitalCount'],
    'ambulatory_cases': ['ambulatoryCase'], 'preventive_remd': ['semd228'],
    'birth_certificates': ['birth'], 'death_certificates': ['death'],
    'max_tmk_eln': ['tmkMaxCount', 'elnMaxCount'],
    'physicians': ['doctorsAll', 'doctorsLevel3', *SPECIALTIES.values()],
    'remd_errors': ['remdErrors', 'remdErrorsCumulative'], 'electronic_waybill': ['electronicWaybill'],
    'tvsp_ambulatory': ['tvspAmbulatory'], 'tvsp_stationary': ['tvspStationary'],
    'tvsp_laboratory': ['tvspLaboratory'], 'tvsp_diagnostic': ['tvspDiagnostic'],
    'smp_tvsp': ['smpFederal'], 'tmk_remd': ['tmkRemd'], 'elmk': ['elmk', 'semdSummary'],
    'short_input': ['shortInput', 'shortInputAmb', 'shortInputHosp'],
    'fap_fp': ['fapSemdCount'], 'asu_smp': ['smp'],
}
MAPS = ['mo-data.json', 'operational-mo.json', 'organization-status.json',
        'mo-details.json', 'mo-detail-oids.json', 'monthly-mo.json', 'unit-data.json',
        'unit-mo-snapshots.json']


class SystemicError(Exception):
    """The validation infrastructure cannot establish a safe candidate."""


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')


def freeze_rating_month(base: Path, generated: Path, rating_month: str | None):
    """Keep the accepted monthly rating snapshot independent of operational imports."""
    if rating_month is None:
        return
    if not re.fullmatch(r'20\d{2}-(0[1-9]|1[0-2])', rating_month):
        raise ValueError('Месяц рейтинга должен иметь формат YYYY-MM')
    source, target = base/'monthly-mo.json', generated/'monthly-mo.json'
    if not source.is_file() or not target.is_file():
        raise SystemicError('Невозможно сохранить месячный рейтинг: отсутствует monthly-mo.json')
    from source_catalog import month_hint
    year, month = map(int, rating_month.split('-'))
    monthly = read(source)
    confirmed = any(
        (parsed := month_hint(str(item.get('currentLabel') or item.get('period') or ''), year))
        and (parsed.year, parsed.month) == (year, month)
        for item in monthly.values() if isinstance(item, dict)
    )
    if not confirmed:
        raise SystemicError(f'В текущем monthly-mo.json нет подтверждённого среза {rating_month}')
    shutil.copy2(source, target)


def hashes(folder):
    return {p.relative_to(folder).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(folder.rglob('*')) if p.is_file()}


def validate(app, output):
    output.mkdir(parents=True, exist_ok=True)
    env = {**os.environ, 'DASHBOARD_APP_DIR': str(app), 'DASHBOARD_VALIDATION_DIR': str(output)}
    result = subprocess.run(['node', str(ROOT/'scripts/run-validation.mjs')], cwd=ROOT,
                            env=env, capture_output=True, text=True, encoding='utf-8')
    (output/'console.log').write_text(result.stdout+'\n'+result.stderr, encoding='utf-8')
    report_path = output/'validation-report.json'
    if not report_path.exists(): raise SystemicError('Валидатор не создал отчет: '+result.stderr[-500:])
    report = read(report_path)
    if result.returncode and report['overallStatus'] != 'FAIL': raise SystemicError('Аварийное завершение валидатора')
    return report


def gate_errors(report):
    return [f"{c['id']}: {i.get('organizationName', '')} {i.get('kind', '')}"
            for c in report['checks'] if c['status']=='FAIL' for i in c.get('issues', []) if i.get('status')=='FAIL']


def period_metadata(app, metric):
    if metric=='semdSummary':
        data=read(app/'semd-summary.json'); formed=data.get('formed') or ''; return {'date':formed[:10],'period':data.get('period')}
    if metric in ('remdErrors', 'remdErrorsCumulative'):
        data=read(app/('error-cumulative.json' if metric == 'remdErrorsCumulative' else 'error-categories.json')); return {'date':data.get('shareDate'),'period':data.get('period')}
    if metric=='electronicWaybill':
        data=read(app/'electronic-waybill-weekly.json'); return {'period':data.get('current',{}).get('period') or data.get('currentPeriod') or data.get('period')}
    for filename in MAPS[:3]:
        ds=read(app/filename).get(metric)
        if ds: return {k:ds.get(k) for k in ('date','period')}
    weekly=read(app/'physician-weekly-snapshot.json') if (app/'physician-weekly-snapshot.json').exists() else {}
    if metric in weekly.get('datasets',{}):
        return weekly.get('periods',{}).get(metric,{k:weekly.get(k) for k in ('date','period')})
    return {}


def metric_label(app,metric):
    labels={'semdSummary':'Сводка зарегистрированных СЭМД в РЭМД','remdErrorsCumulative':'Ошибки регистрации СЭМД накопительно', 'remdErrors':'Ошибки регистрации СЭМД','electronicWaybill':'Электронный путевой лист'}
    if metric in labels: return labels[metric]
    for filename in MAPS[:3]+['physician-metrics.json']:
        if not (app/filename).exists(): continue
        data=read(app/filename)
        ds=data.get('datasets',data).get(metric,{})
        if ds.get('name'): return ds['name']
    return metric


def indicator_statistics(indicators):
    received=[item for item in indicators if item['sources']]
    return {
        'expectedIndicators':len(indicators),
        'receivedIndicators':len(received),
        'preparedIndicators':sum(item['state']=='PREPARED' for item in received),
        'unchangedIndicators':sum(item['state']=='UNCHANGED' for item in received),
        'retainedInvalidIndicators':sum(item['state']=='RETAINED' for item in received),
        'missingSourceIndicators':len(indicators)-len(received),
    }


def preferred_preventive_source(item, partner, general_remd_sources):
    """Keep the approved paired 122/228 source authoritative.

    The direct general REMD export is retained for cross-checking, but it is
    not interchangeable with the closed-cases/122/228 report: the two reports
    use different aggregation scopes.  Switching sources here would silently
    change the numerator while leaving the FOMS denominator unchanged.
    """
    return item


def invoke(app, family, metric, item, partner):
    source, end = Path(item['path']), parse_iso(item['endDate'])
    if not end: raise ValueError('Не установлен отчетный период источника')
    start=item.get('startDate')
    if family not in ('physicians','electronic_waybill','remd_errors','max_tmk_eln') and start and not start.endswith('-01-01'):
        raise ValueError('Источник не накопительный с 01.01; прежний накопительный показатель сохранен')
    if family=='max_tmk_eln' and (not start or not (start.endswith('-01-01') or (start.endswith('-12-01') and end.month==12))):
        raise ValueError('MAX: не подтверждено начало согласованного периода')
    if family=='max_tmk_eln' and item.get('controls'):
        col=3 if metric=='tmkMaxCount' else 4
        cumulative={r.get('oid') or r['name']:r['count'] for r in source_rows(parse_max(source,col),metric)}
        for control in item['controls']:
            if control['status']=='FAIL': raise ValueError('MAX: контрольный источник поврежден или неоднозначен')
            for row in source_rows(parse_max(Path(control['path']),col),metric):
                key=row.get('oid') or row['name']
                if key not in cumulative or row['count']>cumulative[key]:
                    raise ValueError(f'MAX: месячный контроль превышает накопительный или МО отсутствует: {row["name"]}')
    if family=='remd_errors' and start:
        # Operational REMD-error monitoring may use an explicitly supplied partial
        # period (for example 20.09-24.09). Preserve the exact source period instead
        # of rejecting it as not being a full calendar week.
        if parse_iso(start) > end:
            raise ValueError('Некорректный период выгрузки отказов РЭМД')
    if family=='egpu_attachment': return adapt_egpu(app,source,end,metric)
    if family=='max_tmk_eln': return adapt_max(app,source,end,metric,december_only=bool(start and start.endswith('-12-01')))
    # These RMIAC exports are already filtered to the reporting interval in
    # the source report. Their "Дата выдачи" column belongs to each certificate
    # and is not the report cutoff or event date; trust the catalogued report
    # interval (from 01.01) instead of demanding a different per-row date.
    if family in ('birth_certificates','death_certificates') and start=='2026-01-01':
        return __import__('adapters').adapt_certificates(app,source,end,metric,family,accepted_report_period=True)
    if family=='short_input': return adapt_short_input(app,source,end,metric)
    if family=='physicians': return adapt_physicians(app,source,end,ROOT/'app/mo-registry.json',metric)
    if family=='preventive_remd':
        if not partner or partner['status']=='FAIL' or partner['endDate']!=item['endDate'] or partner.get('startDate')!=start:
            raise ValueError('Нет парного источника за тот же отчетный период')
        approved_missing_oids = [r['oid'] for r in read(app/'preventive-semd-audit.json').get('excluded', [])]
        return adapt_preventive(app,source,Path(partner['path']),end,ROOT/'app/mo-registry.json',approved_missing_oids)
    if family=='hospital_cases':
        return adapt_hospital_count(app, source, end) if metric == 'hospitalCount' else adapt_hospital(app, source, end)
    if family=='elmk' and metric=='semdSummary': return __import__('adapters').adapt_semd_summary(app,source,end)
    if family=='electronic_waybill' and item.get('previous'):
        previous=item['previous']
        if previous['status']=='FAIL': raise ValueError('ЭЛП: предыдущий недельный источник поврежден')
        previous_end=parse_iso(previous['endDate'])
        if (end-previous_end).days != 7:
            raise ValueError('ЭЛП: источники не являются смежными недельными срезами')
        from adapters import adapt_waybill
        return adapt_waybill(app,source,end,Path(previous['path']),previous_end)
    return run_family(app,family,source,end,ROOT,parse_iso(start) if start else None)


def project_metric(current, generated, metric, item):
    """Copy only the target indicator's JSON subtrees, never sibling indicators."""
    for filename in MAPS:
        old,new=read(current/filename),read(generated/filename)
        if metric in new and new.get(metric)!=old.get(metric):
            old[metric]=new[metric]
            write(generated/filename,old)
        else: shutil.copy2(current/filename,generated/filename)
    # Weekly physician values have independent dates, including failed siblings.
    if item['family']=='physicians':
        phys_name='physician-metrics.json'
        old_phys,new_phys=read(current/phys_name),read(generated/phys_name)
        if metric in new_phys['datasets']:
            old_phys['datasets'][metric]=new_phys['datasets'][metric]
        write(generated/phys_name,old_phys)
        path=generated/'physician-weekly-snapshot.json'
        old=read(current/path.name) if (current/path.name).exists() else {}
        new=read(path) if path.exists() else {}
        if metric in new.get('datasets',{}):
            merged=copy.deepcopy(old)
            previous_period=old.get('periods',{}).get(metric,{k:old.get(k) for k in ('date','period','source')})
            new_date=parse_iso(item['endDate']).strftime('%d.%m.%Y')
            if previous_period.get('date')!=new_date:
                merged.setdefault('previousPeriods',{})[metric]=previous_period
                for field in ('Datasets','Summary'):
                    if metric in old.get(field.lower(),{}):
                        merged.setdefault('previous'+field,{})[metric]=old[field.lower()][metric]
            for field in ('datasets','summary'):
                merged.setdefault(field,{})[metric]=new[field][metric]
            merged.setdefault('periods',{})[metric]={
                'date':new_date, 'period':f"{parse_iso(item['startDate']).strftime('%d.%m.%Y') if item.get('startDate') else '?'}–{new_date}", 'source':item['name']}
            # Keep top-level metadata aligned with the source accepted for this
            # transaction.  Previously these fields stayed from production,
            # while the new 500+ values were stored under per-metric periods.
            merged['date'] = new_date
            merged['period'] = merged['periods'][metric]['period']
            merged['source'] = item['name']
            # Global metadata remains explicitly mixed; individual periods are authoritative.
            merged['mixedPeriods']=True
            write(path,merged)


def retain_operational_cut(base, generated, metric):
    """Keep accepted MO values so a later export can use a five-day baseline."""
    history_path = generated/'operational-history.json'
    history = __import__('adapters').load(generated, 'operational-history.json') if history_path.exists() else {}
    old_weekly = read(base/'physician-weekly-snapshot.json')
    new_weekly = read(generated/'physician-weekly-snapshot.json')
    if metric in old_weekly.get('datasets', {}) and metric in new_weekly.get('datasets', {}):
        old_period = old_weekly.get('periods', {}).get(metric, {})
        new_period = new_weekly.get('periods', {}).get(metric, {})
        if old_period.get('date') and old_period.get('date') != new_period.get('date'):
            summary = old_weekly.get('summary', {}).get(metric, {})
            cut = {'date': old_period['date'], 'period': old_period.get('period'),
                   'rows': old_weekly['datasets'][metric], **summary}
            cuts = history.setdefault(metric, [])
            if not any(item.get('date') == cut['date'] for item in cuts):
                cuts.append(cut)
                cuts.sort(key=lambda item: tuple(reversed(item['date'].split('.'))))
                write(history_path, history)
        return
    for filename in MAPS[:3]:
        old = read(base/filename).get(metric)
        new = read(generated/filename).get(metric)
        if not old or not new or not old.get('date') or old.get('date') == new.get('date'):
            continue
        cuts = history.setdefault(metric, [])
        if not any(cut.get('date') == old['date'] for cut in cuts):
            cuts.append({key: old[key] for key in
                         ('date', 'period', 'fact', 'numerator', 'denominator', 'rows', 'comparisonReset')
                         if key in old})
            cuts.sort(key=lambda cut: tuple(reversed(cut['date'].split('.'))))
            write(history_path, history)
        return


def historical_replay(output, manifest_path=None):
    """Only independent, source-backed expected artifacts can establish historical PASS."""
    if not manifest_path or not Path(manifest_path).is_file():
        result={'status':'UNAVAILABLE','reason':'В ARCHIVE нет подтвержденного historical-replay.json с исходниками и эталоном. Публикация заблокирована.'}
    else:
        manifest=read(Path(manifest_path)); cases=[]
        # Qualify this implementation once. Reuse the proof only while its code,
        # rules, baseline, reference artifacts and source bytes still match.
        implementation_root=Path(__file__).resolve().parents[2]
        evidence={'manifest':manifest,'implementation':{},'cases':[]}
        for folder in ('scripts/pipeline','lib','config'):
            for path in sorted((implementation_root/folder).rglob('*')):
                if path.is_file() and path.suffix in ('.py','.js','.mjs','.json'):
                    evidence['implementation'][path.relative_to(implementation_root).as_posix()]=hashlib.sha256(path.read_bytes()).hexdigest()
        for name in ('app/mo-registry.json','baseline/manifest.json','STATE.md'):
            evidence['implementation'][name]=hashlib.sha256((implementation_root/name).read_bytes()).hexdigest()
        for case in manifest.get('cases',[]):
            source_paths=[Path(case['source']['path'])]
            if case.get('partner'): source_paths.append(Path(case['partner']['path']))
            evidence['cases'].append({'baseline':hashes(Path(case['baselineApp'])),
                'expected':hashes(Path(case['expectedApp'])),
                'sources':{str(path):hashlib.sha256(path.read_bytes()).hexdigest() for path in source_paths}})
        fingerprint=hashlib.sha256(json.dumps(evidence,sort_keys=True).encode('utf-8')).hexdigest()
        receipt_path=Path(output).parent/'historical-qualification.json'
        if receipt_path.is_file():
            try: receipt=read(receipt_path)
            except (ValueError,OSError): receipt={}
            if receipt.get('fingerprint')==fingerprint and receipt.get('result',{}).get('status')=='PASS':
                result={**receipt['result'],'reusedQualification':True}
                write(output/'historical-replay.json',result)
                return result
        for case in manifest.get('cases',[]):
            if not case.get('files') or not case.get('selectors'):
                raise ValueError('Historical replay: для source replay нужны файлы и точные JSON selectors показателя')
            baseline=Path(case['baselineApp']); source=case['source']; metric=case['metric']
            if set(case['files'])!=set(case['selectors']):
                raise ValueError(f'Historical replay {metric}: список файлов не совпадает с selectors')
            pointer_tokens=[token.replace('~1','/').replace('~0','~') for pointers in case['selectors'].values() for pointer in pointers for token in str(pointer).split('/')]
            standalone_summary=(metric=='semdSummary' and case['files']==['semd-summary.json']
                and case['selectors'].get('semd-summary.json')==['/period','/formed','/source','/total','/registeredTypes','/items'])
            if metric not in pointer_tokens and metric not in ('remdErrors','remdErrorsCumulative') and not standalone_summary:
                raise ValueError(f'Historical replay {metric}: selectors не ограничены веткой показателя')
            source_path=Path(source['path'])
            if hashlib.sha256(source_path.read_bytes()).hexdigest()!=case['sourceSha256']:
                raise RuntimeError('Historical replay: хеш источника не совпадает')
            if case.get('partner'):
                partner_path=Path(case['partner']['path'])
                expected_partner_hash=case['partner'].get('sha256')
                if not expected_partner_hash or hashlib.sha256(partner_path.read_bytes()).hexdigest()!=expected_partner_hash:
                    raise RuntimeError('Historical replay: хеш парного источника не совпадает')
            target=output/('case-'+str(len(cases)))
            shutil.copytree(baseline,target)
            invoke(target,source['family'],metric,source,case.get('partner'))
            from staging_runner import compact_error_payload, preserve_same_slice_dynamics
            compact_error_payload(target)
            preserve_same_slice_dynamics(baseline,target,metric)
            project_metric(baseline,target,metric,source)
            if source['family']=='egpu_attachment':
                refresh_attachment_volume_snapshots(baseline,target,metric)
            retain_operational_cut(baseline,target,metric)
            freeze_rating_month(baseline,target,manifest.get('ratingMonth'))
            result_case=compare_trees(Path(case['expectedApp']),target,case['files'],
                case.get('allowedDifferences'),selectors=case['selectors'])
            cases.append({'metric':metric,**result_case})
        result={'status':'PASS' if cases and all(c['status']=='PASS' for c in cases) else 'FAIL','cases':cases}
        if result['status']=='PASS':
            write(receipt_path,{'schemaVersion':1,'fingerprint':fingerprint,
                'origin':str(Path(manifest_path).resolve()),'result':result,'evidence':evidence})
    write(output/'historical-replay.json',result)
    return result


def stage(input_dir, output_dir, replay_manifest=None, rating_month=None):
    from staging_runner import compact_error_payload, preserve_same_slice_dynamics
    input_dir,output_dir=Path(input_dir).resolve(),Path(output_dir).resolve()
    if output_dir.exists(): raise ValueError('Каталог кандидата уже существует; требуется новый каталог запуска')
    production=ROOT/'app'; before=hashes(production)
    output_dir.mkdir(parents=True)
    current=output_dir/'app'; shutil.copytree(production,current)
    intake=scan(input_dir); write(output_dir/'intake.json',intake)
    baseline_gate=validate(current,output_dir/'baseline-validation')
    if baseline_gate['overallStatus']=='FAIL':
        raise RuntimeError('Production baseline не проходит проверки: '+ '; '.join(gate_errors(baseline_gate)[:5]))
    for gate in ('run-calculation-equivalence.mjs','run-indicator-metadata-equivalence.mjs'):
        check=subprocess.run(['node',str(ROOT/'scripts'/gate)],cwd=ROOT,capture_output=True,text=True,encoding='utf-8',
                             env={**os.environ,'DASHBOARD_VALIDATION_DIR':str(output_dir/'baseline-validation')})
        (output_dir/'baseline-validation'/f'{gate}.log').write_text(check.stdout+'\n'+check.stderr,encoding='utf-8')
        if check.returncode: raise RuntimeError(f'Не пройдена защитная проверка {gate}')
    by={}
    for item in intake['files']:
        if item['family']: by.setdefault(item['family'],[]).append(item)
    results=[]
    def latest(family, metric=None):
        items=by.get(family,[])
        if family == 'remd_errors' and metric:
            items = [i for i in items if bool((i.get('startDate') or '').endswith('-01-01')) == (metric == 'remdErrorsCumulative')]
        if family=='egpu_attachment':
            items=[i for i in items if not i.get('startDate') or i['startDate'].endswith('-01-01')]
        if family=='max_tmk_eln':
            december=[i for i in items if (i.get('startDate') or '').endswith('-12-01') and (i.get('endDate') or '')[5:7]=='12']
            items=december or [i for i in items if (i.get('startDate') or '').endswith('-01-01')]
        selected=max(items,key=lambda i:i.get('endDate') or '') if items else None
        if selected and family=='electronic_waybill':
            prior=[i for i in items if i is not selected and i.get('endDate') and parse_iso(i['endDate']) < parse_iso(selected['endDate'])]
            if prior:
                selected={**selected,'previous':max(prior,key=lambda i:i['endDate'])}
        if selected and family=='max_tmk_eln' and (selected.get('startDate') or '').endswith('-01-01'):
            selected={**selected,'controls':[i for i in by[family] if i.get('startDate') and not i['startDate'].endswith('-01-01') and i['endDate']==selected['endDate']]}
        return selected
    for family,metrics in METRICS.items():
        item=latest(family)
        partner=latest('preventive_foms') if family=='preventive_remd' else None
        if family=='preventive_remd':
            # The direct general REMD export is authoritative for registered
            # SEMD 122/228.  The combined closed-cases report remains a fallback.
            item=preferred_preventive_source(item,partner,by.get('elmk',[]))
        received=by.get(family,[])
        if family=='preventive_remd':
            received=received+by.get('preventive_foms',[])
            if item and item['path'] not in {r['path'] for r in received}: received=received+[item]
        for metric in metrics:
            if family == 'remd_errors':
                item = latest(family, metric)
                received = [i for i in by.get(family, []) if bool((i.get('startDate') or '').endswith('-01-01')) == (metric == 'remdErrorsCumulative')]
            entry={'metric':metric,'label':metric_label(production,metric),'family':family,'state':'RETAINED','previousPeriod':period_metadata(production,metric),'sources':[source['name'] for source in received],'errors':[]}
            if not item:
                entry['errors']=['Нет подходящего основного источника (накопительного/парного)' if received else 'Нет входного источника показателя']; results.append(entry); continue
            tx=output_dir/'transactions'/metric
            # Freeze one accepted base for both executions.  Validation of an
            # indicator must not observe files accepted by another transaction
            # between the first run and its deterministic replay.
            base=tx/'base'; raw=tx/'app'
            shutil.copytree(current,base); shutil.copytree(base,raw)
            try:
                if item['status']=='FAIL': raise ValueError(item.get('reason') or 'Источник поврежден или дублирует период')
                if family == 'remd_errors' and (item.get('startDate') or '').endswith('-01-01'):
                    accepted_errors = read(production/'error-cumulative.json')
                    entry['previousPeriod'] = {'date': accepted_errors.get('shareDate'), 'period': accepted_errors.get('period')}
                prior=entry['previousPeriod'].get('date')
                if prior:
                    from datetime import datetime
                    if '.' in prior:
                        old_date=datetime.strptime(prior,'%d.%m.%Y').date()
                    else:
                        # Some accepted TVSP datasets use a month label in
                        # their legacy `date` field (e.g. "ноябрь 2026").
                        # Do not feed a display label to date.fromisoformat.
                        from source_catalog import month_hint
                        old_date=month_hint(prior)
                        if old_date:
                            # A month label denotes the month, not its end
                            # date.  Compare at month precision so a 23.11
                            # source is not rejected as older than "ноябрь
                            # 2026" (which month_hint represents as 30.11).
                            old_date=old_date.replace(day=1)
                    if item.get('endDate') and parse_iso(item['endDate'])<old_date:
                        raise ValueError('Источник старше действующего периода; прежний показатель сохранен')
                result=invoke(raw,family,metric,item,partner)
                if result.status=='FAIL' or result.errors: raise ValueError('; '.join(result.errors))
                compact_error_payload(raw)
                preserve_same_slice_dynamics(base,raw,metric)
                project_metric(base,raw,metric,item)
                freeze_rating_month(base,raw,rating_month)
                if family == 'egpu_attachment':
                    refresh_attachment_volume_snapshots(base, raw, metric)
                retain_operational_cut(base,raw,metric)
                validation=validate(raw,tx/'validation')
                if validation['overallStatus']=='FAIL': raise ValueError('; '.join(gate_errors(validation)))
                # Deterministic repeat from exactly the same accepted baseline.
                replay=tx/'repeat'; shutil.copytree(base,replay)
                invoke(replay,family,metric,item,partner)
                compact_error_payload(replay); preserve_same_slice_dynamics(base,replay,metric)
                project_metric(base,replay,metric,item)
                freeze_rating_month(base,replay,rating_month)
                if family == 'egpu_attachment':
                    refresh_attachment_volume_snapshots(base, replay, metric)
                retain_operational_cut(base,replay,metric)
                accepted_hashes=hashes(base)
                changed=[name for name,value in hashes(raw).items() if accepted_hashes.get(name)!=value]
                replay_result=compare_trees(raw,replay,[n for n in changed if n.endswith('.json')])
                write(tx/'repeatability.json',replay_result)
                if replay_result['status']!='PASS': raise ValueError('Повторная обработка дала другой результат')
                if hashes(current)!=accepted_hashes:
                    raise SystemicError('Принятый staging-кандидат изменился вне транзакции')
                # Commit to the unpublished candidate only after every gate passes.
                for name in changed: shutil.copy2(raw/name,current/name)
                entry.update(state='PREPARED' if changed else 'UNCHANGED',changedFiles=changed,
                             period=period_metadata(current,metric),warnings=result.warnings,facts=result.facts,
                             repeatability=replay_result['status'])
            except (ValueError,KeyError,IndexError,TypeError,RuntimeError) as error:
                entry['errors']=[str(error)]
            results.append(entry)
            write(tx/'transaction.json',entry)
    formal=validate(current,output_dir/'validation')
    if formal['overallStatus']=='FAIL': raise RuntimeError('Итоговая проверка кандидата не пройдена')
    if hashes(production)!=before: raise RuntimeError('Production изменился во время сборки кандидата')
    try:
        historical=historical_replay(output_dir/'replay',replay_manifest)
    except (ValueError,KeyError,RuntimeError,OSError) as error:
        historical={'status':'FAIL','reason':str(error)}
        write(output_dir/'replay/historical-replay.json',historical)
    unknown=[i for i in intake['files'] if not i['family']]
    active_retained=[r for r in results if r['state']=='RETAINED' and r['sources']]
    covered={c['metric'] for c in historical.get('cases',[]) if c['status']=='PASS'}
    prepared={r['metric'] for r in results if r['state']=='PREPARED'}
    historical['unverifiedMetrics']=sorted(prepared-covered)
    state='PARTIAL' if active_retained or unknown or historical['status']!='PASS' or prepared-covered or not intake['files'] else 'READY'
    publication_allowed=(
        historical.get('status')=='PASS'
        and not historical['unverifiedMetrics']
        and not unknown
        and formal['overallStatus']!='FAIL'
        and formal['summary'].get('FAIL',0)==0
        and formal['summary'].get('blocking',0)==0
        and bool(prepared)
    )
    changed=sorted(n for n,v in hashes(current).items() if before.get(n)!=v)
    manifest={'schemaVersion':2,'state':state,'status':'WARNING' if state=='PARTIAL' else 'PASS',
              'statistics':indicator_statistics(results),
              'sourceCount':len(intake['files']),'indicators':results,'unknownSources':unknown,
              'changedFiles':changed,'canonicalAppChanged':False,'stagingApp':str(current),
              'formalValidation':{'status':formal['overallStatus'],'summary':formal['summary']},
              'ratingMonth':rating_month,
              'historicalReplay':historical,'publicationAllowed':publication_allowed,'adapters':results}
    write(output_dir/'staging-manifest.json',manifest)
    return manifest
