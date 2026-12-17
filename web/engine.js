// JS 负责文字、数据编排和可视化。每个计算请求结束时复制返回值，避免 WASM 扩容使视图失效。
class Atlas {
  constructor(people = []) {
    this.people = people;
    this.words = Object.keys(postings);
    this.docs = editions.flatMap((g) => g.works);
    this.authors = [...new Set(this.docs.map((w) => w.author))];
    const ids = new Map(this.authors.map((s, i) => [s, i]));
    const period = new Map(people.map((p) => [p.name, p.period]));
    const bytes = Uint8Array.from(atob(atlasWasm), (c) => c.charCodeAt(0));
    const unavailable = () => 8; // WASI EBADF，纯内存模块无文件描述符
    this.api = new WebAssembly.Instance(new WebAssembly.Module(bytes), {
      wasi_snapshot_preview1: { fd_close: unavailable, fd_seek: unavailable, fd_write: unavailable },
    }).exports;
    this.api._initialize();
    const data = this.words.map((w) => Array.from(w).length);
    editions.forEach(({ works }, g) =>
      works.forEach((w) => {
        const disputed = w.variants?.some((v) => v.author !== w.author);
        const unknown = disputed || ['无名氏', '佚名'].includes(w.author) || !w.author;
        data.push(
          unknown ? -1 : ids.get(w.author),
          g,
          g === 1 && !unknown ? period.get(w.author) || 0 : 0,
        );
      }),
    );
    this.words.forEach((word, t) =>
      postings[word].forEach((list, g) => {
        const base = editions.slice(0, g).reduce((sum, e) => sum + e.works.length, 0);
        for (let i = 0; i < list.length; i += 3) data.push(base + list[i], t, list[i + 1], list[i + 2]);
      }),
    );
    this.send(data);
    this.api.init(this.words.length, this.docs.length);
    this.send(this.words.flatMap((w) => [...Array.from(w, (c) => c.codePointAt(0)), 0]));
    this.api.makeTrie();
    this.slots = [new GraphView(this, 0), new GraphView(this, 1)];
  }
  suggest(key) {
    if (!key) return this.words;
    this.send(Array.from(key, (c) => c.codePointAt(0)));
    return this.call('suggest').map((i) => this.words[i]);
  }
  send(values) {
    const ptr = this.api.buffer(values.length);
    new Int32Array(this.api.memory.buffer, ptr, values.length).set(values);
  }
  call(name, ...args) {
    this.api[name](...args);
    return Array.from(new Float64Array(this.api.memory.buffer, this.api.result(), this.api.count()));
  }
}
class GraphView {
  constructor(atlas, slot) {
    this.atlas = atlas;
    this.slot = slot;
  }
  prepare(sample, minimum, paragraph, omit) {
    const key = [sample, minimum, paragraph, omit].join();
    if (key === this.key) return this;
    const [total, excluded, edges, components, ...info] = this.atlas.call(
      'build',
      this.slot,
      sample,
      minimum,
      +paragraph,
      +omit,
    );
    Object.assign(this, { total, excluded, edges, components, info, key, sample });
    return this;
  }
  size(v) {
    return this.info[3 * v];
  }
  degree(v) {
    return this.info[3 * v + 1];
  }
  top(v, k = 10) {
    const list = this.atlas.call('rank', this.slot, v, k),
      rows = [];
    for (let i = 0; i < list.length; i += 4) {
      const [term, n, weight, id] = list.slice(i, i + 4);
      rows.push({ term, n, weight, id, union: Math.round(n / weight) });
    }
    return rows;
  }
  evidence(v, id = -1) {
    return this.atlas.call('evidence', this.slot, id, v);
  }
  route(a, b, weighted) {
    const [visited, cost, ...nodes] = this.atlas.call('route', this.slot, a, b, +weighted);
    return { visited, cost, nodes };
  }
}
if (typeof module !== 'undefined') module.exports = Atlas;

class PortraitModel {
  constructor(atlas) {
    this.atlas = atlas;
  }
  prepare(idf, limit) {
    const key = Number(idf) + '/' + limit;
    if (this.key === key) return;
    this.atlas.send(this.atlas.people.map((p) => this.atlas.authors.indexOf(p.name)));
    this.sizes = this.atlas.call('portraits', +idf, limit);
    this.key = key;
  }
  compare(a, b) {
    const scores = this.atlas.call('compareAuthors', a, b);
    const similarity = scores.splice(0, this.sizes.length);
    const rows = [];
    for (let i = 0; i < scores.length; i += 4) {
      const [t, x, y, share] = scores.slice(i, i + 4);
      rows.push({ t, x, y, share });
    }
    return { similarity, rows };
  }
  evidence(author, term) {
    return this.atlas.call('authorDocs', author, term);
  }
  forest(k, balanced = false) {
    const raw = this.atlas.call('forest', k, +balanced);
    const labels = raw.splice(0, this.sizes.length),
      edges = [];
    for (let i = 0; i < raw.length; i += 3) edges.push(raw.slice(i, i + 3));
    const cuts = edges.splice(this.sizes.length - k);
    return { labels, edges, cuts };
  }
}
if (typeof module !== 'undefined') module.exports.PortraitModel = PortraitModel;

class TextLab {
  constructor(engine) {
    this.engine = engine;
    const input = [],
      positions = (this.positions = []);
    editions[0].works.forEach(({ paragraphs }, id) =>
      paragraphs.forEach((text) => {
        for (const [line] of text.matchAll(/\p{Script=Han}+/gu)) {
          const chars = Array.from(line);
          chars.forEach((ch, j) => {
            input.push(ch.codePointAt(0));
            positions.push({ id, text: chars.slice(j).join('') });
          });
          input.push(0);
          positions.push(null);
        }
      }),
    );
    engine.send(input);
    const [repeated, ...data] = engine.call('suffix');
    this.repeated = repeated;
    this.sa = [];
    for (let i = 0; i < data.length; i += 2) this.sa.push({ ...positions[data[i]], lcp: data[i + 1] });
  }
  search(word) {
    this.engine.send(Array.from(word, (x) => x.codePointAt(0)));
    const [lo, hi, brute, bc, kmp, kc, ...data] = this.engine.call('searchText');
    const trace = [];
    for (let j = 0; j < data.length; j += 5) trace.push(data.slice(j, j + 5));
    return { lo, hi, brute, bc, kmp, kc, trace };
  }
}
if (typeof module !== 'undefined') module.exports.TextLab = TextLab;
