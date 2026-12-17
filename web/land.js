const journey = [
  ['眉山', 103.85, 30.08, '故里', '眉州眉山人。以籍贯作为路线起点。'],
  ['杭州', 120.15, 30.27, '通判', '外任杭州通判。这里仅标出第一次杭州任职。'],
  ['密州', 119.41, 35.99, '知州', '密州治今诸城。可对读出猎与中秋两种题材。', ['574', '460', '579']],
  ['徐州', 117.28, 34.21, '知州', '由密州移知徐州。'],
  ['湖州', 120.09, 30.89, '知州', '移知湖州，随后发生乌台诗案。'],
  [
    '黄州',
    114.88,
    30.44,
    '贬居',
    '元丰三年（1080）贬黄州。可对读赤壁怀古和沙湖道中遇雨。',
    ['468', '510', '499'],
  ],
  ['杭州', 120.15, 30.27, '再任', '哲宗时再知杭州。这次与初任杭州在同一位置。'],
  ['颍州', 115.81, 32.89, '知州', '知颍州，治所在今阜阳一带。'],
  ['惠州', 114.42, 23.11, '贬居', '绍圣初贬至惠州。'],
  ['儋州', 109.57, 19.74, '贬居', '后渡海至儋州，位置取今中和镇一带。'],
  ['常州', 119.97, 31.81, '晚年', '北还途中卒于常州。'],
];
const projection = (x, y) => [(x - 100) * 34, (40 - y) * 40];
const provinces = [...new Set(people.map((p) => p.region))];
class Land {
  name = '山河诗境';
  mode = 0;
  period = 0;
  author = 0;
  term = 0;
  stop = 2;
  equal = 0;
  pair = [provinces.indexOf('浙江'), provinces.indexOf('江西')];
  guide = `<h3>籍贯和创作地点分开看</h3><p>仅收 36 位词人，取自 chinese-poetry 的宋词作者小传。用今地近似坐标表示所记籍贯。刘过籍贯另有庐陵一说，此处取泰和。周密标原籍济南。点位不能用来确定写作地点。</p>
 <p>按篇统计时，覆盖率为当地含词篇数 ÷ 当地总篇数。按人统计时，先对每人求覆盖率再取算术平均。区域按今省分组，少数作者不能代表一省。</p>
 <h3>苏轼行迹</h3><p>取苏轼小传所列任职与贬居地，按顺序连成示意线，省略京城等中间地点。配读作品为相关主题选读，未用它们推断坐标。</p>
 <h3>底图</h3><p>Natural Earth 1:50m 现代海岸、水系与湖泊。局部等距圆柱投影，山纹为装饰。仅展示命中地点。点的半径随含词篇数的平方根增大，点击空白处用 KD 树查找最近的命中样本。地区和地点覆盖率分母仍包含无命中作者。</p>`;
  render() {
    model.prepare(false, 0);
    this.ids = people
      .map((_, i) => i)
      .filter((i) => !this.period || people[i].period === this.period + 1);
    const old = $$('.bubble');
    this.counts = people.map((_, i) => model.evidence(i, this.term).length);
    this.present = this.ids.filter((i) => this.counts[i] > 0);
    if (!this.present.includes(this.author)) this.author = this.present[0] ?? -1;
    db.send(
      this.ids.flatMap((i) => {
        const p = people[i];
        return [i, provinces.indexOf(p.region), ...projection(p.x, p.y).map((n) => Math.round(n * 100))];
      }),
    );
    const raw = db.call('regions', this.term);
    this.rows = [];
    for (let j = 0; j < raw.length; j += 5) {
      const [id, n, total, count, mean] = raw.slice(j, j + 5);
      this.rows.push({ id, n, total, count, mean, value: this.equal ? mean : count / total });
    }
    this.available = this.rows.map((r) => r.id);
    if (this.pair.some((i) => !this.available.includes(i)))
      this.pair = this.rows
        .slice()
        .sort((a, b) => b.n - a.n)
        .slice(0, 2)
        .map((r) => r.id);
    this.stats = db.call('regionalTerms', ...this.pair, this.equal);
    this.rows.sort((a, b) => b.value - a.value);
    $('#desk').innerHTML =
      hero(
        this.name,
        '舆地',
        `<div class="duet">${
          this.mode
            ? select(
                'journey',
                journey.map((p, i) => i + 1 + ' · ' + p[0] + '　' + p[3]),
                this.stop,
                '行迹地点',
              )
            : select('areaWord', words, this.term, '选择意象') +
              select(
                'who',
                this.present.length
                  ? this.present.map((i) => names[i] + ' · ' + people[i].city)
                  : ['无人命中'],
                this.present.indexOf(this.author),
                '查看词人',
              )
        }</div>`,
      ) +
      `<main class="wrap"><div class="strip panel"><div class="switches"><button data-map="0" class="${!this.mode ? 'picked' : ''}">词人籍贯</button><button data-map="1" class="${this.mode ? 'picked' : ''}">苏轼行迹</button></div>
   ${this.mode ? '<small>按小传节选 · 示意连线，不代表实际行旅路线</small>' : `<div class="controls">${select('dynasty', ['全部 36 人', '北宋样本', '南宋样本'], this.period, '时期筛选')}${select('equal', ['按篇统计', '作者等权'], this.equal, '地域口径')}</div>`}</div>
   ${this.mode ? '' : `<div class="motifs"><b>寻景</b>${['月', '雪', '西湖', '孤舟', '落花', '孤雁'].map((w) => this.pick(w)).join('')}<b>问情</b>${['相思', '故乡', '愁', '离别', '梦'].map((w) => this.pick(w)).join('')}</div>`}
   <div class="layout"><section class="panel chart"><div class="bar"><h2>${icon('land')}${this.mode ? '东坡行迹 · 十一站' : `「${words[this.term]}」入词 · ${this.present.length} / ${this.ids.length} 人`}</h2>
   <small>${this.mode ? '点击序号沿途阅读' : '点越大，含词篇数越多 · 朱红为当前地点'}</small></div>
   ${this.map()}<div class="note">${this.mode ? '' : `${this.ids.length} 位词人 · ${format(this.rows.reduce((sum, r) => sum + r.total, 0))} 篇　·　`}今地近似坐标　·　Natural Earth 现代水系　·　${this.mode ? '活动地节选' : '点击地图查找最近的词人籍贯'}</div></section>
   ${this.mode ? this.itinerary() : this.details()}</div>
   ${this.mode ? '' : this.compare() + this.table()}</main>`;
    if (!this.mode) {
      this.animateSites(old);
      $('#who').disabled = !this.present.length;
      $$('[data-motif]').forEach(
        (b) =>
          (b.onclick = () => {
            this.term = +b.dataset.motif;
            this.render();
            if (b.closest('.twin')) $('.chart').scrollIntoView({ block: 'start' });
          }),
      );
      $$('[data-area]').forEach(
        (sel) =>
          (sel.onchange = () => {
            const j = +sel.dataset.area,
              id = +sel.value;
            if (this.pair[1 - j] === id) this.pair.reverse();
            else this.pair[j] = id;
            this.render();
          }),
      );
    }
    $$('[data-map]').forEach(
      (b) =>
        (b.onclick = () => {
          this.mode = +b.dataset.map;
          this.render();
        }),
    );
    $('#surface').onclick = (e) => {
      const pt = e.target.closest('[data-site]');
      if (this.mode) {
        if (!pt) return;
        this.stop = +pt.dataset.site;
      } else {
        if (!this.present.length) return;
        const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(
          $('#surface').getScreenCTM().inverse(),
        );
        this.author = db.call('nearest', point.x, point.y)[0];
      }
      this.render();
      if (innerWidth < 901) $('#local').scrollIntoView({ behavior: 'smooth' });
    };
    if (this.mode) {
      $('#journey').onchange = (e) => {
        this.stop = +e.target.value;
        this.render();
      };
      $$('[data-stop]').forEach(
        (b) =>
          (b.onclick = () => {
            this.stop = +b.dataset.stop;
            this.render();
          }),
      );
      $$('[data-reading]').forEach((b) => (b.onclick = () => readDoc(+b.dataset.reading, [])));
    } else {
      for (const [id, field] of [
        ['areaWord', 'term'],
        ['dynasty', 'period'],
        ['equal', 'equal'],
        ['who', 'author'],
      ]) {
        $('#' + id).onchange = (e) => {
          this[field] = id === 'who' ? this.present[+e.target.value] : +e.target.value;
          this.render();
        };
      }
      $$('[data-author]').forEach(
        (b) =>
          (b.onclick = () => {
            this.author = +b.dataset.author;
            this.render();
            $('#local').scrollIntoView({ block: 'nearest' });
          }),
      );
      if (this.author < 0) return;
      $('#bio').onclick = () => authorInfo(this.author);
      excerpts($('#local .records'), model.evidence(this.author, this.term), [words[this.term]]);
    }
  }
  pick(word) {
    const v = words.indexOf(word);
    return `<button data-motif="${v}" class="${v === this.term ? 'picked' : ''}">${word}</button>`;
  }
  animateSites(old) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const active = new Map($$('.bubble').map((g) => [g.dataset.city, g]));
    const prev = new Map(old.map((g) => [g.dataset.city, g]));
    for (const [city, g] of prev) {
      if (active.has(city)) continue;
      g.removeAttribute('data-site');
      g.removeAttribute('class');
      g.style.pointerEvents = 'none';
      $('#surface').append(g);
      g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: 'forwards' }).onfinish = () =>
        g.remove();
    }
    let delay = 0;
    for (const [city, g] of active) {
      const previous = prev.get(city);
      const before = previous?.lastElementChild.r.baseVal.value || 0;
      const now = g.lastElementChild.r.baseVal.value;
      g.animate([{ transform: `scale(${before / now})` }, { transform: 'scale(1)' }], {
        duration: 520,
        delay: previous ? 0 : (delay += 14),
        easing: 'cubic-bezier(.2,.75,.35,1.2)',
        fill: 'backwards',
      });
    }
  }
  compare() {
    const [a, b] = this.pair.map((id) => this.rows.find((r) => r.id === id));
    const picker = (r, i) =>
      `<select data-area="${i}" aria-label="地区${i + 1}">${this.available.map((id) => `<option value="${id}" ${r.id === id ? 'selected' : ''}>${provinces[id]}</option>`).join('')}</select>　${r.n}人 · ${r.total}篇`;
    const row = (w) => {
      const t = words.indexOf(w);
      const [n, x, m, y] = this.stats.slice(4 * t, 4 * t + 4);
      return `<button class="balance" data-motif="${t}" title="含词篇数 ${n} / ${m}"><span>${ratio(x, 1)}</span><i><b style="width:${ratio(x, 1)}"></b></i><strong>${w}</strong><i><b style="width:${ratio(y, 1)}"></b></i><span>${ratio(y, 1)}</span><small>${x > y ? '偏左' : x < y ? '偏右' : '相同'}</small></button>`;
    };
    return `<section class="twin panel"><div class="bar"><h2>两地对读 · 景物与情思</h2><small>点词切换地图 · ${this.equal ? '作者等权' : '按篇覆盖率'}</small></div>
    <div class="duoHead"><span>${picker(a, 0)}</span><span>${picker(b, 1)}</span></div>
    <div class="bars">${[...new Set([words[this.term], '月', '风', '山', '雪', '相思', '愁', '梦', '故乡'])].map(row).join('')}</div>
    <div class="note">按籍贯今地分组。两列均包含零命中作者。情思词为字面线索，点击回原作辨义。${Math.min(a.n, b.n) < 3 ? '有一组不足三人，请谨慎比较。' : ''}</div></section>`;
  }
  map() {
    const h = this.mode ? 850 : 660;
    let items = '',
      grid = '',
      hills = '';
    for (let x = 0; x < 850; x += 170) grid += `M${x} 0v${h}`;
    for (let y = 0; y < h; y += 200) grid += `M0 ${y}h850`;
    for (const [x, y] of [
      [58, 232],
      [245, 190],
      [478, 490],
      [194, 375],
      [381, 352],
      [577, 558],
      [117, 449],
    ]) {
      for (let j = 0; j < 12; j++)
        hills += `<use href="#peak" x="${x + Math.sin(j * 3) * 46}" y="${y + Math.cos(j * 5) * 18}"/>`;
    }
    if (this.mode) {
      const coords = journey.map(([, x, y]) => projection(x, y));
      items = `<polyline points="${coords.slice(0, this.stop + 1).join(' ')}" pathLength="1" class="inkLine" fill="none" stroke="#bf522b" stroke-width="3"/><polyline points="${coords.slice(this.stop).join(' ')}" fill="none" stroke="#aa6540" stroke-dasharray="5 5" stroke-width="2.4"/>`;
      coords.forEach(([x, y], i) => {
        const dx = [-15, -49, 0, 0, 40, 0, 47, 0, 0, 0, 12][i],
          dy = [0, 30, 0, -15, 23, 0, 42, 15, 0, 0, -32][i];
        items += `<g data-site="${i}"><path d="M${x},${y}l${dx},${dy}" stroke="#6b6241"/><circle cx="${x}" cy="${y}" r="4" fill="#985933"/>
        <circle cx="${x + dx}" cy="${y + dy}" r="15" class="${this.stop === i ? 'selected' : ''}" fill="#206154"/><text class="seq" x="${x + dx}" y="${y + dy + 5}">${i + 1}</text>
        <text x="${x + dx + (dx < 0 ? -20 : 20)}" y="${y + dy + 6}" text-anchor="${dx < 0 ? 'end' : 'start'}">${journey[i][0]}</text></g>`;
      });
    } else {
      const cities = new Map();
      this.ids.forEach((i) => {
        const c = people[i].city;
        if (!cities.has(c)) cities.set(c, []);
        cities.get(c).push(i);
      });
      let label = '';
      // Render the selected point last so that a nearby city cannot obscure it.
      const sorted = [...cities].sort(
        (a, b) => Number(a[1].includes(this.author)) - Number(b[1].includes(this.author)),
      );
      for (const [city, ids] of sorted) {
        const visible = ids.filter((i) => this.counts[i]);
        if (!visible.length) continue;
        const i = visible[0],
          p = people[i],
          [x, y] = projection(p.x, p.y),
          active = ids.includes(this.author);
        const value =
          ids.reduce((sum, t) => sum + this.counts[t] * (this.equal ? 1 / model.sizes[t] : 1), 0) /
          (this.equal ? ids.length : ids.reduce((s, t) => s + model.sizes[t], 0));
        const hits = visible.reduce((n, t) => n + this.counts[t], 0);
        const r = 5 + Math.sqrt(hits) * 0.85;
        items += `<g data-site="${i}" data-city="${city}" class="bubble"><title>${city} · ${hits} 篇 · ${visible.map((t) => names[t]).join('、')} · ${ratio(value, 1)}</title>
         <circle cx="${x}" cy="${y}" r="5" fill="transparent"/>
         <circle pointer-events="none" cx="${x}" cy="${y}" r="${r + 5}" fill="${active ? '#bf5125' : '#3d776e'}" opacity=".2" class="${active ? 'waterRing' : ''}"/>
         <circle pointer-events="none" cx="${x}" cy="${y}" r="${r}" fill="#0e594c" stroke="#fff" stroke-width="1.4" fill-opacity="${0.56 + 0.44 * Math.sqrt(value)}" class="${active ? 'selected' : ''}"/></g>`;
        if (active)
          label = `<g transform="translate(${Math.max(75, Math.min(x, 770))} ${y - 46})" pointer-events="none"><rect x="-73" y="-18" width="146" height="35" rx="6" fill="#214f44"/><text class="seq" y="6">${city} · ${names[this.author]}</text></g>`;
      }
      items += label;
    }
    return `<div class="cartography"><svg id="surface" viewBox="0 0 850 ${h}">
   <defs><linearGradient id="paper" x2="1" y2=".7"><stop stop-color="#e5e9da"/><stop offset=".6" stop-color="#f8f3df"/><stop offset="1" stop-color="#e6e6d5"/></linearGradient>
   <symbol id="peak" overflow="visible"><path d="M-28 6Q-17 3 -5 -12L0 -15L5 -6L14 -1L23 6M-12 2L-1 -12L-5 1" fill="#a8bb9e" stroke="#637e5f" stroke-width=".9"/></symbol></defs>
   <path d="${geography.land}" fill="url(#paper)" stroke="#90ab98" fill-rule="evenodd"/>
   <g opacity=".2">${hills}</g>
   <path d="${grid}" stroke="#aa996b" opacity=".29" stroke-dasharray="4 6"/>
   <path d="${geography.lakes}" fill="#9fc4bd"/><path d="${geography.rivers_lake_centerlines}" stroke="#96bdb4" fill="none"/>
   <path d="${geography.major}" stroke="#79a79f" stroke-width="2.3" fill="none"/>
   <g class="maptext"><text x="235" y="119">关 中</text><text x="100" y="304">巴 蜀</text><text x="400" y="270">荆 楚</text><text x="619" y="84">齐 鲁</text><text x="765" y="487">东 海</text><text x="353" y="600">岭 南</text></g>
   <g class="water"><text x="343" y="382">长　江</text><text x="430" y="163">黄　河</text></g>
   <g transform="translate(62 77)"><circle r="29" stroke="#708a74" fill="none"/><path d="M0 -31L-7 18L0 10L7 18Z" fill="#547364"/><text y="-39" text-anchor="middle">北</text></g>
   ${items}</svg></div>`;
  }
  details() {
    if (this.author < 0)
      return `<section id="local" class="panel"><div class="empty">当前 ${this.ids.length} 位词人的作品中未检出「${words[this.term]}」。<br>试试「西湖」或「相思」。</div></section>`;
    const p = people[this.author],
      city = this.present.filter((i) => people[i].city === p.city);
    const ids = model.evidence(this.author, this.term);
    return `<section id="local" class="panel"><div class="bar"><h2>${p.city} · ${p.region}</h2><button id="bio">查阅小传 ↗</button></div>
   <div class="summary"><strong>${p.name}　·　${words[this.term]}</strong>覆盖 ${ids.length} / ${model.sizes[this.author]} 篇　${ratio(ids.length, model.sizes[this.author])}</div>
   <div class="town">同地　${city.map((i) => `<button data-author="${i}" ${this.counts[i] ? '' : 'disabled'}>${names[i]}${this.counts[i] ? '' : ' · 0'}</button>`).join('')}</div>
   <div class="records"></div></section>`;
  }
  table() {
    return `<section class="panel province"><div class="bar"><h2>地域比较 · ${words[this.term]}</h2><small>${this.equal ? '每位作者权重相同' : '按各地收录篇数计算'}　·　共 ${this.ids.length} 人</small></div>
   ${this.rows
     .map(
       (
         r,
       ) => `<div class="region"><b>${provinces[r.id]}</b><span>${r.n} 人</span><span>${r.count} / ${r.total} 篇</span><i><b style="width:${ratio(r.value, 1)}"></b></i><strong>${ratio(r.value, 1)}</strong>
   <div>${this.ids
     .filter((i) => people[i].region === provinces[r.id])
     .map(
       (i) =>
         `<button data-author="${i}" ${this.counts[i] ? '' : 'disabled'}>${names[i]}${this.counts[i] ? '' : ' · 0'}</button>`,
     )
     .join('')}</div></div>`,
     )
     .join('')}
   <div class="note">按今省归纳籍贯，选样以可定位为准。样本量和作者差异会影响排名。</div></section>`;
  }
  itinerary() {
    const [city, , , title, desc, poems = []] = journey[this.stop];
    return `<section id="local" class="panel itinerary"><div class="bar"><h2>苏轼 · ${city}</h2><small>第 ${this.stop + 1} 站</small></div>
   <div class="summary"><strong>${title}</strong>${desc}</div>
   ${poems
     .map((code) => {
       const id = db.docs.findIndex((w) => w.id === 'sc-1000-' + code),
         w = db.docs[id];
       return `<button data-reading="${id}" class="record"><b>${w.rhythmic} ↗</b><br>${w.paragraphs[0]}</button>`;
     })
     .join('')}
   <div class="pages"><button data-stop="${this.stop - 1}" ${!this.stop ? 'disabled' : ''}>← 上一站</button>　<button data-stop="${this.stop + 1}" ${this.stop === 10 ? 'disabled' : ''}>下一站 →</button></div>
   <div class="track">${journey.map(([n, , , tag], i) => `<button data-stop="${i}" class="${i === this.stop ? 'on' : ''}">${i + 1}　${n} · ${tag}</button>`).join('')}</div>
   <p>据《全宋词》数据集苏轼小传节选。配读篇目供参考，路线仅示意先后。</p></section>`;
  }
}
pages.land = new Land();
