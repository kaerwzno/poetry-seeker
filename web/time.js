class TimeView {
  name = '意象流变';
  term = 0;
  mode = 0;
  minimum = 2;
  window = 0;
  omit = false;
  k = 8;
  render() {
    $('#desk').innerHTML =
      hero(
        this.name,
        '对读',
        `<form id="search">${icon('search')}<input aria-label="研究词条" list="vocabulary" id="query" maxlength="12" autocomplete="off" value="${words[this.term]}"><datalist id="vocabulary">${words.map((w) => '<option>' + w + '</option>').join('')}</datalist><button id="submit">探寻</button></form>`,
      ) +
      `<main class="wrap"><div class="panel strip"><div class="picks">${['月', '相思', '残月', '落花', '春水', '酒', '梦', '故乡'].map((w) => `<button data-w="${words.indexOf(w)}" class="${w === words[this.term] ? 'picked' : ''}">${w}</button>`).join('')}</div>
      ${select('period', ['选集对读 · 花间与宋词', '作者分期 · 北宋与南宋'], this.mode, '比较范围')}</div>
      <div class="layout"><section class="panel chart">
      <div class="bar"><h2>${icon('time')}关联词对照</h2><div class="controls">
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
      <div class="tail"><label><input type="checkbox" id="omit" ${this.omit ? 'checked' : ''}> 移除各组最高产具名作者</label><button id="save">导出对照表 ↓</button></div></section>
      <section id="proof" class="panel"></section></div><section class="panel" id="timeline"></section></main>`;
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
        this.mode = +$('#period').value;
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
    const counts = db.call('history', v, +this.omit);
    $('#timeline').innerHTML =
      `<div class="bar"><h2>${icon('time')}三组样本中的「${words[v]}」</h2><small>字面覆盖率 · 未推断作品年份${this.omit ? ' · 已剔除每组首位作者' : ''}</small></div>
      <div class="timeline">${[0, 2, 3]
        .map((g, i) => {
          const n = counts[2 * i],
            h = counts[2 * i + 1];
          return `<div><b>${samples[g]}</b><strong>${ratio(h, n)}</strong><small>${h} / ${n} 篇</small><i style="width:${ratio(h, n)}"></i></div>`;
        })
        .join('')}</div>`;

    const list = (this.list = db.slots.map((g, i) =>
      g.prepare(this.mode * 2 + i, this.minimum, this.window, this.omit).top(v, this.k),
    ));
    const common = list[0].filter((e) => list[1].some((x) => x.term === e.term)).map((e) => e.term);
    const summary = db.slots.map(
      (g, i) =>
        `<button data-set="${i}"><strong>${samples[g.sample]}</strong><span>覆盖 ${format(g.size(v))} / ${format(g.total)} 篇</span><b>${ratio(g.size(v), g.total)}</b>${this.omit ? `<small>已移除 ${db.authors[g.excluded]}</small>` : ''}</button>`,
    );
    const side = (i) =>
      list[i]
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
          return `<path data-line="${e.term}" d="M 0 ${y} C 100 ${y} 110 200 210 200" stroke-width="${1 + 10 * e.weight}" />`;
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
    this.proof(list[0].length ? 0 : 1, 0, false);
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
