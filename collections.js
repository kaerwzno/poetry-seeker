const $ = (selector) => document.querySelector(selector);
const escapeHTML = (text) =>
  String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const format = (n) => n.toLocaleString('en-US');
const dialog = $('#detail');
const terms = Object.keys(postings);
const suggestions = ['月', '明月', '残月', '四月', '岁月', '相思', '春水', '落花', '帘'];
let selected;
let states;
const pageSize = 6;

function lookup(group, word) {
  if (Object.hasOwn(postings, word)) return postings[word][group];
  // 词表外保留自由查询，转换 UTF-16 偏移为 C++ 导出使用的码点下标。
  const hits = [];
  editions[group].works.forEach((work, w) =>
    work.paragraphs.forEach((text, p) => {
      for (let i = text.indexOf(word); i !== -1; i = text.indexOf(word, i + 1)) {
        hits.push(w, p, Array.from(text.slice(0, i)).length);
      }
    }),
  );
  return hits;
}

function groupHits(hits) {
  const works = new Map();
  for (let i = 0; i < hits.length; i += 3) {
    const w = hits[i];
    if (!works.has(w)) works.set(w, new Map());
    const paragraphs = works.get(w);
    const p = hits[i + 1];
    if (!paragraphs.has(p)) paragraphs.set(p, []);
    paragraphs.get(p).push(hits[i + 2]);
  }
  return works;
}

function highlight(text, positions = []) {
  const chars = Array.from(text),
    marked = Array(chars.length).fill(false);
  const size = Array.from(selected).length;
  for (const pos of positions) marked.fill(true, pos, pos + size);
  return chars
    .map(
      (ch, i) =>
        (marked[i] && !marked[i - 1] ? '<mark>' : '') +
        escapeHTML(ch) +
        (marked[i] && !marked[i + 1] ? '</mark>' : ''),
    )
    .join('');
}

function summarize(group, g) {
  const hits = lookup(g, selected),
    docs = groupHits(hits);
  const total = group.works.length;
  const pct = (100 * docs.size) / total;
  const value = pct > 0 && pct < 0.01 ? '&lt;0.01' : pct.toFixed(2);
  states.push({ docs, page: 0, filter: '' });
  return `<section class="panel edition" id="${group.code}" data-group="${g}">
    <div class="bar"><h2>${group.name} <small>${group.period} · ${group.genre}</small></h2>
    <span class="percent">${value}%</span></div>
    <div class="meter">${docs.size ? `<div style="width:${pct}%"></div>` : ''}</div>
    <div class="metrics">“${escapeHTML(selected)}”出现 <strong>${format(hits.length / 3)}</strong> 次，覆盖 <strong>${format(docs.size)}</strong> / ${format(total)} 篇</div>
    <div class="filters"><label>查阅出处　<input type="search" aria-label="${group.name}按署名筛出处" placeholder="输入词人姓名"/></label><small class="count"></small></div>
    <div class="examples-list"></div>
    <div class="pager"></div>
    </section>`;
}

function renderList(g) {
  const { works, code } = editions[g],
    state = states[g];
  const ids = [...state.docs.keys()].filter((i) => works[i].author.includes(state.filter));
  const pages = Math.ceil(ids.length / pageSize);
  const first = state.page * pageSize;
  const panel = $('#' + code);
  panel.querySelector('.count').textContent = format(ids.length) + ' 篇';
  panel.querySelector('.examples-list').innerHTML =
    ids
      .slice(first, first + pageSize)
      .map((i) => {
        const w = works[i],
          positions = state.docs.get(i);
        const excerpts = [...positions].map(([part, offsets]) => highlight(w.paragraphs[part], offsets));
        return `<button class="record" data-work="${i}">
      <small><b>${escapeHTML(w.author)}　${escapeHTML(w.title || w.rhythmic)}</b>
      ${w.variants ? '<em>另有记录</em>' : ''}<span>${w.id}　›</span></small>
      <span class="excerpt">${excerpts.join('<br>')}</span></button>`;
      })
      .join('') ||
    `<div class="empty">${state.filter ? '该署名下未找到匹配出处' : '此集未检出该词'}</div>`;
  panel.querySelector('.pager').innerHTML =
    pages > 1
      ? `<button data-turn="-1" ${state.page ? '' : 'disabled'}>上一页</button><small>${state.page + 1} / ${pages}</small><button data-turn="1" ${state.page + 1 < pages ? '' : 'disabled'}>下一页</button>`
      : '';
}

function query(word) {
  selected = word;
  $('#query').value = word;
  $('#query').setCustomValidity('');
  states = [];
  $('#choices').innerHTML = suggestions
    .map((w) => `<button aria-pressed="${w === word}">${w}</button>`)
    .join('');
  $('#mode').textContent = Object.hasOwn(postings, word)
    ? 'C++ 倒排索引 · ' + terms.length + ' 词条'
    : '词表外 · 浏览器逐段匹配';
  $('#results').innerHTML = editions.map(summarize).join('');
  states.forEach((_, g) => renderList(g));
}

function openDialog(body) {
  dialog.innerHTML = '<button class="tool" aria-label="关闭">×</button>' + body;
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.showModal();
  dialog.scrollTop = 0;
}

function source(id) {
  const [code, part, row] = id.split('-');
  if (!['sc','hj'].includes(code)) return editions.find(g=>g.code===code).source+' · 第 '+row+' 条';
  const file =
    code === 'sc'
      ? 'ci.song.' + part + '.json'
      : 'huajianji-' + (part === '10' ? 'x' : part) + '-juan.json';
  return file + ' · 第 ' + row + ' 条';
}

function readWork(g, i) {
  const group = editions[g],
    w = group.works[i],
    match = states[g].docs.get(i);
  const variants = (w.variants || [])
    .map(
      (v) =>
        `<p class="note">同文另录于 ${source(v.id)}<br>${escapeHTML(v.author)} · ${escapeHTML(v.rhythmic)}（统计仅计一次）</p>`,
    )
    .join('');
  openDialog(`<div class="reading"><h2>${escapeHTML(w.title || w.rhythmic)}</h2>
    <p>${escapeHTML(w.author)} · 《${group.name}》</p>
    ${w.paragraphs.map((s, j) => `<div><small>${j + 1}</small>${highlight(s, match.get(j))}</div>`).join('')}
    <hr><small>${source(w.id)}<br>${[...match].map(([p, list]) => '第 ' + (p + 1) + ' 段第 ' + list.map((n) => n + 1).join('、') + ' 字').join(' · ')}（含标点）</small>
    ${variants}</div>`);
}

$('#terms').replaceChildren(...terms.map((w) => new Option(w, w)));
$('#choices').onclick = (e) => {
  if (e.target.matches('button')) query(e.target.textContent);
};
$('#search').onsubmit = (e) => {
  e.preventDefault();
  const input = $('#query'),
    word = input.value.trim();
  if (!/^\p{Script=Han}+$/u.test(word)) {
    input.setCustomValidity('请输入连续汉字，不含标点和空格');
    input.reportValidity();
    return;
  }
  query(word);
};
$('#query').oninput = (e) => e.target.setCustomValidity('');
$('#results').oninput = (e) => {
  const g = Number(e.target.closest('section').dataset.group);
  states[g].filter = e.target.value.trim();
  states[g].page = 0;
  renderList(g);
};
$('#results').onclick = (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  const section = button.closest('section'),
    g = Number(section.dataset.group);
  if (button.dataset.turn) {
    states[g].page += Number(button.dataset.turn);
    renderList(g);
    section.querySelector('.filters').scrollIntoView({ block: 'nearest' });
  } else readWork(g, Number(button.dataset.work));
};
$('#info').onclick = () =>
  openDialog(`<div class="guide"><h2>语料与计数</h2>
  <p>按原字匹配，不跨段或跳过标点。覆盖率 = 含检索词的篇数 ÷ 本集篇数。输入词人仅筛选首条记录署名下的出处，不改变上方全组统计。</p>
  ${editions
    .map(
      ({ name, audit, works }) => `<h3>${name}</h3>
  <p>原始 ${format(audit.raw)} 条，同集内按段落序列合并 ${audit.duplicates} 条，保留 ${format(works.length)} 篇。署名不同的同文共 ${audit.conflictingAuthors} 组，含“□”的正文共 ${audit.withGap} 篇。</p>`,
    )
    .join('')}
  <p>唐诗按 OpenCC 简体转写，元曲含剧曲片段，清代仅纳兰性德一人。《全宋词》按词牌显示，原文保留异体字与缺字符号。“月”也命中“四月”“岁月”，字面出现不等于意象出现。时期标签来自选集，不能推断确切写作年代。</p>
  <small>chinese-poetry · ${editions[0].revision.slice(0, 8)}</small></div>`);
$('.jump').innerHTML=editions.map(g=>`<a href="#${g.code}">${g.name} ↓</a>`).join('');
query('月');
