# 诗语寻踪 · 古典诗词中的意象、时间与地域

## 研究动机

韦庄一首《女冠子》里的“四月十七”和“天边月”，同一个字有两种用法。带着这层区别，我们希望用可回查的诗词原文探索三个问题。

1. **时间**　一个意象的使用频率和关联语境如何随时代变化？
2. **人物**　从作品中发现的风格相似性，与文学史记载的传承关系有多吻合？
3. **空间**　控制时代和体裁后，不同地域的诗人是否仍有可量化的意象偏好？

[研究动机与验证方法](docs/00-motivation.md) · [阶段进度](docs/04-progress.md)

## 跨集检索 · S1

[下载项目 ZIP](https://github.com/kaerwzno/poetry-seeker/archive/refs/heads/main.zip)，解压后打开 `collections.html`，也可以从首页右上角进入。试着查“残月”，比较绝对篇数和覆盖率的排序，再点击原文核对。两组分别保留《花间集》497 篇和《全宋词》21,022 篇。

[C++17 倒排索引](cpp/inverted.hpp) 离线生成 159 个词条的全部位置，词表外的检索由浏览器逐段匹配。[语料来源、去重规则、性能实测与验收步骤](docs/04-progress.md)。

![在两部选集中查找月的实际界面](docs/s1-collections.png)

## 从《花间集》出发

**“相思”和“春水”在同一首词里出现过吗？如果没有，哪一个词能把它们连起来？**

这是一份数据结构课程设计。在《花间集》十卷里，先从汉字序列发现反复出现的片段，再把作品当作连接片段的证据。你可以沿着图读词，也可以从一首词回到图上，检查算法到底找到了什么。

![共现图谱、词云与原文溯源](docs/overview.png)

[两周阶段计划](docs/03-roadmap.md) · [进度与验收记录](docs/04-progress.md) · [C++17 查找基线](cpp/kmp.cpp)

## 开始演示

下载仓库 ZIP 并完整解压，在现代浏览器打开根目录的 `index.html`。字体、插画、语料与算法都在本地，无需账号、数据库或外部接口。若浏览器限制本地文件，请在项目根目录启动静态服务器。

```sh
python -m http.server 7391 --bind 127.0.0.1
```

浏览器访问 `http://127.0.0.1:7391`。点击右上角「研读指南」或参阅 [五分钟答辩与实验记录](docs/02-defense.md)。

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

## 检验

仓库自带可离线运行的数据。复现与开发建议使用 Node.js 22+、Python 3.10+ 和支持 C++17 的 g++。跨集索引命令默认重建，添加 `--check` 仅校验已提交产物。

```sh
python scripts/import.py
python scripts/build_index.py --check --bench
node --test
node scripts/experiment.js 相思 春水
```

可选的浏览器回归测试需要先运行前述本地服务器，并在另一个终端执行以下命令。脚本优先查找系统 Chromium，也可使用 Playwright 自带浏览器。

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

[最初的功能讨论稿](docs/01-功能范围与验收标准.md) 保留作设计沿革。实际图规模、筛选方式与算法边界见 [实验记录](docs/02-defense.md)。
