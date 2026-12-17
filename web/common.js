const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const db = new Atlas(people);
const words = db.words;
const pages = {};
const samples = ['花间集', '全宋词', '北宋词人样本', '南宋词人样本'];
const format = (n) => n.toLocaleString('en-US');
const ratio = (x, y) => (y ? ((100 * x) / y).toFixed(2) + '%' : '—');
const escapeHTML = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const empty = (text) => '<div class="empty">' + text + '</div>';
const select = (id, items, index, aria) =>
  `<select id="${id}" aria-label="${aria}">${items.map((n, i) => `<option value="${i}" ${i === index ? 'selected' : ''}>${escapeHTML(n)}</option>`).join('')}</select>`;
function icon(name) {
  const paths = {
    time: 'M2 6Q8 1 13 6T22 6M2 12Q8 7 13 12T22 12M2 18Q8 13 13 18T22 18',
    lineage: 'M12 2a3 3 0 1 0 .01 0M5 16a3 3 0 1 0 .01 0M19 16a3 3 0 1 0 .01 0M12 8v4M5 16v-4h14v4',
    land: 'M1 20 10 5l5 9 3-4 5 10zM7 10l3 2 2-3M17 2a2 2 0 1 0 .01 0',
    lab: 'M4 3h16v18H4zM8 7h8M9 12h.1M15 12h.1M9 16h.1M15 16h.1',
    book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    search: 'M10.5 3a7.5 7.5 0 1 0 .01 0M16 16l5 5',
  };
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}
function hero(title, seal, controls) {
  return `<section class="hero"><div class="wrap"><div class="headline"><h1>${title}</h1><span class="stamp">${seal}</span></div>${controls}</div></section>`;
}
function modal(html) {
  const d = $('#modal');
  d.innerHTML = '<button class="tool" aria-label="关闭">×</button>' + html;
  d.querySelector('button').onclick = () => d.close();
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
function highlight(text, keys) {
  const mask = Array(text.length).fill(0);
  keys.forEach((key, k) => {
    for (let i = text.indexOf(key); i >= 0; i = text.indexOf(key, i + 1))
      mask.fill(k + 1, i, i + key.length);
  });
  let s = '';
  for (let i = 0; i < text.length;) {
    let j = i + 1;
    while (mask[j] === mask[i]) j++;
    const part = escapeHTML(text.slice(i, j));
    s += mask[i] ? `<mark class="m${mask[i]}">${part}</mark>` : part;
    i = j;
  }
  return s;
}
// 两个词有包含关系时也要让读者看见独立的两处命中。优先展示同段证据。
function evidenceLines(paragraphs, keys, full = false) {
  const lines = paragraphs.map((text, i) => ({ text, i, marks: [] }));
  if (keys.length === 2) {
    const positions = keys.map((word, k) => {
      const hits = [];
      for (const { text, i } of lines)
        for (let a = text.indexOf(word); a >= 0; a = text.indexOf(word, a + 1))
          hits.push({ i, a, b: a + word.length, k });
      return hits;
    });
    let pair;
    search: for (const x of positions[0]) {
      for (const y of positions[1]) {
        if (x.i !== y.i) pair ??= [x, y];
        else if (x.b <= y.a || y.b <= x.a) {
          pair = [x, y];
          break search;
        }
      }
    }
    for (const hit of pair || []) lines[hit.i].marks.push(hit);
  }
  return lines
    .map(({ text, i, marks }) => {
      let html = '';
      if (keys.length === 1) {
        if (!full && !text.includes(keys[0])) return '';
        html = highlight(text, keys);
      } else {
        if (!full && !marks.length) return '';
        let at = 0;
        for (const { a, b, k } of marks.sort((x, y) => x.a - y.a)) {
          html +=
            escapeHTML(text.slice(at, a)) +
            `<mark class="m${k + 1}">${escapeHTML(text.slice(a, b))}</mark>`;
          at = b;
        }
        html += escapeHTML(text.slice(at));
      }
      return full ? `<div><small>${i + 1}</small>${html}</div>` : html;
    })
    .filter(Boolean)
    .join(full ? '' : '<br>');
}
function readDoc(id, keys) {
  const w = db.docs[id];
  modal(`<div class="reading"><h2>${escapeHTML(w.title || w.rhythmic)}</h2>
 <p>${escapeHTML(w.author)} · ${w.id}${keys.length === 2 ? ' · 标出一组独立共现' : ''}</p>
 ${evidenceLines(w.paragraphs, keys, true)}
 <p>${(w.variants || []).map((v) => '同文另录　' + escapeHTML(v.author) + ' · ' + v.id).join('<br>')}</p></div>`);
}
// 分批渲染长证据列表，每篇只出现一次。
function excerpts(container, ids, keys) {
  let page = 0;
  function draw() {
    const max = Math.ceil(ids.length / 6);
    container.innerHTML =
      ids
        .slice(page * 6, page * 6 + 6)
        .map((id) => {
          const w = db.docs[id];
          return `<button data-doc="${id}" class="record"><span class="poemtitle">${escapeHTML(w.title || w.rhythmic)} <small>›</small></span><small>${escapeHTML(w.author)}　·　${w.id}</small><span class="excerpt">${evidenceLines(w.paragraphs, keys)}</span></button>`;
        })
        .join('') || empty('此条件下没有匹配的作品');
    if (max > 1)
      container.innerHTML += `<div class="pages"><button data-step="-1" ${page ? '' : 'disabled'}>上一页</button> ${page + 1} / ${max} <button data-step="1" ${page + 1 === max ? 'disabled' : ''}>下一页</button></div>`;
    container.scrollTop = 0;
  }
  container.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.step) {
      page += Number(b.dataset.step);
      draw();
    } else if (b.dataset.doc) readDoc(+b.dataset.doc, keys);
  };
  draw();
}
function download(filename, rows) {
  const csv = rows
    .map((row) => row.map((cell) => '"' + String(cell).replaceAll('"', '""') + '"').join(','))
    .join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv' }));
  link.download = filename + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
const guide = `<h3>一　先看分母</h3><p>《花间集》497 篇，《全宋词》21,022 篇。覆盖率按含词的作品占比计算。选集对照不能代替系年考证。“月”也会命中“四月”，请结合出处判断。</p>
<h3>二　再看证据</h3><p>同篇或同段找到一对不重叠的词才算一次支持。关联分 = 有效共同篇数 ÷ 含任一词的篇数。两处“明月”可分别提供“明月”和“月”。曲线宽度表示分数，名次相近的词仍可能有很大频次差异。</p>
<h3>三　换一个样本再观察</h3><p>按生平资料选取卒于 1127 年前和生于 1127 年后的词人，跨期者不计入分期样本。移除首位作者仅排除每组收录最多的一位具名作者。署名冲突篇不参与人名归类。体裁、篇幅、地域、编选偏差仍可能影响结果。</p>`;
function start() {
  const render = () => {
    const key = Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'time';
    const page = pages[key];
    document.title = '诗语寻踪 · ' + page.name;
    $('#menu').innerHTML = Object.entries(pages)
      .map(
        ([id, p]) => `<a href="#${id}" class="${id === key ? 'current' : ''}">${icon(id)}${p.name}</a>`,
      )
      .join('');
    $('[data-help]').onclick = () =>
      modal(`<div class="guide"><h2>研读指南</h2>${page.guide || guide}</div>`);
    $('#modal').close();
    page.render();
    window.scrollTo(0, 0);
  };
  window.addEventListener('hashchange', render);
  render();
}
