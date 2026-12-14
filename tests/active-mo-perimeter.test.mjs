import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import { archivedOidsForDataset,filterActiveOrganizationRows,filterActiveMonthlyDataset,filterActivePhysicianSnapshot,filterActiveOidDetails } from "../lib/mo-reorganization.js";
import { createActiveDoctorsAllCumulativeDatasets } from "../lib/physician-doctors-all-cumulative.js";
import { buildOctoberRating } from "../lib/october-rating.js";
const load=p=>JSON.parse(fs.readFileSync(p,"utf8"));
const source=load("app/physician-doctors-all-cumulative-2026-10.json");
const monthly=load("app/monthly-mo.json");
const physicians=load("app/physician-metrics.json");
const ods=load("app/mo-detail-oids.json");
const current=load("app/mo-data.json");
const archived=archivedOidsForDataset({date:"31.10.2026"});
const active=createActiveDoctorsAllCumulativeDatasets(source,monthly.doctorsAll,physicians.datasets.doctorsAll);

test("dated archive policy uses period END; September remains historically unchanged",()=>{
 assert.equal(archived.size,5);
 assert.equal(archivedOidsForDataset({period:"01.01.2026–30.09.2026"}).size,0);
 assert.equal(archivedOidsForDataset({period:"01.01.2026–31.10.2026"}).size,5);
 assert.equal(archivedOidsForDataset({currentLabel:"На 31.10"},2026).size,5);
 assert.equal(archivedOidsForDataset({period:"январь–ноябрь 2026"}).size,5);
});

test("doctorAll current list and regional components exclude all five predecessors without transferring data",()=>{
 assert.equal(active.physician.rows.length,121);
 assert.equal(active.monthly.rows.length,121);
 assert.ok(active.physician.rows.every(r=>!archived.has(r.oid)));
 assert.ok(active.monthly.rows.every(r=>!archived.has(r.oid)));
 assert.deepEqual(active.physician.summary,{numerator:11959,denominator:13628,fact:11959/13628*100});
 assert.deepEqual(active.monthly.regional.current,{numerator:11959,denominator:13628});
 assert.deepEqual(active.monthly.regional.previous,{numerator:11637,denominator:13542});
 const head=active.physician.rows.find(r=>r.oid.endsWith(".1108"));
 assert.deepEqual([head.count,head.volume],[208,262]);
 assert.equal(source.rows.length,126);
});

test("specialty monthly rows and their regional totals share the same active perimeter",()=>{
 const cardio=filterActiveOrganizationRows(physicians.datasets.doctor500_cardiologist);
 assert.deepEqual(cardio.summary,{numerator:124,denominator:211,fact:124/211*100});
 const month=filterActiveMonthlyDataset(monthly.doctor500_cardiologist,2026);
 assert.ok(month.rows.every(r=>!archived.has(r.oid)));
 assert.deepEqual(month.regional.current,{numerator:124,denominator:211});
 const snapshot=load("app/physician-weekly-snapshot.json");
 const filtered=filterActivePhysicianSnapshot(snapshot);
 for(const rows of Object.values(filtered.datasets))assert.ok(rows.every(r=>!archived.has(r.oid)));
 assert.deepEqual(filtered.summary.doctor500_cardiologist,snapshot.summary.doctor500_cardiologist);
});

test("ambulatory regional components exclude four carried archived OIDs and preserve prior exact components",()=>{
 const ds=filterActiveOrganizationRows(current.ambulatoryCase,{detailsByOid:ods.ambulatoryCase});
 const details=filterActiveOidDetails(ods.ambulatoryCase,ds);
 assert.ok(ds.rows.every(r=>!archived.has(r.oid)));
 assert.equal(ds.numerator,current.ambulatoryCase.numerator);
 assert.equal(ds.denominator,current.ambulatoryCase.denominator);
 assert.equal(ds.previousNumerator,current.ambulatoryCase.previousNumerator);
 assert.equal(ds.previousDenominator,current.ambulatoryCase.previousDenominator);
 assert.equal(Object.values(details).reduce((a,r)=>a+r.registered,0),ds.numerator);
 assert.equal(Object.values(details).reduce((a,r)=>a+r.volume,0),ds.denominator);
 assert.ok(ds.numerator > 0);
});

test("October rating excludes predecessors, September input retains them",()=>{
 const september=load("app/rating/september-v2-inputs.json");
 const policy=load("config/september-rating-v2.json");
 const october=load("app/monthly-2026-10.json");
 const rating=buildOctoberRating(september,{...monthly,...october,doctorsAll:active.monthly},policy);
 assert.ok(rating.every(r=>!archived.has(r.key)));
 assert.ok(september.organizations.some(r=>archived.has(r.key)));
 assert.ok(rating.some(r=>r.key.endsWith(".1108")));
});
