// 每个位置存一条回指记录。倍增时用 -1 表示句尾，两个相邻句子不能拼接。
class SuffixIndex {
  constructor(works) {
    const positions = (this.positions = []);
    works.forEach(({ paragraphs }, id) =>
      paragraphs.forEach((paragraph, part) => {
        for (const { 0: line, index } of paragraph.matchAll(/\p{Script=Han}+/gu)) {
          for (let offset = 0; offset < line.length; offset++) {
            positions.push({ id, part, line, start: index, offset, left: line.length - offset });
          }
        }
      }),
    );
    const sa = (this.sa = positions.map((_, i) => i));
    let rank = positions.map((p) => p.line.charCodeAt(p.offset));
    const max = positions.reduce((m, p) => Math.max(m, p.left), 0);
    for (let width = 1; width < Math.max(2, max); width *= 2) {
      const tail = (i) => (positions[i].left > width ? rank[i + width] : -1);
      const compare = (i, j) => rank[i] - rank[j] || tail(i) - tail(j);
      sa.sort(compare);
      let group = 0;
      const next = [];
      sa.forEach((i, k) => {
        if (k && compare(i, sa[k - 1])) group++;
        next[i] = group;
      });
      rank = next;
    }
    this.lcp = sa.map((i, k) => {
      if (!k) return 0;
      const a = positions[i],
        b = positions[sa[k - 1]];
      let n = 0;
      while (n < Math.min(a.left, b.left) && a.line[a.offset + n] === b.line[b.offset + n]) n++;
      return n;
    });
  }

  prefix(k, n) {
    const p = this.positions[this.sa[k]];
    return p.line.slice(p.offset, p.offset + n);
  }

  // LCP >= n 的连续区间，恰好覆盖同一个 n 字短语的所有出现位置。
  repeated(min = 2, max = 6) {
    const result = new Map();
    for (let n = min; n <= max; n++) {
      for (let k = 1; k < this.sa.length; k++) {
        if (this.lcp[k] < n) continue;
        const first = k - 1;
        while (this.lcp[k + 1] >= n) k++;
        result.set(
          this.prefix(first, n),
          this.sa.slice(first, k + 1).map((i) => this.positions[i]),
        );
      }
    }
    return result;
  }

  range(word, trace) {
    if (!word) return [0, 0];
    const bound = (upper) => {
      let lo = 0,
        hi = this.sa.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1,
          s = this.prefix(mid, word.length);
        trace?.push({ upper, lo, hi, mid, s });
        if (s < word || (upper && s === word)) lo = mid + 1;
        else hi = mid;
      }
      return lo;
    };
    return [bound(false), bound(true)];
  }

  search(word) {
    return this.sa.slice(...this.range(word)).map((i) => this.positions[i]);
  }
}

class MinHeap {
  items = [];
  push(item) {
    const a = this.items;
    let i = a.length;
    while (i && a[(i - 1) >> 1][0] > item[0]) {
      a[i] = a[(i - 1) >> 1];
      i = (i - 1) >> 1;
    }
    a[i] = item;
  }
  pop() {
    const a = this.items,
      top = a[0],
      last = a.pop();
    if (a.length) {
      let i = 0;
      while (2 * i + 1 < a.length) {
        let child = 2 * i + 1;
        if (child + 1 < a.length && a[child + 1][0] < a[child][0]) child++;
        if (a[child][0] >= last[0]) break;
        a[i] = a[child];
        i = child;
      }
      a[i] = last;
    }
    return top;
  }
}

// 顶点的频次按位置计，边的支持度按作品去重。两方向共享同一个边对象。
class Graph {
  constructor(terms) {
    const adj = (this.adj = new Map()),
      docs = (this.docs = new Map()),
      byWork = new Map();
    for (const [word, hits] of terms) {
      if (!hits.length) continue;
      adj.set(word, new Map());
      const ids = new Set(hits.map((h) => h.id));
      docs.set(word, ids);
      for (const id of ids) {
        if (!byWork.has(id)) byWork.set(id, []);
        byWork.get(id).push(word);
      }
    }
    for (const [id, words] of byWork) {
      words.forEach((a, i) => {
        for (let j = 0; j < i; j++) {
          const b = words[j];
          let edge = adj.get(a).get(b);
          if (!edge) {
            edge = { ids: [], weight: 0 };
            adj.get(a).set(b, edge);
            adj.get(b).set(a, edge);
          }
          edge.ids.push(id);
          const count = edge.ids.length;
          edge.weight = count / (docs.get(a).size + docs.get(b).size - count);
        }
      });
    }
  }
  neighbors(word) {
    return [...(this.adj.get(word) || [])].sort((a, b) => b[1].weight - a[1].weight);
  }
  path(start, end, weighted = false) {
    if (!this.adj.has(start) || !this.adj.has(end)) return null;
    const prev = new Map(),
      dist = new Map([[start, 0]]);
    const heap = new MinHeap(),
      queue = [];
    const add = (entry) => (weighted ? heap.push(entry) : queue.push(entry));
    let head = 0,
      visited = 0;
    add([0, start]);
    while (weighted ? heap.items.length : head < queue.length) {
      const [d, u] = weighted ? heap.pop() : queue[head++];
      if (d !== dist.get(u)) continue;
      visited++;
      if (u === end) {
        const nodes = [];
        for (let v = end; v !== undefined; v = prev.get(v)) nodes.push(v);
        return { nodes: nodes.reverse(), distance: d, visited };
      }
      for (const [v, e] of this.adj.get(u)) {
        const next = d + (weighted ? 1 / e.weight : 1);
        if (next < (dist.get(v) ?? Infinity)) {
          prev.set(v, u);
          dist.set(v, next);
          add([next, v]);
        }
      }
    }
    return null;
  }
}
if (typeof module !== 'undefined') module.exports = { SuffixIndex, Graph };
