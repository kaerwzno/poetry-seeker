const model = new PortraitModel(db);
const names = people.map((p) => p.name);
const relations = [
  ['苏轼', '辛弃疾', '并称', '辛弃疾', '与苏轼并称为“苏辛”'],
  ['苏轼', '晁补之', '词学', '晁补之', '词学东坡，豪爽中有沉郁之致'],
  ['苏轼', '秦观', '赏识', '秦观', '文辞为苏轼所赏识，是“苏门四学士”之一'],
  ['苏轼', '黄庭坚', '知遇', '黄庭坚', '早年受知于苏轼，与张耒、晁补之、秦观并称“苏门四学士”'],
  ['苏轼', '张耒', '门人', '张耒', '“苏门四学士”之一'],
  ['辛弃疾', '刘过', '仿效', '刘过', '词效稼轩，抒发抗金救国之志'],
  ['晏殊', '晏几道', '父子', '晏几道', '晏殊第七子，能文善词，与其父齐名'],
  ['吴文英', '周密', '并称', '周密', '与吴文英并称“二窗”'],
  ['陆游', '刘过', '交游', '刘过', '流落江湖间，与陆游、辛弃疾、陈亮交往'],
  ['陈亮', '刘过', '交游', '刘过', '流落江湖间，与陆游、辛弃疾、陈亮交往'],
];
const groupsPalette = [
  '#246456',
  '#b4673f',
  '#497795',
  '#a24b56',
  '#8b7847',
  '#637849',
  '#84577f',
  '#47615f',
];
function authorInfo(i) {
  const p = people[i];
  modal(`<div class="guide"><h2>${p.name} · ${p.region}${p.city}</h2><p>${escapeHTML(p.bio)}</p>
 <small>chinese-poetry · 宋词 / author.song.json · 《${p.name}》条摘录<br>今地为籍贯近似定位，生卒以所引资料为准。</small></div>`);
}
class Lineage {
  name = '诗脉相承';
  a = 0;
  b = 1;
  idf = 1;
  cap = 0;
  groups = 4;
  balanced = 1;
  tree = false;
  guide = `<h3>文本和生平分开看</h3><p>选取有小传和籍贯线索的 36 位宋词作者，剔除同文异署篇。每人用 159 维词条覆盖率表示。词表重叠会重复反映部分信号。余弦相似度只度量这些用词特征，不能认定师承。</p>
 <h3>共用词与贡献</h3><p>可对每维乘 1 + ln((1 + 样本总篇数) / (1 + 命中篇数))，降低通用词的相对权重。单位化后每一维相乘即该词贡献，所有贡献之和为余弦值。条长为作者篇内覆盖率。可按源顺序等距抽取每人最多 50 篇，检验排名稳定性。</p>
 <h3>关系树</h3><p>按相似度从高到低处理作者对，用并查集避免环路，留下 35 条边。可仅切最弱边，也可按距离乘分支人数之积切边。颜色区分连通分量，圆周顺序按原树的深度优先遍历排列，无时间含义。引文摘自 chinese-poetry 的宋词作者小传。</p>`;
  render() {
    const { a, b } = this;
    model.prepare(this.idf, this.cap ? 50 : 0);
    const { similarity, rows } = model.compare(a, b);
    const order = names
      .map((_, i) => i)
      .filter((i) => i !== a)
      .sort((i, j) => similarity[j] - similarity[i]);
    const quote = relations.find(([x, y]) => [x, y].includes(names[a]) && [x, y].includes(names[b]));
    const options = names.map((n, i) => n + ' · ' + model.sizes[i] + ' 篇');
    const grid = rows
      .slice(0, 8)
      .map(
        (r) => `<button class="balance" data-term="${r.t}">
   <span>${ratio(r.x, model.sizes[a])}</span><i><b style="width:${ratio(r.x, model.sizes[a])}"></b></i>
   <strong>${words[r.t]}</strong><i><b style="width:${ratio(r.y, model.sizes[b])}"></b></i><span>${ratio(r.y, model.sizes[b])}</span><small>+${r.share.toFixed(3)}</small></button>`,
      )
      .join('');
    $('#desk').innerHTML =
      hero(
        this.name,
        '词人',
        `<div class="duet">${select('left', options, a, '第一位作者')} <button id="swap" aria-label="交换作者">⇄</button> ${select('right', options, b, '第二位作者')}</div>`,
      ) +
      `<main class="wrap"><div class="strip panel"><div class="switches"><button id="contrast" class="${this.tree ? '' : 'picked'}">双人对读</button><button id="tree" class="${this.tree ? 'picked' : ''}">风格关系树</button></div>
   <div class="controls">${select('idf', ['作品覆盖率', '覆盖率 × IDF'], this.idf, '向量权重')}${select('cap', ['全部样本', '每人至多 50 篇'], this.cap, '抽样')}</div></div>
   <div class="layout"><section class="panel chart"><div class="bar"><h2>${icon('lineage')}${this.tree ? '词人风格关系树' : '共用词贡献 · 前八'}</h2>
   ${
     this.tree
       ? select(
           'groups',
           [1, 2, 3, 4, 5, 6, 7, 8].map((g) => g + ' 组'),
           this.groups - 1,
           '分组数',
         )
       : '<div class="similarity">余弦相似度　<b>' + similarity[b].toFixed(4) + '</b></div>'
   }</div>
   ${
     this.tree
       ? this.ring()
       : `<div class="duoHead"><button data-bio="${a}">${names[a]} · ${model.sizes[a]} 篇 ↗</button><button data-bio="${b}">${names[b]} · ${model.sizes[b]} 篇 ↗</button></div>
   <div class="duoInsight">${rows.length ? `两人共同用词中，「${words[rows[0].t]}」贡献最大。<br>${names[b]} 在 ${names[a]} 的 35 位对照词人中排第 ${order.indexOf(b) + 1}。` : '当前样本没有共同词条'}</div>
   <div class="bars">${grid || empty('未发现共同词条')}</div>
   <div class="note">条长表示各自的作品覆盖率，末列为相似度贡献。点词条逐篇对读。</div>`
   }
   <div class="citation"><b>${quote ? quote[2] + '　·　小传摘录' : '文献线索'}</b>
   ${quote ? `「${quote[4]}」　<small>《${quote[3]}》条</small>` : '此组合暂无收录的文献关系，文本相似度不能用来推定师承。'}
   ${Math.min(model.sizes[a], model.sizes[b]) < 30 ? '<p>至少一位作者不足 30 篇，请谨慎解读。</p>' : ''}</div></section>
   <aside><section class="panel"><div class="bar"><h2>${names[a]} · 相似近邻</h2><small>共 ${order.length} 人可比较</small></div>
   <div class="near">${order
     .slice(0, 6)
     .map(
       (i, j) =>
         `<button data-peer="${i}"><small>0${j + 1}</small><strong>${names[i]}</strong><span>${similarity[i].toFixed(4)}</span></button>`,
     )
     .join('')}</div>
   <div class="note">${names[b]} 在此排名中位列第 ${order.indexOf(b) + 1}</div></section>
   <section class="panel"><div class="bar"><h2>${icon('book')}文献关系</h2><button id="robust">抽样前后对照 ↗</button></div>
   <div class="relations">${relations.map(([x, y, type], i) => `<button data-rel="${i}"><small>${type}</small>${x} · ${y}</button>`).join('')}</div></section></aside>
   </div><section id="parallel"></section></main>`;
    $('#right').options[a].disabled = true;
    $('#left').options[b].disabled = true;
    const bind = (id, field, inc = 0) =>
      ($('#' + id).onchange = (e) => {
        this.stop();
        this[field] = +e.target.value + inc;
        this.render();
      });
    bind('left', 'a');
    bind('right', 'b');
    bind('idf', 'idf');
    bind('cap', 'cap');
    if (this.tree) this.bindTree();
    if (this.tree) bind('groups', 'groups', 1);
    $('#robust').onclick = () => {
      this.stop();
      this.stability();
    };
    $('#swap').onclick = () => {
      this.a = b;
      this.b = a;
      this.render();
    };
    for (const id of ['tree', 'contrast'])
      $('#' + id).onclick = () => {
        this.tree = id === 'tree';
        this.render();
      };
    $$('[data-peer]').forEach(
      (el) =>
        (el.onclick = () => {
          const i = +el.dataset.peer;
          if (i === this.a) authorInfo(i);
          else {
            this.b = i;
            this.render();
          }
        }),
    );
    $$('[data-rel]').forEach(
      (el) =>
        (el.onclick = () => {
          const [x, y] = relations[el.dataset.rel];
          this.a = names.indexOf(x);
          this.b = names.indexOf(y);
          this.stop();
          this.tree = false;
          this.render();
        }),
    );
    $$('[data-bio]').forEach((el) => (el.onclick = () => authorInfo(+el.dataset.bio)));
    $$('[data-term]').forEach((el) => (el.onclick = () => this.read(+el.dataset.term, true)));
    if (rows.length) this.read(rows[0].t, false);
  }
  stability() {
    // 同一权重下比较两批作品，每次按当前样本重新计算 IDF。
    const pairs = relations.map(([x, y, type]) => [names.indexOf(x), names.indexOf(y), type]);
    const index = pairs.findIndex(([a, b]) => a === this.a && b === this.b);
    const tag = index < 0 ? '当前' : pairs.splice(index, 1)[0][2];
    pairs.unshift([this.a, this.b, tag]);
    const evaluate = (cap) => {
      model.prepare(this.idf, cap);
      return pairs.map(([a, b]) => {
        const { similarity } = model.compare(a, b);
        const rank = similarity.reduce(
          (n, s, i) => n + Number(i !== a && (s > similarity[b] || (s === similarity[b] && i < b))),
          1,
        );
        return { rank, score: similarity[b] };
      });
    };
    const all = evaluate(0),
      limited = evaluate(50);
    model.prepare(this.idf, this.cap ? 50 : 0);
    const cell = ({ rank, score }) =>
      `<span><b>第 ${rank} 名</b><small>${score.toFixed(4)}</small></span>`;
    modal(`<div class="guide"><h2>换一批作品，还相似吗？</h2>
      <p>以左侧词人为参照，看右侧词人在其余 35 人中的名次及余弦值。下方列出全部十组小传关系。点一行对读原词。</p>
      <div class="audit"><div><span>参照人 · 对照人</span><span>全部作品</span><span>至多 50 篇</span></div>
      ${pairs.map(([a, b, type], i) => `<button data-pair="${i}"><span>${names[a]} · ${names[b]}<small>${type}</small></span>${cell(all[i])}${cell(limited[i])}</button>`).join('')}</div>
      <p>${this.idf ? '覆盖率乘以按各批作品重算的 IDF' : '仅用作品覆盖率'}。每位作者按原始顺序等距取样，不足 50 篇则全取。一次抽样只能检验结果对该设定是否敏感。并称、交游和仿效的含义各异，请回到小传辨读。</p></div>`);
    $$('[data-pair]').forEach(
      (el) =>
        (el.onclick = () => {
          [this.a, this.b] = pairs[+el.dataset.pair];
          this.stop();
          this.tree = false;
          $('#modal').close();
          this.render();
        }),
    );
  }
  read(term, scroll) {
    $('#parallel').innerHTML =
      `<div class="columns">${[this.a, this.b].map((i, j) => `<section class="panel"><div class="bar"><h2>${names[i]} · ${words[term]}</h2><small>${model.evidence(i, term).length} 篇</small></div><div class="records" id="text${j}"></div></section>`).join('')}</div>`;
    [this.a, this.b].forEach((i, j) => excerpts($('#text' + j), model.evidence(i, term), [words[term]]));
    if (scroll) $('#parallel').scrollIntoView({ behavior: 'smooth' });
  }
  ring() {
    const { labels, edges, cuts } = model.forest(this.groups, this.balanced);
    this.connections = [...edges, ...cuts];
    // 在原树上固定深度优先顺序，逐次切边时人名保持原位。
    const adj = names.map(() => []);
    for (const [a, b] of this.connections) {
      adj[a].push(b);
      adj[b].push(a);
    }
    const order = [];
    function walk(v, parent) {
      order.push(v);
      for (const u of adj[v].sort((x, y) => x - y)) if (u !== parent) walk(u, v);
    }
    walk(0, -1);
    const groups = [...new Set(order.map((i) => labels[i]))];
    this.memberSets = groups.map((id) => names.map((_, i) => i).filter((i) => labels[i] === id));
    const group = (i) => groups.indexOf(labels[i]);
    const color = (i) => groupsPalette[group(i)];
    const angle = (i) => (order.indexOf(i) * 2 * Math.PI) / order.length;
    const pos = (i, r = 1) => [450 + 336 * r * Math.cos(angle(i)), 332 + 253 * r * Math.sin(angle(i))];
    const bonds = edges
      .map(([a, b, s], i) => {
        const [x, y] = pos(a),
          [u, v] = pos(b);
        return `<path class="liveBond" data-bond="${i}" d="M${x} ${y} Q${(x + u) * 0.3 + 180} ${(y + v) * 0.3 + 133} ${u} ${v}" stroke="${color(a)}" stroke-width="${2 + 2 * s}" fill="none" pathLength="1" style="--delay:${this.playing ? 0 : i * 18}ms"><title>${names[a]} · ${names[b]}　${s.toFixed(4)}</title></path>`;
      })
      .join('');
    const breaks = cuts
      .map(([a, b, s], i) => {
        const [x, y] = pos(a),
          [u, v] = pos(b);
        return `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="#ad3e26" stroke-width="2" opacity=".9" stroke-dasharray="4 4" data-bond="${i + edges.length}"><title>已切断　${names[a]} · ${names[b]}</title></line><text class="snip" x="${(x + u) / 2}" y="${(y + v) / 2 + 7}">×</text>`;
      })
      .join('');
    const poets = order
      .map((i) => {
        const [x, y] = pos(i),
          [tx, ty] = pos(i, 1.16);
        return `<g data-peer="${i}"><title>第 ${group(i) + 1} 组 · ${names[i]}</title>
      <circle cx="${x}" cy="${y}" r="15" fill="${color(i)}" fill-opacity=".13"/>
      <circle cx="${x}" cy="${y}" fill="${color(i)}" r="${i === this.a || i === this.b ? 10 : 7}"/>
      <text x="${tx}" y="${ty + 6}" fill="${color(i)}">${names[i]}</text></g>`;
      })
      .join('');
    return `<div class="forestBar">${select('policy', ['只切最长边', '兼顾组规模'], +this.balanced, '切边规则')}<button id="replay">${this.playing ? '暂停演示' : '▷ 演示切边'}</button>
    <span>630 对 → 35 条树边 → 切 ${cuts.length} 条 → ${this.groups} 组</span></div>
    <div class="grove"><svg class="tree" viewBox="0 0 900 664">
    <ellipse cx="450" cy="332" rx="336" ry="253" fill="none" stroke="#c4b891" stroke-dasharray="3 7"/>
    ${breaks}${bonds}${poets}</svg></div>
    <div class="clusterKey">${groups.map((id, k) => `<button data-cluster="${k}" style="--group:${groupsPalette[k]}">${k + 1} 组 · ${labels.filter((x) => x === id).length}人</button>`).join('')}</div>
    <div class="note">点击组名看成员，点实线看保留边，虚线是已切开的边。点击人名可更换对读词人。</div>
    <div id="cutList"><b>最小生成树 · Kruskal</b><p>按 1 − 余弦相似度从小到大连边，用并查集跳过会成环的边。${this.balanced ? '每次切掉「距离 × 切开后两边人数之积」最大的边，优先分开较大分支。' : '每次切掉距离最大的边，可能分出许多单人组。'}颜色表示连通分量，不能据此认定流派。</p>
    ${cuts.map(([a, b, s], i) => `<button data-bond="${i + edges.length}">第 ${i + 1} 刀　${names[a]} · ${names[b]}　距离 ${(1 - s).toFixed(4)} ↗</button>`).join('')}</div>`;
  }
  stop() {
    clearTimeout(this.timer);
    this.playing = false;
    if ($('#replay')) $('#replay').textContent = '▷ 演示切边';
  }
  bindTree() {
    $('#policy').onchange = (e) => {
      this.stop();
      this.balanced = +e.target.value;
      this.render();
    };
    $('#replay').onclick = () => {
      if (this.playing) {
        this.stop();
        this.render();
        return;
      }
      this.limit = Math.max(2, this.groups);
      this.groups = 1;
      this.playing = true;
      this.render();
    };
    if (this.playing) {
      clearTimeout(this.timer);
      if (this.groups >= this.limit) this.stop();
      else
        this.timer = setTimeout(() => {
          this.groups++;
          if (this.groups >= this.limit) this.stop();
          this.render();
        }, 1350);
    }
    $$('[data-bond]').forEach(
      (n) =>
        (n.onclick = () => {
          this.stop();
          [this.a, this.b] = this.connections[+n.dataset.bond];
          this.tree = false;
          this.render();
          $('.chart').scrollIntoView({ block: 'nearest' });
        }),
    );
    $$('[data-cluster]').forEach(
      (btn) =>
        (btn.onclick = () => {
          this.stop();
          const members = this.memberSets[+btn.dataset.cluster];
          modal(
            `<div class="guide"><h2>第 ${+btn.dataset.cluster + 1} 组 · ${members.length} 人</h2><p>点击词人，阅读小传。样本数为当前抽样设置下的署名作品。</p><div class="relations">${members.map((i) => `<button data-member="${i}">${names[i]} · ${model.sizes[i]} 篇</button>`).join('')}</div></div>`,
          );
          $$('[data-member]').forEach((b) => (b.onclick = () => authorInfo(+b.dataset.member)));
        }),
    );
  }
}
pages.lineage = new Lineage();
