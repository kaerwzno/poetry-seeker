// Compare the same pair against two C++ graphs; never infer a third co-occurrence from a triangle.
class Network {
  name = '意象织网';
  sample = 0;
  other = 1;
  term = 0;
  omit = false;
  same = false;
  minimum = 2;
  guide =
    guide +
    `<h3>四　读一张局部网络</h3><p>实线连接中心词和关联分最高的十个邻居，弧线从邻居间选出最强的六条边。边越粗，关联分越高。节点按排名交错放置。每条边独立查原文，三条边可以来自三篇作品。对照栏在两组中查同一对词，即使未进入前十也计算。最低篇数只控制画图。</p>`;
  render() {
    const { term: t, sample: s, other: o } = this;
    if (s > 3 || o > 3) this.omit = false;
    const [g] = db.slots.map((graph, i) => graph.prepare(i ? o : s, 1, this.same, this.omit));
    const neighbors = g
      .top(t, words.length)
      .filter((e) => e.n >= this.minimum)
      .slice(0, 10);
    const ids = neighbors.map((e) => e.term);
    const chords = ids
      .flatMap((v, j) =>
        g
          .top(v, words.length)
          .filter((e) => e.n >= this.minimum && ids.indexOf(e.term) > j)
          .map((e) => ({ ...e, from: v })),
      )
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 6);
    this.edges = [...neighbors.map((e) => ({ ...e, from: t })), ...chords];
    const order = ids.filter((_, i) => !(i % 2)).concat(ids.filter((_, i) => i % 2).reverse());
    const points = new Map([[t, [360, 230]]]);
    order.forEach((v, i) => {
      const angle = ((i + 0.5) * 2 * Math.PI) / order.length - Math.PI / 2;
      points.set(v, [360 + 279 * Math.cos(angle), 230 + 184 * Math.sin(angle)]);
    });
    const wires = this.edges
      .map((e, i) => {
        const [x, y] = points.get(e.from),
          [u, v] = points.get(e.term);
        const d = `M${x} ${y} ${e.from === t ? 'L' : 'Q' + ((x + u) * 0.33 + 122) + ' ' + ((y + v) * 0.33 + 78) + ' '}${u} ${v}`;
        return `<g class="wire ${e.from === t ? 'spokeNet' : 'chord'}" data-edge="${i}" tabindex="0" role="button" aria-label="${words[e.from]}与${words[e.term]}"><title>${words[e.from]} × ${words[e.term]} · ${e.n} 篇</title><path d="${d}" stroke="transparent" stroke-width="15"/><path pathLength="1" class="inkLine" d="${d}" stroke-width="${1 + e.weight * 15}"/></g>`;
      })
      .join('');
    const circles = [...points]
      .map(([v, [x, y]]) => {
        const r = v === t ? 50 : 27 + neighbors.find((e) => e.term === v).weight * 25;
        return `<g transform="translate(${x} ${y})" class="bead ${v === t ? 'axis' : ''}" data-bead="${v}" tabindex="0" role="button"><title>${words[v]} · ${g.size(v)} 篇</title><circle r="${r + 5}" fill="none" stroke="#e1c991" opacity=".56"/><circle r="${r}"/><text y="1" font-size="${v === t ? 33 : words[v].length > 2 ? 17 : 22}">${words[v]}</text></g>`;
      })
      .join('');
    $('#desk').innerHTML =
      hero(
        this.name,
        '关系',
        `<div class="duet">${select('webTerm', words, t, '中心词')} 在 ${select('sourceGroup', samples, s, '主选集')}</div>`,
      ) +
      `<main class="wrap"><div class="panel strip"><strong>与 ${select('otherGroup', samples, o, '对照选集')} 对照 <button id="invert">⇄ 互换</button></strong><div class="controls">${select('spanKind', ['同篇', '同段'], +this.same, '窗口')}${select(
        'gate',
        [1, 2, 5, 10, 20].map((x) => '共现 ≥ ' + x + ' 篇'),
        [1, 2, 5, 10, 20].indexOf(this.minimum),
        '支持',
      )}${this.omit ? '<button id="restore">恢复已移除作者</button>' : ''}</div></div>
  <div class="layout"><section class="panel mesh"><div class="bar"><h2>${samples[s]} · ${words[t]}与谁相伴？</h2><small>实线连中心　金弧连邻居</small></div>
  <div class="sky">${scenery}<svg viewBox="0 0 720 460" class="webGraph"><ellipse cx="360" cy="230" rx="279" ry="184" fill="none" stroke="#d4c495" stroke-dasharray="2 7"/>${wires}${circles}</svg></div>
  <div class="note">${ids.length ? '点词看它与中心词的原句，点金色弧线查两位邻居的组合。' : '没有达到门槛的组合，试试降低篇数或换一个词。'}</div>
  <div class="knots">${chords.map((e, j) => `<button data-edge="${ids.length + j}">${words[e.from]} · ${words[e.term]}</button>`).join('')}</div></section>
  <section class="panel" id="proof"></section></div>
  <div class="lablane"><div><h2>两个词从未同篇，能否找到一首接一首的阅读路线？</h2><p>每条边都能打开作品。最短路只帮你挑选串读顺序，并不能证明两个词的意思相近。</p></div><a id="bridgeRead" href="#lab">串读「相思」和「春水」 →</a></div></main>`;
    for (const [id, key] of [
      ['webTerm', 'term'],
      ['sourceGroup', 'sample'],
      ['otherGroup', 'other'],
      ['spanKind', 'same'],
      ['gate', 'minimum'],
    ]) {
      const el = $('#' + id);
      if (key === 'sample' || key === 'other') el.options[key === 'sample' ? o : s].disabled = true;
      el.onchange = () => {
        this[key] = key === 'minimum' ? [1, 2, 5, 10, 20][el.value] : +el.value;
        this.render();
      };
    }
    $('#invert').onclick = () => {
      [this.sample, this.other] = [o, s];
      this.render();
    };
    if ($('#restore'))
      $('#restore').onclick = () => {
        this.omit = false;
        this.render();
      };
    $$('[data-edge],[data-bead]').forEach((el) => {
      el.onclick = () =>
        this.inspect(
          el.hasAttribute('data-bead') ? ids.indexOf(+el.dataset.bead) : +el.dataset.edge,
          0,
          true,
        );
      el.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          el.onclick();
        }
      };
    });
    $('#bridgeRead').onclick = () =>
      Object.assign(pages.lab, {
        mode: 0,
        a: words.indexOf('相思'),
        b: words.indexOf('春水'),
        sample: 0,
        threshold: 1,
      });
    this.inspect(ids.length ? 0 : -1, 0, false);
  }
  inspect(i, side, scroll) {
    const e = this.edges[i],
      a = e?.from ?? this.term,
      b = e?.term;
    const edges = db.slots.map((g) => (e ? g.top(a, words.length).find((x) => x.term === b) : null));
    const keys = e ? [words[a], words[b]] : [words[a]];
    const g = db.slots[side],
      ids = e && !edges[side] ? [] : g.evidence(a, edges[side]?.id);
    $$('[data-edge]').forEach((n) => n.classList.toggle('chosen', +n.dataset.edge === i));
    $$('[data-bead]').forEach((n) =>
      n.classList.toggle('chosen', +n.dataset.bead === b || +n.dataset.bead === a),
    );
    $('#proof').innerHTML =
      `<div class="bar"><h2>${keys.join(' × ')}</h2>${e ? `<button id="recenter">以「${words[b]}」为中心 ↗</button>` : ''}</div>
   <div class="measure">${db.slots.map((x, j) => `<button data-measure="${j}" class="${j === side ? 'active' : ''}"><small>${samples[x.sample]}</small><strong>${e ? (edges[j]?.weight.toFixed(4) ?? '—') : ratio(x.size(a), x.total)}</strong><small>${e ? (edges[j] ? edges[j].n + ' / ' + edges[j].union : '无有效共现') : x.size(a) + ' 篇'}</small></button>`).join('')}</div>
   <div class="note">${e ? '有效共现篇数 ÷ 并集篇数' : '含词篇数 ÷ 总篇数'}，点击切换出处</div><div class="records"></div>`;
    excerpts($('#proof .records'), ids, keys);
    $$('[data-measure]').forEach((n) => (n.onclick = () => this.inspect(i, +n.dataset.measure, false)));
    if (e)
      $('#recenter').onclick = () => {
        this.term = b;
        this.render();
        $('.mesh').scrollIntoView({ block: 'nearest' });
      };
    if (scroll && innerWidth < 901) $('#proof').scrollIntoView({ block: 'start' });
  }
}
pages.network = new Network();
