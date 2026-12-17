class TimeView {
  name = '意象流变';
  term = 0;
  mode = 0;
  pair = [0, 1];
  focus = 0;
  pause() {
    clearInterval(this.timer);
    this.timer = null;
    if ($('#playEras')) $('#playEras').textContent = '▷ 逐期播放';
  }
  step(index) {
    const sequence = this.mode ? [2, 3] : eras;
    this.focus = index === 0 ? 0 : 1;
    this.pair = index === 0 ? [sequence[0], sequence[1]] : [sequence[index - 1], sequence[index]];
    this.omit = false;
    $('#omit').checked = false;
    this.draw();
  }
  chronicle() {
    const sequence = this.mode ? [2, 3] : eras;
    const counts = db.call('history', this.term, +this.omit, +!this.mode);
    const data = sequence.map((v, i) => {
      const pos = (this.mode ? i + 1 : i) * 2,
        total = counts[pos],
        hits = counts[pos + 1];
      return { v, total, hits, pct: total ? hits / total : 0 };
    });
    const max = Math.max(0.01, ...data.map((x) => x.pct));
    const points = data.map((d, i) => [((i + 0.5) * 1000) / data.length, 64 - (54 * d.pct) / max]);
    const line =
      'M' +
      points[0] +
      points
        .slice(1)
        .map(([x, y], i) => {
          const [px, py] = points[i],
            mid = (x + px) / 2;
          return ` C${mid} ${py} ${mid} ${y} ${x} ${y}`;
        })
        .join('');
    const previous = this.previous;
    this.previous = { points, line };
    const options = (which) =>
      `<select aria-label="${which ? '右' : '左'}侧选集" id="era${which}">${sequence.map((v) => `<option value="${v}" ${this.pair[which] === v ? 'selected' : ''}>${samples[v]}</option>`).join('')}</select>`;
    const current = $('#playEras')?.textContent || '▷ 逐期播放';
    $('#chronicle').innerHTML = `<div class="nocturne">${scenery}
      <div class="bar"><h2>「${words[this.term]}」入诗　<span>作品覆盖率</span></h2>
      ${this.mode ? '' : `<button id="playEras">${current}</button>`}</div>
      <div class="eras" style="--length:${data.length}">
      <svg viewBox="0 0 1000 68" preserveAspectRatio="none"><defs><linearGradient id="jadeWash" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#eecf89" stop-opacity=".32"/><stop offset="1" stop-color="#f0cc7c" stop-opacity="0"/></linearGradient></defs>
      <path fill="url(#jadeWash)" d="${line} V68 H${points[0][0]}Z"/><path d="${line}" fill="none" stroke="#f2d398" stroke-width="2" vector-effect="non-scaling-stroke" pathLength="1" class="inkLine"/></svg>
      ${data.map(({ v, hits, total }, i) => `<button data-era="${i}" aria-pressed="${v === this.pair[this.focus]}" style="--at:${points[i][1]}px"><b>${this.mode ? ['北宋', '南宋'][i] : periods[i]}</b><small>${samples[v]}</small><i></i><strong>${ratio(hits, total)}</strong><small>${format(hits)} / ${format(total)} 篇</small></button>`).join('')}
      </div><div class="eraNote">${this.mode ? '按作者生卒分组，跨越 1127 年者不入样本。' : '点一盏灯，读当时诗句　·　横轴按时代等距排列，元曲含剧曲片段，清代仅纳兰性德。'}${this.omit ? '　已移除各组最高产具名作者。' : ''}</div></div>
      <div id="leaf" aria-live="polite"></div>`;
    if (
      previous?.points.length === points.length &&
      previous.line !== line &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const timing = { duration: 720, easing: 'cubic-bezier(.3,.05,.25,1)' };
      $$('.eras button i').forEach((lamp, i) => {
        const diff = previous.points[i][1] - points[i][1];
        lamp.animate(
          [
            { top: `calc(52.5px + ${((points[i][1] + diff) * 90) / 68}px)` },
            { top: `calc(52.5px + ${(points[i][1] * 90) / 68}px)` },
          ],
          timing,
        );
      });
      const stroke = $('.eras svg .inkLine');
      stroke.classList.remove('inkLine');
      stroke.animate(
        [previous.line, line].map((d) => ({ d: 'path("' + d + '")' })),
        timing,
      );
      $('.eras svg path:first-of-type').animate([{ opacity: 0 }, { opacity: 1 }], timing);
    }
    $('#samplePair').innerHTML = options(0) + ' 对读 ' + options(1);
    $$('[data-era]').forEach(
      (b) =>
        (b.onclick = () => {
          this.pause();
          this.step(+b.dataset.era);
        }),
    );
    for (const i of [0, 1])
      $('#era' + i).onchange = (e) => {
        this.pause();
        this.focus = i;
        const v = +e.target.value;
        if (this.pair[1 - i] === v) this.pair.reverse();
        else this.pair[i] = v;
        this.omit = false;
        $('#omit').checked = false;
        this.draw();
      };
    if (!this.mode)
      $('#playEras').onclick = () => {
        if (this.timer) {
          this.pause();
          return;
        }
        let i = 0;
        $('#playEras').textContent = 'Ⅱ 暂停';
        this.step(i);
        this.timer = setInterval(() => {
          this.step(++i);
          if (i === eras.length - 1) this.pause();
        }, 3400);
      };
  }
  leaf(index = 0) {
    const side = this.focus,
      graph = db.slots[side],
      ids = graph.evidence(this.term),
      key = words[this.term];
    const node = $('#leaf');
    const v = this.pair[side];
    const era = this.mode ? (v === 2 ? '北宋' : '南宋') : periods[eras.indexOf(v)];
    if (!ids.length) {
      node.innerHTML = `<div class="note">${samples[v]}没有检出「${key}」，可选择另一时期或更换意象。</div>`;
      return;
    }
    const preferred = [
      '月明花满枝',
      '杨柳岸、晓风残月',
      '杨柳岸、晓风残月',
      '月',
      '月出皎兮',
      '秦时明月汉时关',
      '空载月明归',
      '月似当时',
    ];
    const hint = key === '月' ? preferred[v] : null;
    if (!index && hint)
      index =
        1 +
        Math.max(
          0,
          ids.findIndex((d) => db.docs[d].paragraphs.some((t) => t.includes(hint))),
        );
    index = (((index || 1) - 1 + ids.length) % ids.length) + 1;
    const id = ids[index - 1],
      w = db.docs[id],
      lines = w.paragraphs.filter((t) => t.includes(key));
    let line = lines.find((t) => hint && t.includes(hint)) || lines[0];
    if (line.length > 42) {
      const start = Math.max(0, line.indexOf(key) - 16);
      line = (start ? '…' : '') + line.slice(start, start + 36) + (line.length > start + 36 ? '…' : '');
    }
    node.innerHTML = `<span class="eraSeal">${era}</span><button id="readLeaf"><span>${highlight(line, [key])}</span><small>${escapeHTML(w.author)}　《${escapeHTML(w.title || w.rhythmic)}》　读全篇 ↗</small></button>
    <div class="turns"><button id="turnLeaf" ${ids.length < 2 ? 'disabled' : ''}>换一首 ↻</button><button id="toWeb">看意象关系 →</button></div>`;
    $('#readLeaf').onclick = () => {
      this.pause();
      readDoc(id, [key]);
    };
    $('#turnLeaf').onclick = () => {
      this.pause();
      this.leaf(index + 1);
    };
    $('#toWeb').onclick = () => {
      this.pause();
      Object.assign(pages.network, {
        term: this.term,
        sample: v,
        other: this.pair[1 - side],
        omit: this.omit,
        same: this.window,
        minimum: this.minimum,
      });
      location.hash = 'network';
    };
  }
  minimum = 2;
  window = 0;
  omit = false;
  k = 8;
  render() {
    this.pause();
    $('#desk').innerHTML =
      hero(
        this.name,
        '对读',
        `<form id="search">${icon('search')}<input aria-label="研究词条" list="vocabulary" id="query" maxlength="12" autocomplete="off" value="${words[this.term]}"><datalist id="vocabulary">${words.map((w) => '<option>' + w + '</option>').join('')}</datalist><button id="submit">探寻</button></form>`,
      ) +
      `<main class="wrap"><div class="panel strip"><div class="picks">${['月', '相思', '残月', '落花', '春水', '酒', '梦', '故乡'].map((w) => `<button data-w="${words.indexOf(w)}" class="${w === words[this.term] ? 'picked' : ''}">${w}</button>`).join('')}</div>
      ${select('period', ['六集对读 · 先秦至清', '作者分期 · 北宋与南宋'], this.mode, '比较范围')}</div>
      <section class="panel" id="chronicle"></section><div id="samplePair" class="controls"></div><div class="layout"><section class="panel chart">
      <div class="bar"><h2>${icon('time')}<span id="takeaway"></span></h2><div class="controls">
      ${select('window', ['同篇', '同段'], this.window, '共现窗口')}
      ${select(
        'support',
        [1, 2, 5, 10, 20].map((n) => '共现 ≥ ' + n + ' 篇'),
        [1, 2, 5, 10, 20].indexOf(this.minimum),
        '支持门槛',
      )}
      ${select('k', ['前 5', '前 8', '前 10'], [5, 8, 10].indexOf(this.k), '前 K 名')}
      </div></div>
      <div id="comparison"></div>
      <div class="tail"><label id="omitLabel"><input type="checkbox" id="omit" ${this.omit ? 'checked' : ''}> 移除各组最高产具名作者</label><button id="save">导出对照表 ↓</button></div></section>
      <section id="proof" class="panel"></section></div></main>`;
    $('#query').onfocus = (e) => e.target.select();
    $('#query').oninput = (e) => {
      e.target.setCustomValidity('');
      $('#vocabulary').replaceChildren(
        ...db.suggest(e.target.value.trim()).map((w) => new Option(w, w)),
      );
    };
    $('#search').onsubmit = (e) => {
      e.preventDefault();
      const i = words.indexOf($('#query').value.trim());
      if (i < 0) {
        $('#query').setCustomValidity('请从 159 个词条中选择，任意字句可用「跨集检索」');
        $('#query').reportValidity();
        return;
      }
      this.term = i;
      this.render();
    };
    $$('[data-w]').forEach(
      (b) =>
        (b.onclick = () => {
          this.term = +b.dataset.w;
          this.render();
        }),
    );
    for (const id of ['period', 'window', 'support', 'omit', 'k'])
      $('#' + id).onchange = () => {
        this.pause();
        if (id === 'period') {
          this.mode = +$('#period').value;
          this.pair = this.mode ? [2, 3] : [0, 1];
          $('#omit').checked = false;
        }
        this.window = +$('#window').value;
        this.minimum = [1, 2, 5, 10, 20][$('#support').value];
        this.k = [5, 8, 10][$('#k').value];
        this.omit = $('#omit').checked;
        this.draw();
      };
    $('#save').onclick = () => this.export();
    this.draw();
  }
  draw() {
    const v = this.term;
    $('#omitLabel').hidden = this.pair.some((v) => v > 3);
    this.chronicle();
    const list = (this.list = db.slots.map((g, i) =>
      g.prepare(this.pair[i], this.minimum, this.window, this.omit).top(v, this.k),
    ));
    this.leaf();
    const leaders = list.map((l) => (l[0] ? words[l[0].term] : '无达标词'));
    $('#takeaway').textContent =
      leaders[0] === leaders[1]
        ? list[0].length
          ? '两榜首位都是「' + leaders[0] + '」'
          : '两组均无达标关联，试试降低门槛'
        : '关联首位　' + leaders.join(' → ');
    const common = list[0].filter((e) => list[1].some((x) => x.term === e.term)).map((e) => e.term);
    const summary = db.slots.map(
      (g, i) =>
        `<button data-set="${i}"><strong>${samples[g.sample]}</strong><span>覆盖 ${format(g.size(v))} / ${format(g.total)} 篇</span><b>${ratio(g.size(v), g.total)}</b>${this.omit ? `<small>已移除 ${db.authors[g.excluded]}</small>` : ''}</button>`,
    );
    const side = (i) =>
      !list[i].length
        ? empty('无达标关联')
        : list[i]
            .map(
              (
                e,
                j,
              ) => `<button class="neighbor" data-side="${i}" data-j="${j}" data-id="${e.term}" title="共现 ${e.n} 篇，点击查看证据">
    <small>${String(j + 1).padStart(2, '0')}</small><strong>${words[e.term]}</strong><span>${e.weight.toFixed(3)}</span><i class="${common.includes(e.term) ? 'shared' : ''}"></i></button>`,
            )
            .join('');
    const curves = list.map((arr, i) =>
      arr
        .map((e, j) => {
          const y = ((j + 0.5) * 400) / this.k;
          return `<path pathLength="1" class="inkLine" data-line="${e.term}" d="M 0 ${y} C 100 ${y} 110 200 210 200" stroke-width="${1 + 10 * e.weight}" />`;
        })
        .join(''),
    );
    const missing = (i) =>
      list[i]
        .filter((e) => !common.includes(e.term))
        .map((e) => words[e.term])
        .join('、') || '无';
    $('#comparison').innerHTML = `<div class="pair">${summary.join('')}</div>
    <div class="fan" style="--k:${this.k}">
    <div class="flank">${side(0)}</div>
    <div class="flow"><svg viewBox="0 0 420 400" preserveAspectRatio="none"><g>${curves[0]}</g><g transform="translate(420 0) scale(-1 1)">${curves[1]}</g></svg>
    <div class="orb ${words[v].length > 2 ? 'long' : ''}">${words[v]}</div></div>
    <div class="flank">${side(1)}</div>
    </div>
    <div class="changes"><span class="dot"></span>共同入榜 ${common.length} 词　<span>仅左榜　${missing(0)}</span><span>仅右榜　${missing(1)}</span></div>
    <div class="note">按关联分降序排列，点击词语核对共现原文。未入榜的词仍可能出现。</div>`;
    $$('[data-set]').forEach((b) => (b.onclick = () => this.proof(+b.dataset.set)));
    $$('.neighbor').forEach((b) => {
      const id = b.dataset.id;
      b.onmouseenter = () =>
        $$('[data-line="' + id + '"], [data-id="' + id + '"]').forEach((n) => n.classList.add('lit'));
      b.onmouseleave = () => $$('.lit').forEach((n) => n.classList.remove('lit'));
      b.onclick = () => this.proof(+b.dataset.side, +b.dataset.j);
    });
    this.proof(this.focus, 0, false);
  }
  proof(i, j, scroll = true) {
    const e = this.list[i][j],
      g = db.slots[i],
      ids = g.evidence(this.term, e?.id);
    const keys = e ? [words[this.term], words[e.term]] : [words[this.term]];
    $$('.neighbor').forEach((b) =>
      b.classList.toggle('active', i === +b.dataset.side && j === +b.dataset.j),
    );
    $('#proof').innerHTML =
      `<div class="bar"><h2>${icon('book')}原文证据</h2><small>${samples[g.sample]}</small></div>
    <div class="summary"><strong>${keys.join(' × ')}</strong>${e ? `有效共现 ${format(e.n)} 篇　并集 ${format(e.union)} 篇<br>关联分　${e.n} ÷ ${e.union} ≈ ${e.weight.toFixed(4)}` : '覆盖 ' + ids.length + ' 篇 · 点击上方另一组切换'}</div>
    <div class="records"></div>`;
    excerpts($('#proof .records'), ids, keys);
    if (scroll) this.pause();
    if (scroll && innerWidth < 901) $('#proof').scrollIntoView({ behavior: 'smooth' });
  }
  export() {
    const rows = [
      [
        '样本',
        '查询词',
        '窗口',
        '最低支持',
        '剔除作者',
        '总篇数',
        '覆盖篇数',
        '排名',
        '邻居',
        '有效共现',
        '并集',
        '关联分',
        '作品编号',
      ],
    ];
    this.list.forEach((list, i) => {
      const g = db.slots[i],
        head = [
          samples[g.sample],
          words[this.term],
          this.window ? '同段' : '同篇',
          this.minimum,
          db.authors[g.excluded] || '',
          g.total,
          g.size(this.term),
        ];
      if (!list.length) rows.push([...head, '无邻居']);
      list.forEach((e, j) => {
        const ids = g.evidence(this.term, e.id).map((x) => db.docs[x].id);
        // 分列输出，避免电子表格的单元格字符上限截断高频词的证据。
        const cells = [];
        for (let offset = 0; offset < ids.length; offset += 1500)
          cells.push(ids.slice(offset, offset + 1500).join(' '));
        rows.push([...head, j + 1, words[e.term], e.n, e.union, e.weight, ...cells]);
      });
    });
    const width = Math.max(...rows.map((row) => row.length));
    while (rows[0].length < width) rows[0].push('作品编号续' + (rows[0].length - 12));
    for (const row of rows) while (row.length < width) row.push('');
    download('意象流变-' + words[this.term], rows);
  }
}
pages.time = new TimeView();
