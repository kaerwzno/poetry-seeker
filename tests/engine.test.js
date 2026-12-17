const test = require('node:test');
const assert = require('node:assert/strict');
const { SuffixIndex, Graph } = require('../engine');
require('../corpus');

const sample = [
  { paragraphs: ['花花花，月下。花前月下', '明月照花前'] },
  { paragraphs: ['花前月下，月下花。'] },
  { paragraphs: ['花前月下又花前月下'] },
];

function brute(works) {
  const out = new Map();
  works.forEach((poem, id) =>
    poem.paragraphs.forEach((s, part) => {
      for (const { 0: line, index } of s.matchAll(/\p{Script=Han}+/gu)) {
        for (let i = 0; i < line.length; i++) {
          for (let j = i + 2; j <= Math.min(i + 6, line.length); j++) {
            const w = line.slice(i, j);
            if (!out.has(w)) out.set(w, []);
            out.get(w).push([id, part, index + i]);
          }
        }
      }
    }),
  );
  return new Map([...out].filter(([, v]) => v.length > 1));
}
const coords = (hits) => hits.map((p) => [p.id, p.part, p.start + p.offset]).sort();

for (const [label, works] of [
  ['小样本', sample],
  ['十卷', corpus],
])
  test(label + ' · SA 排序、LCP 与暴力枚举完全一致', () => {
    const idx = new SuffixIndex(works);
    const suffixes = idx.sa.map((_, i) => idx.prefix(i, Infinity));
    assert.deepEqual(suffixes, [...suffixes].sort());
    const expected = brute(works),
      actual = idx.repeated();
    assert.equal(actual.size, expected.size);
    for (const [w, positions] of expected) {
      assert.deepEqual(coords(actual.get(w)), positions.sort());
      assert.deepEqual(coords(idx.search(w)), positions);
    }
  });
test('断句、重叠、单字、稀有词及无结果', () => {
  const idx = new SuffixIndex(sample);
  assert.equal(idx.search('花月').length, 0);
  assert.equal(idx.search('下明').length, 0);
  assert.equal(idx.search('花花').length, 2);
  assert.equal(idx.search('明月照花前').length, 1);
  assert.equal(idx.search('无').length, 0);
  assert.equal(new SuffixIndex([]).search('月').length, 0);
  assert.equal(new SuffixIndex(corpus).search('帘').length, 99);
});
test('作品内重复仅计一次，边对称、无自环，空交集无边', () => {
  const idx = new SuffixIndex(sample);
  const graph = new Graph(['花花', '花前', '月下', '又花'].map((w) => [w, idx.search(w)]));
  for (const [a, neighbors] of graph.adj) {
    assert.ok(!neighbors.has(a));
    for (const b of graph.adj.keys()) {
      if (a === b) continue;
      const contains = (p, w) => p.paragraphs.some((s) => s.includes(w));
      const joint = sample
        .map((p, i) => (contains(p, a) && contains(p, b) ? i : -1))
        .filter((i) => i >= 0);
      const union = sample.filter((p) => contains(p, a) || contains(p, b));
      const edge = neighbors.get(b);
      if (!joint.length) assert.equal(edge, undefined);
      else {
        assert.equal(edge, graph.adj.get(b).get(a));
        assert.deepEqual([...edge.ids].sort(), joint);
        assert.equal(edge.weight, joint.length / union.length);
      }
    }
  }
});
test('BFS 和最小堆 Dijkstra 与穷举简单路径的最优值相等', () => {
  const sets = { 甲: [0, 1, 2, 3], 乙: [0, 1, 2, 3, 4, 5, 6], 丙: [3, 4, 5, 6], 丁: [5, 6, 7], 孤: [8] };
  const graph = new Graph(Object.entries(sets).map(([w, ids]) => [w, ids.map((id) => ({ id }))]));
  assert.deepEqual(graph.path('甲', '丙').nodes, ['甲', '丙']);
  assert.deepEqual(graph.path('甲', '丙', true).nodes, ['甲', '乙', '丙']);
  for (const a of graph.adj.keys())
    for (const b of graph.adj.keys())
      for (const weighted of [true, false]) {
        let best = Infinity;
        function visit(path, cost) {
          const u = path.at(-1);
          if (u === b) {
            best = Math.min(cost, best);
            return;
          }
          for (const [v, e] of graph.adj.get(u))
            if (!path.includes(v)) visit([...path, v], cost + (weighted ? 1 / e.weight : 1));
        }
        visit([a], 0);
        const result = graph.path(a, b, weighted);
        assert.equal(result?.distance ?? Infinity, best);
      }
});
test('默认图每条边均可还原到含有两个词的作品，示例路径稳定', () => {
  const terms = [...new SuffixIndex(corpus).repeated()].filter(
    ([, h]) => new Set(h.map((x) => x.id)).size >= 5,
  );
  const graph = new Graph(terms);
  assert.equal(graph.adj.size, 374);
  let edges = 0;
  for (const [a, neighbors] of graph.adj)
    for (const [b, e] of neighbors)
      if (a < b) {
        edges++;
        const shared = [...graph.docs.get(a)].filter((id) => graph.docs.get(b).has(id));
        assert.deepEqual(new Set(e.ids), new Set(shared));
        assert.equal(e.ids.length, shared.length);
        for (const i of e.ids)
          for (const w of [a, b]) assert.ok(corpus[i].paragraphs.some((s) => s.includes(w)));
      }
  assert.equal(edges, 8727);
  assert.deepEqual(graph.path('相思', '春水').nodes, ['相思', '鸳鸯', '春水']);
  assert.deepEqual(graph.path('相思', '春水', true).nodes, ['相思', '淡薄', '含羞', '春水']);
});
