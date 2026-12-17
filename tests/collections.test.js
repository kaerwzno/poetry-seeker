const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../generated/works');
require('../generated/postings');
require('../corpus');

test('六部选集的编号唯一，保留去重前所有来源和不同署名', () => {
  const ids = new Set();
  assert.deepEqual(
    editions.map((g) => g.works.length),
    [497, 21022,305,352,10891,257],
  );
  assert.deepEqual(
    editions[0].works.map((w) => w.paragraphs),
    corpus.map((w) => w.paragraphs),
  );
  for (const { works, audit } of editions) {
    const rows = works.flatMap((w) => [w, ...(w.variants || [])]);
    assert.equal(rows.length + audit.missingText, audit.raw);
    assert.equal(new Set(works.map((w) => JSON.stringify(w.paragraphs))).size, works.length);
    for (const row of rows) {
      assert.ok(!ids.has(row.id));
      ids.add(row.id);
    }
  }
  const disputed = editions[1].works.find((w) => w.id === 'sc-0-306');
  assert.equal(disputed.author, '张先');
  assert.equal(disputed.variants[0].author, '欧阳修');
});

test('索引的全部位置均严格递增且能还原原字', () => {
  let total = 0;
  for (const [word, lists] of Object.entries(postings)) {
    assert.equal(lists.length, editions.length);
    lists.forEach((flat, g) => {
      const works = editions[g].works;
      let a = -1,
        b = -1,
        c = -1;
      for (let j = 0; j < flat.length; j += 3) {
        const [w, p, pos] = flat.slice(j, j + 3);
        assert.ok(w > a || (w === a && (p > b || (p === b && pos > c))));
        assert.equal([...works[w].paragraphs[p]].slice(pos, pos + [...word].length).join(''), word);
        [a, b, c] = [w, p, pos];
        total++;
      }
    });
  }
  assert.equal(total, 215207);
});

test('月、明月、岁月与相思的索引独立对照原文扫描，含无命中组', () => {
  for (const word of ['月', '明月', '岁月', '相思']) {
    editions.forEach(({ works }, g) => {
      const expected = [];
      works.forEach(({ paragraphs }, i) =>
        paragraphs.forEach((text, p) => {
          for (let j = text.indexOf(word); j !== -1; j = text.indexOf(word, j + 1)) {
            expected.push(i, p, [...text.slice(0, j)].length);
          }
        }),
      );
      assert.deepEqual(postings[word][g], expected);
    });
  }
});
