class Lab {
  name = '算法工坊';
  mode = 0;
  a = 100;
  b = 0;
  sample = 0;
  threshold = 1;
  phrase = '相思';
  guide = `<h3>实验一 · 图</h3><p>用 159 词构图。DFS 从未访问过的非空顶点开始，栈耗尽后得到一个连通分量。BFS 用队列按跳数扩展；Dijkstra 用手写二叉堆取出累计代价最小的点，每步代价为关联分的倒数。题中的“路径”是串读线索。</p>
 <h3>实验二 · 文本</h3><p>《花间集》按标点断句。倍增排序构建后缀数组，LCP 为相邻后缀的公共前缀长度。相同前缀形成连续区间。两次二分分别定位左右边界。KMP 在失配后利用前缀表回退。比较次数会随输入变化。</p>
 <p>这些算法均由当前页面中的 C++17 WebAssembly 模块执行，原始索引的构建基准见仓库 S1 验收记录。</p>`;
  render() {
    $('#desk').innerHTML =
      hero(
        this.name,
        '实验',
        `<div class="duet">${this.mode ? `<form id="search">${icon('search')}<input id="query" aria-label="查找内容" autocomplete="off" maxlength="32" value="${escapeHTML(this.phrase)}" required><button id="submit">查找</button></form>` : `${select('from', words, this.a, '起点词')} → ${select('to', words, this.b, '终点词')}`}</div>`,
      ) +
      `<main class="wrap"><div class="strip panel"><div class="switches"><button data-lab="0" class="${this.mode ? '' : 'picked'}">图与最短路径</button><button data-lab="1" class="${this.mode ? 'picked' : ''}">字符串查找</button></div>
    ${
      this.mode
        ? '<small>花间集 · C++17 / WebAssembly</small>'
        : `<div class="controls">${select('sample', samples, this.sample, '语料组')}${select(
            'minimum',
            [1, 2, 5, 10, 20].map((n) => '共现 ≥ ' + n + ' 篇'),
            this.threshold,
            '支持篇数',
          )}</div>`
    }</div>
   <div class="layout"><section class="panel experiments"></section><section id="proof" class="panel"></section></div></main>`;
    $$('[data-lab]').forEach(
      (el) =>
        (el.onclick = () => {
          this.mode = +el.dataset.lab;
          this.render();
        }),
    );
    if (this.mode) {
      this.text ??= new TextLab(db);
      $('#query').oninput = (e) => e.target.setCustomValidity('');
      $('#search').onsubmit = (e) => {
        e.preventDefault();
        const phrase = $('#query').value.trim();
        if (!/^\p{Script=Han}+$/u.test(phrase)) {
          $('#query').setCustomValidity('请输入连续汉字');
          $('#query').reportValidity();
          return;
        }
        this.phrase = phrase;
        this.lookup();
      };
      this.lookup();
    } else {
      for (const id of ['from', 'to', 'sample', 'minimum'])
        $('#' + id).onchange = () => {
          this.a = +$('#from').value;
          this.b = +$('#to').value;
          this.sample = +$('#sample').value;
          this.threshold = +$('#minimum').value;
          this.paths();
        };
      this.paths();
    }
  }
  proof(ids, keys, summary) {
    $('#proof').innerHTML =
      `<div class="bar"><h2>${icon('book')}原文证据</h2><small>${ids.length} 篇</small></div><div class="summary"><strong>${keys.join(' × ')}</strong>${summary}</div><div class="records"></div>`;
    excerpts($('#proof .records'), ids, keys);
  }
  paths() {
    const g = db.slots[0].prepare(this.sample, [1, 2, 5, 10, 20][this.threshold], false, false);
    const { a, b } = this,
      steps = [];
    const vertexCount = words.filter((_, i) => g.size(i)).length;
    const route = (weighted) => {
      const { visited, nodes } = g.route(a, b, weighted);
      let cost = 0;
      const chain = nodes
        .slice(1)
        .map((t, j) => {
          const x = nodes[j],
            edge = g.top(x, words.length).find((e) => e.term === t);
          const id = steps.push({ x, edge }) - 1;
          cost += 1 / edge.weight;
          return `<button class="step" data-proof="${id}"><strong>${words[x]} → ${words[t]}</strong>共现 ${edge.n} 篇　分数 ${edge.weight.toFixed(3)}　代价 ${(1 / edge.weight).toFixed(2)} ›</button>`;
        })
        .join('');
      return `<article><h2>${weighted ? 'Dijkstra · 最小代价' : 'BFS · 最少跳数'}</h2>${!nodes.length ? empty('当前图中不可达，请检查词条或调低支持篇数') : `<p>${nodes.length - 1} 跳　累计代价 ${cost.toFixed(2)}　访问 ${visited} 个顶点</p>${chain || '起终点相同'}`}</article>`;
    };
    $('.experiments').innerHTML =
      `<div class="bar"><h2>${icon('lab')}图的连通性</h2><small>同篇 · 非重叠</small></div>
   <div class="metrics3">${[vertexCount + ' 个顶点', format(g.edges) + ' 条边', g.components + ' 个连通分量'].map((t) => '<b>' + t + '</b>').join('')}</div>
   <p>DFS 标记含词顶点的连通分量，含孤立点。每步代价为关联分的倒数。点击边查看支持这一跳的作品。</p>
   ${route(false)}${route(true)}`;
    const ranked = db
      .call('centrality', 0)
      .map((score, t) => ({ score, t }))
      .filter((r) => r.score > 0)
      .sort((x, y) => y.score - x.score)
      .slice(0, 6);
    $('.experiments').insertAdjacentHTML(
      'beforeend',
      `<article><h2>桥梁意象 · 中介中心性</h2>
   <p>按最少跳数统计经过此词的路径份额，等长路线平分贡献。按不含该词的所有端点对归一化。点词名查看原文。</p>
   <div class="bridges">${ranked.map(({ score, t }) => `<button data-bridge="${t}"><strong>${words[t]}</strong><span>${score.toFixed(4)}</span><small>度 ${g.degree(t)}</small></button>`).join('') || '没有中间节点'}</div></article>`,
    );
    $$('[data-bridge]').forEach(
      (el) =>
        (el.onclick = () => {
          const t = +el.dataset.bridge;
          $$('[data-proof]').forEach((b) => b.classList.remove('picked'));
          this.proof(g.evidence(t), [words[t]], '邻接词数 ' + g.degree(t) + ' · 该词全部出处');
          $('#proof').scrollIntoView({ block: 'nearest' });
        }),
    );
    const inspect = (id) => {
      const { x, edge } = steps[id];
      $$('[data-proof]').forEach((el) => el.classList.toggle('picked', +el.dataset.proof === id));
      this.proof(
        g.evidence(x, edge.id),
        [words[x], words[edge.term]],
        `关联分 = ${edge.n} ÷ ${edge.union} ≈ ${edge.weight.toFixed(4)}`,
      );
    };
    $$('[data-proof]').forEach((el) => (el.onclick = () => inspect(+el.dataset.proof)));
    if (steps.length) inspect(0);
    else this.proof(g.evidence(a), [words[a]], '起点词的原文');
  }
  lookup() {
    const { sa, repeated } = this.text;
    const { lo, hi, brute, bc, kmp, kc, trace } = this.text.search(this.phrase);
    const rows = sa.slice(lo, hi);
    const ids = [...new Set(rows.map((r) => r.id))].sort((a, b) => a - b);
    this.proof(ids, [this.phrase], `${hi - lo} 处 · 后缀区间 [${lo}, ${hi})`);
    $('.experiments').innerHTML =
      `<div class="bar"><h2>三种算法 · 同一份原文</h2><small>${format(sa.length)} 个后缀</small></div>
   <div class="metrics3"><b>朴素匹配 · ${brute} 次<small>${format(bc)} 次字符比较</small></b><b>KMP · ${kmp} 次<small>${format(kc)} 次字符比较</small></b><b>后缀数组 · ${hi - lo} 次<small>${trace.length} 次前缀比较</small></b></div>
   <p>扫描次数含句界标记，未计前缀表与索引构建。一次前缀比较可能读取多个字。</p>
   <div id="iteration"></div><div class="pages"><button id="back">← 上一步</button><button id="forward">下一步 →</button></div>
   <h3>相邻后缀 · LCP</h3><p>按公共前缀发现 ${format(repeated)} 个重复片段（2–6 字）。下表展示命中区间附近最多 7 行，绿色为命中。</p>
   <div class="traceRow"><b>下标</b><b>LCP</b><b>后缀</b><b>作者</b></div>
   ${sa
     .slice(Math.max(0, lo - 1), Math.min(hi + 1, lo + 6))
     .map((r, i) => {
       const k = Math.max(0, lo - 1) + i;
       return `<button class="traceRow ${k >= lo && k < hi ? 'match' : ''}" data-hit="${r.id}"><span>${k}</span><span>${r.lcp}</span><span>${highlight(r.text, [this.phrase])}</span><span>${escapeHTML(db.docs[r.id].author)}</span></button>`;
     })
     .join('')}`;
    let pos = 0;
    const draw = () => {
      const [upper, start, end, mid, cmp] = trace[pos];
      $('#iteration').innerHTML =
        `第 ${pos + 1} / ${trace.length} 步　·　查找${upper ? '右' : '左'}边界<br>区间 [${start}, ${end})，中点 ${mid}<br>“${sa[mid].text.slice(0, this.phrase.length)}” ${['&lt;', '=', '&gt;'][cmp + 1]} “${escapeHTML(this.phrase)}”　→　${cmp < 0 || (!cmp && upper) ? '下界移至 ' + (mid + 1) : '上界移至 ' + mid}`;
      $('#back').disabled = !pos;
      $('#forward').disabled = pos === trace.length - 1;
    };
    $('#back').onclick = () => {
      --pos;
      draw();
    };
    $('#forward').onclick = () => {
      ++pos;
      draw();
    };
    draw();
    $$('[data-hit]').forEach((b) => (b.onclick = () => readDoc(+b.dataset.hit, [this.phrase])));
  }
}
pages.lab = new Lab();
