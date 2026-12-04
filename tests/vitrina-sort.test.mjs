import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sortVitrinaRows } from "../lib/vitrina-sort.js";

const rows = [
  { id: "a", name: "Больница Б", before: 4, now: 8, delta: 4 },
  { id: "b", name: "Больница А", before: 10, now: 5, delta: -5 },
  { id: "c", name: "Больница В", before: 1, now: 1, delta: 0 },
];

test("Vitrina sorts all four columns in both directions", () => {
  const expected = {
    name: ["b", "a", "c"],
    before: ["c", "a", "b"],
    now: ["c", "b", "a"],
    delta: ["b", "c", "a"],
  };
  for (const [column, asc] of Object.entries(expected)) {
    assert.deepEqual(sortVitrinaRows(rows, column, "asc").map(row => row.id), asc, column);
    assert.deepEqual(sortVitrinaRows(rows, column, "desc").map(row => row.id), [...asc].reverse(), column);
  }
});

test("Vitrina sorting is stable, non-mutating and preserves original MO names", () => {
  const before = structuredClone(rows);
  for (const column of ["name", "before", "now", "delta"]) {
    for (const direction of ["asc", "desc"]) {
      const result = sortVitrinaRows(rows, column, direction);
      assert.deepEqual([...result].map(row => row.id).sort(), rows.map(row => row.id).sort());
      for (const row of result) assert.equal(row.name, before.find(source => source.id === row.id).name);
    }
  }
  assert.deepEqual(rows, before);
  const ties = [
    { id: "z", name: "Одна МО", before: 2, now: 2, delta: 0 },
    { id: "a", name: "Одна МО", before: 2, now: 2, delta: 0 },
  ];
  assert.deepEqual(sortVitrinaRows(ties, "delta", "asc").map(row => row.id), ["a", "z"]);
});

test("Vitrina offers searchable organizations and source backed sorts",()=>{
  const view=readFileSync("app/vitrina-dashboard.tsx","utf8");
  assert.match(view,/Название или код/);
  for(const [key,label] of [["name","МО"],["no","Требуют исправления"],["rate","Доля соответствующих, %"],["yes","Соответствуют"]])assert.ok(view.includes('key:"'+key+'",label:"'+label+'"'),key);
  assert.match(view,/ratingColumns\.map\(k=><option/);
  assert.match(view,/\[sort,setSort\]=useState<Sort>\("rate"\)/);
  assert.match(view,/\[direction,setDirection\]=useState<VitrinaSortDirection>\("asc"\)/);
  assert.match(view,/defaultDirection\(key\)/);
  assert.ok(view.includes("По возрастанию")&&view.includes("По убыванию"));
  assert.match(view,/short\(o\.name\)/);
});
test("Vitrina source-only registry uses the version 5 roster",()=>{
  const report=JSON.parse(readFileSync("app/vitrina-resource-report.json","utf8"));
  assert.equal(report.version,5);
  assert.equal(report.organizations.length,137);
  assert.equal(report.organizations.filter(o=>o.yes+o.no===0).length,28);
  const view=readFileSync("app/vitrina-dashboard.tsx","utf8");
  assert.doesNotMatch(view,/vitrina-snapshots\.json/);
});
