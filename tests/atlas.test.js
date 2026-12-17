const test = require('node:test');
const assert = require('node:assert/strict');
require('../generated/works');
require('../generated/postings');
require('../generated/atlas');
const Atlas = require('../web/engine');
const a = new Atlas();
test('C++ 双图、Top-K、证据、重叠剔除和共现窗口与逐篇枚举一致', () => {
  for (const sample of [0, 1])
    for (const samePart of [false, true]) {
      const graph = a.slots[sample].prepare(sample, 1, samePart, false);
      const base = sample ? 497 : 0;
      const all = graph.top(0, 159);
      assert.deepEqual(graph.top(0, 8), all.slice(0, 8));
      for (const w of ['明月', '相思', '春水']) {
        const ids = [];
        editions[sample].works.forEach(({ paragraphs }, d) => {
          const text = samePart ? paragraphs : [paragraphs.join('，')];
          if (text.some((p) => p.includes(w) && p.replace(w, '').includes('月'))) ids.push(d + base);
        });
        const v = a.words.indexOf(w),
          row = all.find((x) => x.term === v);
        if (!ids.length) {
          assert.ok(!row);
          continue;
        }
        assert.deepEqual(graph.evidence(0, row.id), ids);
        assert.equal(row.union, new Set([...graph.evidence(0), ...graph.evidence(v)]).size);
      }
    }
});
test('去首位具名作者、最短路与孤立点', () => {
  const g = a.slots[0].prepare(0, 1, false, true);
  assert.equal(g.total, 497 - 66);
  const route = g.route(0, 100, false);
  assert.ok(route.nodes.length > 1);
  const weighted = g.route(0, 100, true);
  assert.ok(weighted.cost > 0);
  g.prepare(0, 10000, false, false);
  assert.deepEqual(g.route(0, 100, true).nodes, []);
  assert.equal(g.edges, 0);
});

require('../data/people');
const research = new Atlas(people);
const profiles = new Atlas.PortraitModel(research);
test('Kruskal 森林、署名排除、余弦分解、等距抽样',()=>{
 profiles.prepare(true,0);
 assert.equal(profiles.sizes[0],358);
 assert.equal(profiles.sizes[1],628);
 const {rows,similarity}=profiles.compare(0,1);
 assert.ok(Math.abs(similarity[0]-1)<1e-10);
 assert.ok(Math.abs(rows.reduce((s,r)=>s+r.share,0)-similarity[1])<1e-10);
 for(const row of rows){
  const ids=profiles.evidence(0,row.t);
  assert.equal(ids.length,row.x);
  for(const id of ids)assert.equal(research.docs[id].author,'苏轼');
 }
 for(const k of [1,4,8]){
   const {labels,edges}=profiles.forest(k);
   assert.equal(new Set(labels).size,k);
   assert.equal(edges.length,people.length-k);
   assert.ok(edges.every(([x,y,v],i)=>labels[x]===labels[y]&&(!i||v<=edges[i-1][2])));
 }
 profiles.prepare(false,50);
 assert.equal(profiles.sizes[0],50);assert.equal(profiles.sizes[6],9);
});
