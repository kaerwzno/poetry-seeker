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
test('Kruskal 森林、署名排除、余弦分解、等距抽样', () => {
  profiles.prepare(true, 0);
  assert.equal(profiles.sizes[0], 358);
  assert.equal(profiles.sizes[1], 628);
  const { rows, similarity } = profiles.compare(0, 1);
  assert.ok(Math.abs(similarity[0] - 1) < 1e-10);
  assert.ok(Math.abs(rows.reduce((s, r) => s + r.share, 0) - similarity[1]) < 1e-10);
  for (const row of rows) {
    const ids = profiles.evidence(0, row.t);
    assert.equal(ids.length, row.x);
    for (const id of ids) assert.equal(research.docs[id].author, '苏轼');
  }
  for (const k of [1, 4, 8]) {
    const { labels, edges } = profiles.forest(k);
    assert.equal(new Set(labels).size, k);
    assert.equal(edges.length, people.length - k);
    assert.ok(edges.every(([x, y, v], i) => labels[x] === labels[y] && (!i || v <= edges[i - 1][2])));
  }
  profiles.prepare(false, 50);
  assert.equal(profiles.sizes[0], 50);
  assert.equal(profiles.sizes[6], 9);
});
test('KD 树与穷举近邻一致，地域覆盖率分母与人均分开', () => {
  profiles.prepare(false, 0);
  const points = people.map((p, i) => [
    i,
    0,
    Math.round((p.x - 100) * 3400),
    Math.round((40 - p.y) * 4000),
  ]);
  research.send(points.flat());
  const [id, n, total, count, mean] = research.call('regions', 0);
  assert.equal(n, people.length);
  assert.equal(
    total,
    profiles.sizes.reduce((a, b) => a + b),
  );
  assert.equal(
    count,
    people.reduce((s, p, i) => s + profiles.evidence(i, 0).length, 0),
  );
  assert.ok(
    Math.abs(
      mean - people.reduce((s, p, i) => s + profiles.evidence(i, 0).length / profiles.sizes[i], 0) / n,
    ) < 1e-9,
  );
  for (let x = 0; x < 850; x += 39)
    for (let y = 0; y < 640; y += 47) {
      const d = ([, , a, b]) => (a / 100 - x) ** 2 + (b / 100 - y) ** 2;
      const brute = points.slice().sort((a, b) => d(a) - d(b))[0][0];
      assert.equal(research.call('nearest', x, y)[0], brute);
    }
});
test('WASM 后缀倍增、LCP、KMP 与朴素匹配及 Trie 前缀提示', () => {
  const text = new Atlas.TextLab(research);
  assert.equal(text.repeated, 2975);
  assert.equal(text.sa.length, 21270);
  for (const [word, n] of [
    ['帘', 99],
    ['相思', 17],
    ['明月', 11],
    ['不存在的片段', 0],
    ['小山重叠金明灭', 1],
  ]) {
    const { lo, hi, brute, kmp } = text.search(word);
    assert.deepEqual([hi - lo, brute, kmp], [n, n, n]);
  }
  assert.deepEqual(
    research.suggest('明'),
    research.words.filter((w) => w.startsWith('明')),
  );
  assert.deepEqual(research.call('history', 0, 0), [497, 132, 2419, 742, 2509, 822]);
});
test('六集顺序、分期和位置回指', () => {
  const info = a.call('history', 0, 0, 1);
  assert.deepEqual(info, [305, 26, 352, 115, 497, 132, 21022, 6519, 10891, 1301, 257, 88]);
  [4, 5, 0, 1, 6, 7].forEach((s, i) => {
    const g = a.slots[0].prepare(s, 2, false, false);
    assert.equal(g.total, info[2 * i]);
    assert.equal(g.size(0), info[2 * i + 1]);
    for (const id of g.evidence(0)) assert.ok(a.docs[id].paragraphs.some((p) => p.includes('月')));
  });
});
test('两种切边方式均保留原树边集合，切开的端点不再连通', () => {
  profiles.prepare(true, 0);
  const full = profiles.forest(1).edges;
  for (const balanced of [true, false])
    for (let k = 1; k <= 8; k++) {
      const { labels, edges, cuts } = profiles.forest(k, balanced);
      assert.equal(cuts.length, k - 1);
      assert.equal(new Set(labels).size, k);
      assert.ok(cuts.every(([x, y]) => labels[x] !== labels[y]));
      assert.ok(edges.every(([x, y]) => labels[x] === labels[y]));
      assert.deepEqual([...cuts, ...edges].sort(), [...full].sort());
      if (k === 4)
        assert.deepEqual(
          Object.values(Object.groupBy(labels, (i) => i))
            .map((a) => a.length)
            .sort((a, b) => a - b),
          balanced ? [1, 11, 12, 12] : [1, 1, 1, 33],
        );
    }
});
test('零命中地点退出近邻查询，保留地区总篇数和作者等权分母', () => {
  profiles.prepare(false, 0);
  const sites = people.flatMap((p, i) => [i, Number(p.region === '浙江'), i * 100, 0]);
  const lone = research.words.indexOf('孤雁');
  research.send(sites);
  const all = research.call('regions', lone);
  assert.equal(all[2] + all[7], 6442);
  assert.equal(people[research.call('nearest', 1, 2)[0]].name, '刘过');
  const stats = research.call('regionalTerms', 1, 0, 0);
  assert.equal(stats[0], 331);
  assert.equal(stats[1], 331 / 910);
  const equal = research.call('regionalTerms', 1, 0, 1);
  assert.ok(Math.abs(equal[1] - 0.33012512) < 1e-7);
  research.send(sites.slice(0, 4));
  research.call('regions', lone);
  assert.equal(research.call('nearest', 0, 0)[0], -1);
});
test('《花间集》相思与春水不直接共现，借鸳鸯回到两组独立证据', () => {
  const g = research.slots[0].prepare(0, 1, false, false);
  const [x, y, z] = ['相思', '鸳鸯', '春水'].map((w) => research.words.indexOf(w));
  assert.ok(!g.top(x, 159).some((e) => e.term === z));
  g.prepare(0, 2, false, false);
  const path = g.route(x, z, true);
  assert.deepEqual(path.nodes, [x, y, z]);
  assert.ok(Math.abs(path.cost - 39.5) < 1e-10);
  assert.equal(g.top(x, 159).find((e) => e.term === y).n, 3);
  assert.equal(g.top(y, 159).find((e) => e.term === z).n, 2);
});
