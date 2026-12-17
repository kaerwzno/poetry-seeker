# 诗语寻踪 · 古典诗词中的意象、时间与地域

> 以诗为经，以时空为纬，寻千年文脉之踪。

## 研究动机

韦庄一首《女冠子》里的“四月十七”和“天边月”，同一个字有两种用法。带着这层区别，我们希望用可回查的诗词原文探索四个问题。

1. **时间**　一个意象的使用频率和关联语境如何随时代变化？
2. **人物**　从作品中发现的风格相似性，与文学史记载的传承关系有多吻合？
3. **空间**　不同地域词人笔下的景物与情思有何差异？改变统计口径后差异还在吗？
4. **关系**　哪些意象经常搭配？同样的组合在不同选集中的关联有多强？

[研究动机与验证方法](docs/00-motivation.md) · [阶段进度](docs/04-progress.md)

## 开始体验

[下载项目 ZIP](https://github.com/kaerwzno/poetry-seeker/archive/refs/heads/main.zip)　·　[观看 46 秒演示](https://github.com/kaerwzno/poetry-seeker/raw/refs/heads/main/docs/tour.mp4)　·　[五分钟演示与算法详解](docs/05-atlas.md)　·　[答辩手册 PDF](docs/guide.pdf)　·　[C++17 源码](cpp/atlas)　·　[最初的阶段计划](docs/03-roadmap.md)

完整解压后在现代浏览器打开 `index.html`。自带六部选集共 33,324 条、原文位置索引、字体、矢量底图和编译好的 C++17 WebAssembly。可断网演示。人物与地域研究限定为有生平、籍贯线索的 36 位宋词作者。浏览器限制本地文件时，在项目根目录执行 `python -m http.server 7391 --bind 127.0.0.1` 并访问 <http://127.0.0.1:7391>。

### 意象流变

从“月”开始。点「逐期播放」，读一读从《诗经》到纳兰性德的六张诗笺。点击诗句读全篇，或将这个词带入意象织网。六集按时期等距排列，覆盖率反映字面出现。

双侧曲线显示同一词在两个样本中的前 K 个邻居。点开“花”和“风”，查看支持分子和并集分母。再移除最高产作者，观察哪些词退出榜单。切换北宋和南宋作者样本，或导出带原文编号的 CSV。词表内精确匹配 159 个词，任意汉字短语可从右上方「跨集检索」进入。

![意象流变双图与证据](docs/time.jpg)

### 诗脉相承

从苏轼和辛弃疾的共同用词出发，对照 36 位宋词作者。点“抽样前后对照”检查名次变化，点“风格关系树”观察 Kruskal 如何连接 36 个节点。十组小传关系独立展示，文本相似度不能证明师承。

在关系树中点「演示切边」，观察从一棵树到四个连通分量的过程。切换「只切最长边」可对照默认的「兼顾组规模」。虚线为已切边，点切边记录可对读两位作者。

![诗脉相承与风格关系树](docs/tree.jpg)

### 山河诗境

从“月”切换到“西湖”和“孤雁”，观察命中地点消长。两地对读支持自选地区和按篇、按人两种口径。切换到苏轼行迹，沿十一站示意路线到密州与黄州配读。坐标按小传所述今地近似定位，未据此推断写作位置。

![词人籍贯与地域偏好](docs/land.jpg)

### 意象织网

连接中心词和关联分最高的十个邻居，再画出邻居间关联最强的六条边。点金色弧线可核对同一词对在两组中的共现篇数与分母。沿邻居不断更换中心，可以从一组原句读向另一组原句。

![意象织网与两组原文](docs/network.jpg)

### 算法工坊

《花间集》中“相思”和“春水”没有同篇的例子。点“相思 → 春水”，看看如何借“鸳鸯”串读两篇原词。再以“相思 → 月”对比 BFS 与 Dijkstra。再看哪些词常处在其他词的最短路径之间。切换字符串查找，输入“帘”，逐步播放后缀数组二分过程，与朴素匹配及 KMP 核对。

![算法工坊与关联路径](docs/lab.jpg)

## 语料与适用范围

| 选集 | 清洗后条数 | 含“月”条数 | 样本说明 |
| --- | ---: | ---: | --- |
| 诗经 | 305 | 26 | 先秦选集 |
| 唐诗三百首 | 352 | 115 | 按上游文件名，使用简体转写 |
| 花间集 | 497 | 132 | 晚唐五代词 |
| 全宋词 | 21,022 | 6,519 | 另有北宋与南宋作者样本 |
| 元曲 | 10,891 | 1,301 | 含剧曲片段 |
| 纳兰性德集 | 257 | 88 | 仅代表这位清代作者 |

原始语料固定在 [chinese-poetry 同一版本](https://github.com/chinese-poetry/chinese-poetry/tree/b8594f81a89752241442f2ce267d6f66f96704ee)。[来源与校验](scripts/sources.py)记录路径和文件校验值。唐诗保留繁体原文件，简体副本由 OpenCC t2s 转写，使用 opencc-python-reimplemented 0.1.7 可通过 `python scripts/tang.py` 重建。词、诗、曲之间的篇幅、分段、题材和样本量差异会影响覆盖率。请在对读时复核原文。

## 编译与验证

[离线 C++ 索引](cpp/inverted.hpp) 保存词条的全部位置。[浏览器引擎](cpp/atlas/bridge.cpp) 调用图、堆、作者向量、并查集、KD 树与字符串算法类，前端负责数据编排和可视化。旧版图谱和跨集检索的词表外回退仍使用 JavaScript。详见[数据来源、去重与性能实测](docs/04-progress.md)。

开发使用支持 C++17 的 g++、Python 3.10+ 和 Node.js 22+。以下命令可以分开执行。重建浏览器引擎时请将 `WASI_SDK_PATH` 指向解压后的 [WASI SDK 25](https://github.com/WebAssembly/wasi-sdk/releases/tag/wasi-sdk-25) 根目录，相关许可见 [licenses](licenses)。

```sh
python scripts/import.py
python scripts/build_index.py --check --bench
# 去掉 --check 可重新生成作品与倒排表
python scripts/wasm.py
g++ -std=c++17 -O2 tests/graph.cpp -o graph-test && ./graph-test
g++ -std=c++17 -O2 tests/inverted.cpp -o index-test && ./index-test
node --test
python scripts/pack.py poetry-seeker.html
```

单文件打包只需 Python 标准库和仓库中已提交的产物。运行浏览器回归测试时先开启前述本地服务器，再在另一终端运行以下命令。

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/atlas_browser.py
python tests/browser.py
POETRY_HTML=poetry-seeker.html python tests/atlas_browser.py
```

## 初版花间集图谱

首页底部入口保留 `huajian.html` 作为对照。[初版五分钟演示](docs/02-defense.md) · [原始讨论稿](docs/01-功能范围与验收标准.md)

![初版共现图谱与原文溯源](docs/overview.png)

| 入口 | 可以验证的问题 | 核心实现 |
| --- | --- | --- |
| 共现图谱 → 查找过程 | “帘”出现 99 次，为何只有 98 首？ | 广义后缀数组、LCP、两次二分查找、位置回指 |
| 共现图谱 → 连线 | “相思”和“淡薄”的联系由哪三首词支持？ | 集合去重、倒排、加权无向邻接表、Jaccard、提升度 |
| 关联路径 | 少走一步一定更好吗？ | 队列 BFS、手写二叉最小堆、Dijkstra、前驱回溯 |
| 词人对读 | 温庭筠和韦庄笔下的“相思”各占多少篇？ | 分组、按篇计数、分母归一化、并排原文 |
| 词作典藏 | 能否沿作品找到其他候选词？ | 篇名、作者、词牌与段落检索、卷篇定位 |

![同一对端点的两种路径](docs/paths.png)

## 数据与复现

- 原始语料为 [chinese-poetry 固定提交的花间集](https://github.com/chinese-poetry/chinese-poetry/tree/b8594f81a89752241442f2ce267d6f66f96704ee/五代诗词/huajianji)，原始十卷依次另存为 `data/1.json` 至 `9.json` 以及 `x.json`。[MIT 许可](data/LICENSE)。
- `scripts/import.py` 按正文段落序列完全相同去重，保留卷号与原文件的篇序。497 条输入、497 条保留、18 位作者、1,711 段。排除序言与 notes。作者字段中「尹鹗 六首」清理为「尹鹗」，「欧陽炯」显示为「欧阳炯」。正文和题名保留原字，未统一异体字。
- `corpus.js` 只存展示和索引需要的字段。加载时由 `engine.js` 对正文的连续汉字段建立索引。括号中的和声如「举棹」保留并单独成段，不跨标点匹配。当前快照共 4,150 个句段、21,270 个汉字位置，使用 UTF-16 码元偏移，快照正文汉字均在基本多文种平面。
- `app.js` 负责页面、SVG 词云与局部图、路径对比和 CSV 导出。CSV 的卷、篇、段、段内字位均从 1 起算，段内字位包含标点。源数据可能有异文或归属问题，引用时请复核底本。
- 标题使用 [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng) 字形子集，[SIL OFL](assets/OFL.txt)。页首山水图与印章为本项目制作。
