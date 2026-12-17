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
  groups = 1;
  tree = false;
  guide = `<h3>文本和生平分开看</h3><p>选取有小传和籍贯线索的 36 位宋词作者，剔除同文异署篇。每人用 159 维词条覆盖率表示。词表重叠会重复反映部分信号。余弦相似度只度量这些用词特征，不能认定师承。</p>
 <h3>共用词与贡献</h3><p>可对每维乘 1 + ln((1 + 样本总篇数) / (1 + 命中篇数))，降低通用词的相对权重。单位化后每一维相乘即该词贡献，所有贡献之和为余弦值。条长为作者篇内覆盖率。可按源顺序等距抽取每人最多 50 篇，检验排名稳定性。</p>
 <h3>关系树</h3><p>按相似度从高到低处理作者对，用并查集避免环路，留下 35 条边。切成多组相当于删去最弱的若干边。颜色区分连通分量，圆周顺序按名单排列，无时间含义。引文摘自 chinese-poetry 的宋词作者小传。</p>`;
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
        this[field] = +e.target.value + inc;
        this.render();
      });
    bind('left', 'a');
    bind('right', 'b');
    bind('idf', 'idf');
    bind('cap', 'cap');
    if (this.tree) bind('groups', 'groups', 1);
    $('#robust').onclick = () => this.stability();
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
    const { labels, edges } = model.forest(this.groups);
    const color = (i) => groupsPalette[[...new Set(labels)].indexOf(labels[i])];
    const xy = (i, r = 1) => [
      350 + 262 * r * Math.cos((i * Math.PI) / 18),
      245 + 184 * r * Math.sin((i * Math.PI) / 18),
    ];
    return `<svg class="tree" viewBox="0 0 700 490">
   <ellipse cx="350" cy="245" rx="262" ry="184" fill="none" stroke="#dadccf" stroke-dasharray="3 6"/>
   ${edges.map(([a, b, s]) => `<path d="M${xy(a)} Q350 245 ${xy(b)}" stroke="${color(a)}" fill="none" opacity=".62" stroke-width="${2 * s}"><title>${names[a]} · ${names[b]}　${s.toFixed(4)}</title></path>`).join('')}
   ${people
     .map((p, i) => {
       const [x, y] = xy(i),
         [tx, ty] = xy(i, 1.14);
       return `<g data-peer="${i}"><circle cx="${x}" cy="${y}" fill="${color(i)}" r="${i === this.a || i === this.b ? 9 : 5}"/><text x="${tx}" y="${ty + 5}" fill="${color(i)}">${p.name}</text></g>`;
     })
     .join(
       '',
     )}</svg><div class="note">Kruskal · ${edges.length} 条相似边　颜色区分分组，点击人名更换右侧词人。连线不代表师承。</div>`;
  }
}
pages.lineage = new Lineage();
