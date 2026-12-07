import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { excludeWaybillGroupsWithoutTransport, filterWaybillOrganizations, waybillOrganizationCategory, WAYBILL_ORGANIZATION_SCOPES } from "../lib/electronic-waybill-scope.js";

const read = path => JSON.parse(fs.readFileSync(path, "utf8"));
const october = read("app/electronic-waybill.json");
const weekly = read("app/electronic-waybill-weekly.json");
const zeroSourceNumbers = [75, 118];

test("ЭПЛ: only confirmed no-transport groups are hidden in each period", () => {
  for (const slice of [october, weekly.previous, weekly.current]) {
    assert.equal(slice.rows.length, 123, "Accepted source remains complete");
    const zero = slice.rows.filter(r => r.vehicles === 0);
    if(slice===october) assert.deepEqual(zero.map(r => r.sourceNumber).sort((a,b)=>a-b), zeroSourceNumbers);
    else assert.deepEqual(zero.map(r=>r.name).sort(),["База медицинского обеспечения", 'ГАУЗ "Республиканский детский психоневрологический санаторий"'].sort());
    const visible = excludeWaybillGroupsWithoutTransport(slice.rows);
    assert.equal(visible.length, 121);
    assert.ok(visible.every(r => r.vehicles > 0));
    assert.ok(visible.some(r => r.vehicles > 0 && r.moved === 0),
      "МО с транспортом без движения остаются под контролем");
    assert.ok(!visible.some(r => zero.some(z=>z.name===r.name)));
    assert.ok(zero.every(r => r.moved === 0 && r.waybills === 0));
    assert.equal(visible.reduce((s,r)=>s+r.vehicles,0),slice.detail.vehicles,
      "0 ТС do not change fleet totals");
    assert.equal(visible.reduce((s,r)=>s+r.moved,0),slice.detail.vehiclesWithMovement);
    assert.equal(visible.reduce((s,r)=>s+r.waybills,0),slice.detail.waybills);
  }
});

test("ЭПЛ: organization/source perimeter and regional header totals remain authoritative", () => {
  assert.equal(october.summary.organizations,126);
  assert.equal(october.summary.vehicles,1693);
  assert.equal(weekly.current.systemSummary.organizations,123);
  assert.equal(weekly.current.systemSummary.vehicles,1638);
  assert.equal(october.detail.organizations,123);
  assert.equal(weekly.current.detail.organizations,123);
  assert.deepEqual(weekly.missingCurrentGroups,[]);
  assert.equal(october.detail.zeroVehicleOrganizations,2);
  assert.equal(weekly.current.detail.zeroVehicleOrganizations,2);
  assert.equal(weekly.previous.rows.length,123,"Previous weeks are kept for comparison");
});

test("ЭПЛ: missing vehicle count is not silently treated as confirmed zero", () => {
  const rows = [
    {vehicles:0,name:"confirmed zero"},
    {vehicles:null,name:"missing"},
    {vehicles:undefined,name:"not supplied"},
    {vehicles:1,name:"has vehicle, no movement",moved:0},
  ];
  assert.deepEqual(excludeWaybillGroupsWithoutTransport(rows).map(r=>r.name),
    ["missing","not supplied","has vehicle, no movement"]);
  assert.equal(rows.length,4);
});

test("ЭПЛ: all view widgets use one filtered list; obsolete no-fleet selector is removed", () => {
  const ui = fs.readFileSync("app/page.tsx","utf8");
  assert.match(ui,/const waybillRows = useMemo\([\s\S]*?excludeWaybillGroupsWithoutTransport\(/);
  assert.match(ui,/const waybillZones = useMemo\(/);
  assert.match(ui,/const waybillSignals = useMemo\(/);
  assert.match(ui,/const visibleWaybillRows = useMemo\(/);
  assert.match(ui,/\{visibleWaybillRows\.length\} из \{waybillRows\.length\}/);
  assert.match(ui,/<h2>МО с транспортом<\/h2>/);
  assert.match(ui,/В детализации скрыты только группы с 0 ТС/);
  assert.doesNotMatch(ui,/setWaybillStatus\("noFleet"\)/);
  assert.doesNotMatch(ui,/<option value="noFleet">/);
  assert.match(ui,/electronicWaybillWeekly\.current\.systemSummary\.vehiclesWithMovement/);
});


test("ЭПЛ: основной контур по умолчанию, 17 прочих учреждений по направлениям; два закрытых санатория исключены", () => {
  const crosswalk = read("config/epl-mo-crosswalk.json");
  const expected = crosswalk.organizations.filter(r=>r.status==="source-only" && waybillOrganizationCategory(r)!=="inactive").map(r=>r.sourceName).sort();
  assert.deepEqual(filterWaybillOrganizations(weekly.current.rows,"other").map(r=>r.sourceName).sort(),expected);
  for(const slice of [october,weekly.previous,weekly.current]){
    const rows=slice.rows;
    assert.equal(filterWaybillOrganizations(rows).length,104);
    assert.equal(filterWaybillOrganizations(rows,"all").length,121);
    assert.equal(filterWaybillOrganizations(rows,"other").length,17);
    for(const [category,count] of Object.entries({education:10,childcare:1,special:3,information:2,supply:1}))
      assert.equal(filterWaybillOrganizations(rows,category).length,count,category);
    assert.equal(excludeWaybillGroupsWithoutTransport(filterWaybillOrganizations(rows)).length,104);
    assert.equal(excludeWaybillGroupsWithoutTransport(filterWaybillOrganizations(rows,"all")).length,120);
    assert.equal(rows.length,123);
    assert.equal(rows.filter(r=>waybillOrganizationCategory(r)==="inactive").length,2);
    assert.ok(filterWaybillOrganizations(rows,"all").every(r=>waybillOrganizationCategory(r)!=="inactive"));
  }
  assert.equal(waybillOrganizationCategory({name:"Спасская ЦРБ"}),"core");
  assert.equal(WAYBILL_ORGANIZATION_SCOPES[0].value,"core");
  assert.ok(!WAYBILL_ORGANIZATION_SCOPES.some(r=>r.value==="sanatorium"));
  const ui=fs.readFileSync("app/page.tsx","utf8");
  assert.match(ui,/\[waybillOrganizationScope, setWaybillOrganizationScope\] = useState\("core"\)/);
  assert.match(ui,/filterWaybillOrganizations\([\s\S]*?waybillOrganizationScope/);
  assert.match(ui,/value=\{waybillOrganizationScope\}/);
});
