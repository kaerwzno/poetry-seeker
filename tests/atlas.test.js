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
