// 用同一对端点观察作品数门槛对图与路径的影响。
require('../corpus.js');
const { SuffixIndex, Graph } = require('../engine.js');
const index = new SuffixIndex(corpus);
const repeated = index.repeated();
const [start = '相思', end = '春水'] = process.argv.slice(2);
const rows = [];
for (const threshold of [1, 2, 3, 5, 10]) {
  const terms = new Map(
    [...repeated].filter(([, hits]) => new Set(hits.map((h) => h.id)).size >= threshold),
  );
  for (const w of [start, end]) terms.set(w, index.search(w));
  const g = new Graph(terms);
  const bfs = g.path(start, end),
    weighted = g.path(start, end, true);
  rows.push({
    门槛: threshold,
    顶点: g.adj.size,
    边: [...g.adj.values()].reduce((n, v) => n + v.size, 0) / 2,
    BFS: bfs?.nodes.join(' → ') ?? '不可达',
    Dijkstra: weighted?.nodes.join(' → ') ?? '不可达',
    代价: weighted?.distance.toFixed(2) ?? '—',
  });
}
console.table(rows);
