// 编译独立的 C++ 顺序检索基线，逐条核对后缀数组检索的位置。
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { SuffixIndex } = require('../engine');
require('../corpus');

const index = new SuffixIndex(corpus);
const args = process.argv.slice(2);
const samples = ['月', '明月', '残月', '月明', '帘', '相思', '小山重叠金明灭', '不存在的词'];
const all = args[0] === '--all';
const words = all ? [...new Set([...samples, ...index.repeated().keys()])] : args.length ? args : samples;
if (!words.every(w => /^\p{Script=Han}+$/u.test(w))) throw Error('请输入连续汉字');

const dir = mkdtempSync(join(tmpdir(), 'poetry-kmp-'));
const exe = join(dir, process.platform === 'win32' ? 'kmp.exe' : 'kmp');

function run(paragraphs, queries) {
  const input = [paragraphs.length, ...paragraphs, ...queries, ''].join('\n');
  const output = execFileSync(exe, [], { input, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  const rows = queries.map(() => []);
  for (const line of output.trim().split('\n').filter(Boolean)) {
    const [q, part, pos] = line.split(' ').map(Number);
    rows[q].push([part, pos]);
  }
  return rows;
}

try {
  execFileSync(process.env.CXX || 'g++', ['-std=c++17', '-O2', '-Wall', '-Wextra', '-pedantic',
    join(__dirname, '../cpp/kmp.cpp'), '-o', exe], { stdio: 'inherit' });
  assert.deepEqual(run(['花花花，花', '花', '𠮷，月'], ['花花', '月', '雪']), [
    [[0, 0], [0, 1]], [[2, 2]], [],
  ]);

  const parts = corpus.flatMap((work, id) => work.paragraphs.map((text, part) => ({id, part, text})));
  const rows = run(parts.map(p => p.text), words);
  let total = 0;
  words.forEach((word, q) => {
    const actual = rows[q].map(([i, pos]) => [parts[i].id, parts[i].part, pos]);
    const expected = index.search(word).map(({id, part, start, offset}) =>
      [id, part, [...corpus[id].paragraphs[part].slice(0, start + offset)].length]);
    assert.deepEqual(actual, expected.sort(([a,b,c],[x,y,z]) => a-x || b-y || c-z), word);
    total += actual.length;
    if (!all || q < samples.length) {
      console.log(word, actual.length, '次', new Set(actual.map(h => h[0])).size, '首');
    }
  });
  console.log('位置核对通过，共', words.length, '个查询，', total, '处命中');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
