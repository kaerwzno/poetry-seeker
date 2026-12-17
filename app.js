const $ = (s) => document.querySelector(s);
const iconPaths = {
  graph:
    'M5 8l6 4 7-6M11 12l6 6M11 12l-5 6 M5 5a2 2 0 1 0 .01 0M18 3a2 2 0 1 0 .01 0M17 16a2 2 0 1 0 .01 0M6 16a2 2 0 1 0 .01 0M11 9a3 3 0 1 0 .01 0',
  path: 'M8 6h8a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h8M5 3a3 3 0 1 0 .01 0M19 15a3 3 0 1 0 .01 0',
  compare: 'M3 5h7v14H3zM14 5h7v14h-7zM6.5 8v5M17.5 8v5',
  library: 'M4 4v16M8 4v16M12 5v15M16 4l5 15',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  search: 'M10.5 3a7.5 7.5 0 1 0 .01 0M16 16l5 5',
  cloud: 'M6 18a4.5 4.5 0 0 1-.6-9A6.5 6.5 0 0 1 18 10a4 4 0 1 1 .4 8H10a2 2 0 1 1 2-2',
  rank: 'M4 20v-8h3v8zM10 20V4h3v16zM16 20V8h3v12z',
  scroll:
    'M6 3h13v14M6 3a3 3 0 0 0-3 3v2h4M7 20V5a2 2 0 0 0-2-2M7 19a2 2 0 0 0 2 2h10a3 3 0 0 0 3-3v-1H11v2a2 2 0 0 1-2 2M11 8h4M11 12h4',
  expand: 'M3 9V4h5M16 4h5v5M3 15v5h5M16 20h5v-5',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  reset: 'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  right: 'M9 6l6 6-6 6',
  close: 'M5 5l14 14M19 5 5 19',
  user: 'M12 3a4 4 0 1 0 .01 0M4 21a8 7 0 1 1 16 0',
  sliders: 'M4 7h5m4 0h7M4 17h9m4 0h3M11 5a2 2 0 1 0 .01 0M15 15a2 2 0 1 0 .01 0',
  down: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
};
const icon = (key) =>
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="' + iconPaths[key] + '"/></svg>';
document.querySelectorAll('[data-icon]').forEach((el) => (el.outerHTML = icon(el.dataset.icon)));
const escapeHTML = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const pages = { graph: '共现图谱', path: '关联路径', compare: '词人对读', library: '词作典藏' };
const authors = [...new Set(corpus.map((p) => p.author))];
const volumes = '一二三四五六七八九十';
const options = (names, current) =>
  names
    .map((name) => '<option ' + (name === current ? 'selected' : '') + '>' + name + '</option>')
    .join('');
$('#author').innerHTML = '<option value="">全部词人</option>' + options(authors);
const app = $('#app'),
  dialog = $('#detail'),
  query = $('#query');
const index = new SuffixIndex(corpus);
const repeated = index.repeated();
let page = 'graph',
  author = '',
  word = '相思',
  target = '春水',
  pair = null,
  limit = 5,
  lengthFilter = 0;
let compareAuthors = ['温庭筠', '韦庄'],
  libraryQuery = '',
  libraryPage = 0;
let ids,
  terms,
  graph,
  zoom = 1,
  view = [0, 0],
  evidenceIDs = [];
const hits = (w) => index.search(w).filter((h) => ids.has(h.id));
const countWorks = (list) => new Set(list.map((h) => h.id)).size;
const title = (type, text) => '<h2>' + icon(type) + text + '</h2>';
const btn = (action, label, symbol) =>
  '<button class="tool" data-action="' +
  action +
  '" title="' +
  label +
  '" aria-label="' +
  label +
  '">' +
  icon(symbol) +
  '</button>';
const empty = (msg) => '<div class="empty">' + msg + '</div>';
const badge = (n) => '卷' + volumes[corpus[n].volume - 1];
function rebuild() {
  ids = new Set(corpus.map((_, i) => i).filter((i) => !author || corpus[i].author === author));
  terms = new Map();
  for (const [key, list] of repeated) {
    const selected = author ? list.filter((h) => ids.has(h.id)) : list;
    if (countWorks(selected) >= limit) terms.set(key, selected);
  }
  const nodes = new Map(terms);
  for (const w of page === 'path' ? [word, target] : [word]) nodes.set(w, hits(w));
  graph = new Graph(nodes);
}

function cloud() {
  const list = [...terms]
    .filter(([w]) => !lengthFilter || w.length === lengthFilter)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 32);
  const add = pair || [word];
  for (const w of add) if (!list.some(([s]) => s === w) && hits(w).length) list.unshift([w, hits(w)]);
  list.sort((a, b) => b[1].length - a[1].length);
  // 沿椭圆螺线寻找第一个不碰撞的矩形，保留词频与字号的单调关系。
  const maxHits = list[0]?.[1].length;
  list.sort(([a], [b]) => Number(add.includes(b)) - Number(add.includes(a)));
  const boxes = [],
    pieces = [];
  for (const [key, arr] of list) {
    const size = Math.min(280 / key.length, 14 + 32 * Math.pow(arr.length / maxHits, 1.15));
    const w = key.length * size + 10,
      h = size + 7;
    for (let n = 0; n < 4200; n++) {
      const r = 2.5 * Math.sqrt(n),
        x = 150 + 1.38 * r * Math.cos(0.17 * n),
        y = 113 + r * Math.sin(0.17 * n);
      if (x < w / 2 || x > 300 - w / 2 || y < h / 2 || y > 226 - h / 2) continue;
      if (boxes.some((b) => Math.abs(b.x - x) < (b.w + w) / 2 && Math.abs(b.y - y) < (b.h + h) / 2))
        continue;
      boxes.push({ x, y, w, h });
      const color = add.includes(key)
        ? '#b74730'
        : ['#205950', '#89633f', '#618478', '#384b45', '#77897c'][boxes.length % 5];
      pieces.push(
        `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" data-word="${key}" tabindex="0" role="button"><title>${key} · ${arr.length} 次</title>${key}</text>`,
      );
      break;
    }
  }
  return `<section class="panel cloud"><div class="bar">${title('cloud', '高频词云')}<select aria-label="词云字数" id="length">${[0, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${lengthFilter === n ? 'selected' : ''}>${n ? n + ' 字' : '全部字数'}</option>`).join('')}</select></div>
    ${pieces.length ? `<svg class="words" viewBox="0 0 300 226">${pieces.join('')}</svg>` : empty('暂无满足条件的词语')}
    </section>`;
}

function ranks() {
  const links = graph.neighbors(word);
  return `<section class="panel ranks"><div class="bar">${title('rank', '关联排行')}<small>Jaccard</small></div>
    <div class="ranking">${
      links
        .slice(0, 10)
        .map(
          ([key, e], i) =>
            `<button data-edge="${word} ${key}" class="${pair?.includes(key) ? 'picked' : ''}"><em>${String(i + 1).padStart(2, '0')}</em><strong>${key}</strong><span><b style="width:${(100 * e.weight) / links[0][1].weight}%"></b></span>${e.weight.toFixed(3)}</button>`,
        )
        .join('') || empty('暂无关联词')
    }</div></section>`;
}

const slots = [
  [300, 245, 45],
  [173, 151, 33],
  [426, 318, 32],
  [304, 89, 31],
  [153, 295, 31],
  [449, 163, 32],
  [273, 393, 30],
  [76, 221, 28],
  [512, 240, 29],
  [392, 68, 25],
  [77, 337, 26],
  [380, 418, 24],
  [78, 99, 25],
  [523, 361, 26],
  [210, 58, 23],
  [180, 425, 24],
  [535, 108, 24],
  [231, 218, 21],
  [355, 162, 22],
  [350, 332, 23],
  [217, 332, 21],
  [390, 229, 22],
  [112, 410, 22],
  [468, 430, 22],
  [54, 161, 19],
  [463, 54, 20],
];
function threshold() {
  return `<label title="候选短语至少出现于几首作品">${icon('sliders')}<select aria-label="最低作品数" id="limit">${[1, 2, 3, 5, 10].map((n) => `<option value="${n}" ${limit === n ? 'selected' : ''}>≥ ${n} 首</option>`).join('')}</select></label>`;
}
function network() {
  const neighbors = graph.neighbors(word);
  const keys = [word, ...neighbors.slice(0, slots.length - 1).map(([k]) => k)];
  const edges = [],
    nodes = [];
  keys.forEach((key, i) => {
    const [x, y, r] = slots[i];
    const freq = graph.docs.get(key)?.size || 0;
    const type = i ? (freq >= 12 ? 'deep' : freq >= 7 ? 'jade' : 'gold') : 'core';
    const selected = pair?.includes(key);
    const font = Math.min(i ? 16 : 23, (r * 1.76) / key.length);
    nodes.push(`<g class="node ${type} ${selected ? 'chosen' : ''}" data-word="${key}" role="button" tabindex="0" transform="translate(${x} ${y})">
      <title>${key} · ${freq} 首</title>
      ${!i || selected ? `<circle class="halo" r="${r + 6}"/>` : ''}
      <circle r="${r}"/><text font-size="${font}">${key}</text></g>`);
    for (let j = 0; j < i; j++) {
      const other = keys[j],
        e = graph.adj.get(key)?.get(other);
      if (!e) continue;
      const active = selected && pair.includes(other);
      const [a, b] = slots[j];
      const path = `M${a},${b} Q${(a + x) / 2 + (y - b) * 0.075},${(b + y) / 2 + (a - x) * 0.075} ${x},${y}`;
      edges.push(
        `<g class="link ${active ? 'active' : j === 0 ? 'spoke' : ''}" data-edge="${other} ${key}"><title>${other} × ${key} · ${e.ids.length} 首 · ${e.weight.toFixed(3)}</title><path stroke-width="${0.65 + e.weight * 7}" d="${path}"/><path stroke="transparent" stroke-width="10" d="${path}"/></g>`,
      );
    }
  });
  return `<section class="panel network"><div class="bar">${title('graph', '共现网络')}
  <div class="controls">${threshold()}${btn('expand', '切换全屏', 'expand')}</div></div>
  <div class="stage">${graph.adj.has(word) ? `<svg class="net" viewBox="0 0 600 490"><g id="viewport">${edges.reverse().join('')}${nodes.join('')}</g></svg>` : empty('当前语料未找到这个词，请更换词语或词人。')}
  ${neighbors.length === 0 && graph.adj.has(word) ? '<small class="isolated">没有邻居，试试降低作品数门槛</small>' : ''}
  <div class="zoom">${btn('plus', '放大', 'plus')}${btn('minus', '缩小', 'minus')}${btn('reset', '还原视图', 'reset')}</div></div>
  <div class="legend"><span>中心词</span><span>≥ 12 首</span><span>7–11 首</span><span>≤ 6 首</span></div>
  <div class="hint">点击节点探索词语 · 点击连线查看共现原文</div></section>`;
}

function highlight(s, keys) {
  const mask = Array(s.length).fill(0);
  keys.forEach((key, k) => {
    if (!key) return;
    for (let i = s.indexOf(key); i !== -1; i = s.indexOf(key, i + 1))
      mask.fill(k + 1, i, i + key.length);
  });
  let html = '';
  for (let i = 0; i < s.length;) {
    let end = i + 1;
    while (end < s.length && mask[end] === mask[i]) end++;
    const part = escapeHTML(s.slice(i, end));
    html += mask[i] ? `<mark class="m${mask[i]}">${part}</mark>` : part;
    i = end;
  }
  return html;
}
function record(id, keys) {
  const p = corpus[id];
  return `<button class="record" data-id="${id}"><span class="poemtitle">${p.title}${icon('right')}</span><small>${p.author} <i></i> ${badge(id)}</small><span class="excerpt">${p.paragraphs
    .filter((s) => keys.some((w) => s.includes(w)))
    .map((s) => highlight(s, keys))
    .join('<br>')}</span></button>`;
}
function evidence() {
  const e = pair && graph.adj.get(pair[0]).get(pair[1]);
  const list = hits(word);
  evidenceIDs = [...(e ? e.ids : new Set(list.map((h) => h.id)))].sort((a, b) => a - b);
  const count = evidenceIDs.length;
  const lift = e ? (count * ids.size) / graph.docs.get(pair[0]).size / graph.docs.get(pair[1]).size : 0;
  return `<section class="panel evidence"><div class="bar">${title('scroll', '原文溯源')}${e ? btn('unpair', '返回中心词', 'close') : '<div class="controls"><button data-action="trace">查找过程</button>' + btn('export', '导出出处 CSV', 'down') + '</div>'}</div>
  <div class="summary">${e ? `<strong>${pair.join(' × ')}</strong><div>共现 <b>${count}</b> 首 · Jaccard ${e.weight.toFixed(3)} · 提升度 ${lift.toFixed(2)}</div>` : `<strong>${escapeHTML(word)}</strong><div>出现 <b>${list.length}</b> 次　涉及 <b>${count}</b> 首</div>`}</div>
  <div class="records">${evidenceIDs.map((id) => record(id, pair || [word])).join('') || empty('暂无出处')}</div>
  ${count ? `<button class="more" data-action="${e ? 'export' : 'all'}">${e ? '导出共现出处 CSV' : '查看全部 ' + count + ' 首'} ${icon(e ? 'down' : 'right')}</button>` : ''}</section>`;
}
function paths() {
  function route(weighted) {
    const result = graph.path(word, target, weighted);
    const heading = weighted ? 'Dijkstra · 最小代价' : 'BFS · 最少跳数';
    if (!result) return title('path', heading) + empty('没有可达路径，请核对词语或降低门槛。');
    const { nodes, visited } = result;
    let cost = 0,
      steps = '';
    nodes.slice(1).forEach((v, i) => {
      const u = nodes[i],
        e = graph.adj.get(u).get(v);
      cost += 1 / e.weight;
      steps += `<button data-edge="${u} ${v}" class="step ${pair?.join(' ') === u + ' ' + v ? 'picked' : ''}"><strong>${u} → ${v}</strong>共现 ${e.ids.length} 首　J = ${e.weight.toFixed(3)}　代价 ${(1 / e.weight).toFixed(2)} ${icon('right')}</button>`;
    });
    return (
      title('path', heading) +
      `<p>${nodes.length - 1} 跳　累计代价 ${cost.toFixed(2)}　访问 ${visited} 个节点</p>${steps || '起点与终点相同'}`
    );
  }
  return `<div class="two"><section class="panel routes"><div class="bar">${title('path', '关联路径')}<div class="controls">作品门槛 ${threshold()}</div></div>
    <form id="route"><input aria-label="起点" required value="${escapeHTML(word)}"> → <input aria-label="终点" required value="${escapeHTML(target)}"><button>查找路径</button></form>
    <p>${graph.adj.size} 个顶点 · ${[...graph.adj.values()].reduce((n, v) => n + v.size, 0) / 2} 条边 · 代价 = 1 / Jaccard。点击任一步查看共同原文。</p>
    <article>${route(false)}</article><article>${route(true)}</article>
  </section>${evidence()}</div>`;
}
function comparison() {
  const columns = compareAuthors.map((a, i) => {
    const total = corpus.filter((p) => p.author === a).length;
    const list = index.search(word).filter((h) => corpus[h.id].author === a);
    const docs = [...new Set(list.map((h) => h.id))].sort((a, b) => a - b);
    const pct = ((100 * docs.length) / total).toFixed(1);
    return `<section class="panel side"><div class="bar"><select aria-label="词人 ${i + 1}" data-side="${i}">${options(authors, a)}</select>收录 ${total} 首</div>
    <p>“${escapeHTML(word)}”出现 ${list.length} 次，见于 ${docs.length} 首　<b>${pct}%</b></p>
    <div class="meter"><div style="width:${pct}%"></div></div><div class="records">${docs.map((id) => record(id, [word])).join('') || empty('未检出此词')}</div></section>`;
  });
  return (
    '<div class="columns">' +
    columns.join('') +
    '</div><p>占比 = 含此词的作品数 ÷ 该词人收录作品数。样本量有限，请结合语境解读。</p>'
  );
}
function library() {
  const list = [...ids].filter((i) =>
    [corpus[i].author, corpus[i].title, corpus[i].rhythmic, ...corpus[i].paragraphs].some((s) =>
      s.includes(libraryQuery),
    ),
  );
  const n = 12,
    last = Math.max(0, Math.ceil(list.length / n) - 1);
  libraryPage = Math.min(libraryPage, last);
  return `<section class="panel library"><div class="bar">${title('library', '词作典藏 · ' + list.length + ' 首')}<div><button data-action="prev" ${libraryPage ? '' : 'disabled'}>上一页</button>　${libraryPage + 1} / ${last + 1}　<button data-action="next" ${libraryPage === last ? 'disabled' : ''}>下一页</button></div></div>
  <div class="shelf">${
    list
      .slice(libraryPage * n, (libraryPage + 1) * n)
      .map(
        (i) =>
          `<button data-id="${i}"><small>${badge(i)}　${corpus[i].author}</small><h3>${highlight(corpus[i].title, [libraryQuery])}</h3>${highlight(corpus[i].paragraphs.find((s) => libraryQuery && s.includes(libraryQuery)) || corpus[i].paragraphs[0], [libraryQuery])}</button>`,
      )
      .join('') || empty('未找到作品')
  }</div></section>`;
}

function render() {
  const expanded = !!$('.expanded');
  $('#nav').innerHTML = Object.entries(pages)
    .map(
      ([key, name]) =>
        `<button data-page="${key}" class="${key === page ? 'current' : ''}">${icon(key)}${name}</button>`,
    )
    .join('');
  $('#stats').innerHTML =
    `<span>${icon('book')}10 卷</span><span>${icon('user')} ${author && page !== 'compare' ? author : authors.length + ' 位词人'}</span><span>${icon('scroll')}${page === 'compare' ? corpus.length : ids.size} 首词作</span>`;
  $('.author').hidden = page === 'compare';
  query.placeholder =
    page === 'library'
      ? '检索篇名、词人、词牌或原文'
      : page === 'path'
        ? '输入起点词语'
        : '输入词语，探寻诗词中的关联';
  query.value = page === 'library' ? libraryQuery : word;
  app.innerHTML =
    page === 'graph'
      ? '<div class="dashboard"><aside>' +
        cloud() +
        ranks() +
        '</aside>' +
        network() +
        evidence() +
        '</div>'
      : page === 'path'
        ? paths()
        : page === 'compare'
          ? comparison()
          : library();
  if (expanded && !pair) $('.network')?.classList.add('expanded');
  transform();
}
function refresh() {
  pair = null;
  zoom = 1;
  view = [0, 0];
  rebuild();
  render();
}
function show(content) {
  dialog.innerHTML = btn('close', '关闭', 'close') + content;
  dialog.showModal();
  dialog.scrollTop = 0;
}
function read(id) {
  const p = corpus[id];
  const keys = page === 'library' ? [libraryQuery] : pair || [word];
  show(`<div class="reading"><h2>${p.title}</h2><p>${p.author} · ${badge(id)} 第 ${p.row} 篇</p>
    ${p.paragraphs.map((s, i) => `<div><small>${i + 1}</small>${highlight(s, keys)}</div>`).join('')}
    <hr><small>篇内关联词 · 点击探索</small><p>${
      [...(page === 'compare' ? repeated : terms)]
        .filter(([w, h]) => h.some((v) => v.id === id) && (page !== 'compare' || countWorks(h) >= 5))
        .map(([w]) => `<button data-word="${w}">${w}</button>`)
        .join('') || '当前门槛下暂无候选'
    }</p></div>`);
}
function traceSearch() {
  const trace = [];
  const [lo, hi] = index.range(word, trace);
  let step = 0;
  show(`<div class="trace"><h2>后缀数组 · 查找过程</h2>
    <p>全卷 ${index.sa.length} 个后缀按字典序排列。二分查找“${escapeHTML(word)}”的左右边界，共比较 ${trace.length} 次，命中区间 [${lo}, ${hi})，共 ${hi - lo} 处。词人筛选在命中后执行。</p>
    <div id="iteration"></div>
    <div class="bar"><button id="back">← 上一步</button><button id="forward">下一步 →</button></div>
    <h3>命中区间与相邻后缀</h3>
    <p>下标从 0 开始。LCP 是当前后缀与上一行后缀的最长公共前缀长度。点击一行核对原文。</p>
    <div class="traceRow"><b>下标</b><b>LCP</b><b>后缀</b><b>词人</b></div>
    ${index.sa
      .slice(Math.max(0, lo - 1), hi + 1)
      .map((i, j) => {
        const h = index.positions[i],
          k = j + Math.max(0, lo - 1);
        return `<button class="traceRow ${k >= lo && k < hi ? 'match' : ''}" data-id="${h.id}"><span>${k}</span><span>${index.lcp[k]}</span><span>${highlight(h.line.slice(h.offset), [word])}</span>${corpus[h.id].author}</button>`;
      })
      .join('')}</div>`);
  function advance() {
    const { upper, lo, hi, mid, s } = trace[step];
    const left = s < word || (s === word && upper);
    $('#iteration').innerHTML = `第 ${step + 1} / ${trace.length} 步 · 查找${upper ? '右' : '左'}边界<br>
      当前区间 [${lo}, ${hi})，中点 ${mid}<br>
      “${s}” ${s === word ? '=' : s < word ? '&lt;' : '&gt;'} “${escapeHTML(word)}” → ${left ? '下界移至 ' + (mid + 1) : '上界移至 ' + mid}`;
    $('#back').disabled = !step;
    $('#forward').disabled = step === trace.length - 1;
  }
  $('#back').onclick = () => {
    step--;
    advance();
  };
  $('#forward').onclick = () => {
    step++;
    advance();
  };
  advance();
}
function guide() {
  show(`<div class="guide"><h2>研读指南</h2>
  <h3>一　从一个词读起</h3><p>输入“帘”或“相思”，点击词云或圆点切换中心词。词云字号表示出现次数，字数筛选仅作用于词云。作者切换后默认门槛为 1 首。图谱可拖动，点击线或排行查看共同出处。点开原文可读全篇，下载按钮导出具体位置。</p>
  <h3>二　查找与建图</h3><p>十卷按标点断句，得到 ${index.positions.length} 个汉字位置。广义后缀数组与 LCP 找出 ${repeated.size} 个重复的 2–6 字片段。片段可能重叠，未必成词。正文按原字精确匹配。</p>
  <p>当前保留至少见于 ${limit} 首的 ${terms.size} 个片段，另纳入查到的检索词。图中展示中心与 Jaccard 前 ${slots.length - 1} 个邻居及它们之间的边。颜色表示涉及作品数，线越粗表示关联越强。每首只贡献一次共现。</p>
  <h3>三　量化与核对</h3><p>Jaccard = 同含两词的作品数 / 至少含一词的作品数。提升度 = 实际共现数 / 独立假设下期望共现数，后者为两词各自的作品数之积除以样本总数。小样本可能产生偏高值，不能据此推断因果或象征。</p>
  <p>尝试在全卷、门槛 5 首时比较“相思 → 春水”。BFS 按层遍历，Dijkstra 用最小堆优先扩展累计代价最低的点。两者都查完整筛选图。再到词人对读，比较温庭筠与韦庄。</p>
  <small>语料来自 chinese-poetry《花间集》，据整理本收录，非校勘定本。</small></div>`);
}
function exportCSV() {
  const rows = [['词语', '卷', '篇', '词人', '标题', '段', '段内起始字位(含标点)', '原句']];
  const selected = new Set(evidenceIDs);
  for (const w of pair || [word])
    for (const h of hits(w)) {
      if (!selected.has(h.id)) continue;
      const p = corpus[h.id];
      rows.push([w, p.volume, p.row, p.author, p.title, h.part + 1, h.start + h.offset + 1, h.line]);
    }
  const csv = rows
    .map((row) => row.map((s) => '"' + String(s).replaceAll('"', '""') + '"').join(','))
    .join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv' }));
  a.download = '花间集-出处.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function transform() {
  $('#viewport')?.setAttribute(
    'transform',
    `translate(${300 + view[0]} ${245 + view[1]}) scale(${zoom}) translate(-300 -245)`,
  );
}
let drag,
  moved = false;
app.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.net')) return;
  moved = false;
  drag = [e.clientX, e.clientY, ...view];
});
window.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag[0],
    dy = e.clientY - drag[1];
  if (Math.hypot(dx, dy) < 4 && !moved) return;
  moved = true;
  const scale = $('.net').getScreenCTM().a;
  view = [drag[2] + dx / scale, drag[3] + dy / scale];
  transform();
});
window.addEventListener('pointerup', () => {
  drag = null;
  setTimeout(() => (moved = false), 0);
});
window.addEventListener('pointercancel', () => {
  drag = null;
  moved = false;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches('[data-word][tabindex]'))
    e.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  if (e.key === 'Escape') $('.expanded')?.classList.remove('expanded');
});
document.addEventListener('click', (e) => {
  if (moved) return;
  const el = e.target.closest('button,[data-edge],[data-word]');
  if (!el) return;
  const d = el.dataset;
  if (d.page) {
    page = d.page;
    refresh();
    return;
  }
  if (d.word) {
    dialog.close();
    if (page === 'compare') {
      author = '';
      $('#author').value = '';
      limit = 5;
    }
    word = d.word;
    page = 'graph';
    refresh();
    return;
  }
  if (d.edge) {
    pair = d.edge.split(' ');
    render();
  }
  if (d.id !== undefined) read(+d.id);
  switch (d.action) {
    case 'close':
      dialog.close();
      break;
    case 'guide':
      guide();
      break;
    case 'trace':
      traceSearch();
      break;
    case 'export':
      exportCSV();
      break;
    case 'all':
      show(
        '<h2>' +
          escapeHTML(word) +
          ' · 全部出处</h2>' +
          evidenceIDs.map((i) => record(i, [word])).join(''),
      );
      break;
    case 'unpair':
      pair = null;
      render();
      break;
    case 'expand':
      $('.network').classList.toggle('expanded');
      break;
    case 'plus':
      zoom = Math.min(3, zoom * 1.25);
      transform();
      break;
    case 'minus':
      zoom = Math.max(0.5, zoom / 1.25);
      transform();
      break;
    case 'reset':
      zoom = 1;
      view = [0, 0];
      transform();
      break;
    case 'prev':
      libraryPage--;
      render();
      break;
    case 'next':
      libraryPage++;
      render();
      break;
  }
  if (matchMedia('(max-width: 900px)').matches && d.edge)
    $('.evidence').scrollIntoView({ behavior: 'smooth' });
});
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.id === 'author') {
    if (page === 'library') libraryQuery = query.value.trim();
    else word = query.value.trim() || word;
    author = el.value;
    limit = author ? 1 : 5;
    libraryPage = 0;
    refresh();
  }
  if (el.id === 'limit') {
    if (page === 'path') {
      word = $('#route input').value.trim() || word;
      target = $('#route input:last-of-type').value.trim() || target;
    }
    limit = +el.value;
    refresh();
  }
  if (el.id === 'length') {
    lengthFilter = +el.value;
    render();
  }
  if (el.dataset.side) {
    compareAuthors[+el.dataset.side] = el.value;
    render();
  }
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.id === 'route') {
    const [a, b] = [...e.target.querySelectorAll('input')].map((i) => i.value.trim());
    if (a && b) {
      word = a;
      target = b;
    }
  } else if (page === 'library') {
    libraryQuery = query.value.trim();
    libraryPage = 0;
  } else word = query.value.trim() || '相思';
  refresh();
});
refresh();
