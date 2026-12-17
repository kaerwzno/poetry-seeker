#include "../cpp/atlas/graph.hpp"
#include "../cpp/atlas/centrality.hpp"
#include <cassert>
using namespace atlas;
int main() {
    Corpus c{{1, 1, 1, 1}, {}};
    for (int i = 0; i < 7; ++i) {
        Work w{0, 0, 0, {{1, 0, 1}}};
        if (i <= 3)
            w.hits.push_back({0, 0, 0});
        if (i >= 3)
            w.hits.push_back({2, 0, 2});
        c.works.push_back(w);
    }
    Cooccurrence g;
    g.build(c, 0, 1, false, false);
    assert(g.links() == 3);
    assert(g.path(0, 2, false).cost == 1);
    assert(g.path(0, 2, true).cost == 3.5);
    assert((g.path(0, 2, true).nodes == std::vector<int>{0, 1, 2}));
    assert(g.components()[3] == -1);
    assert(g.path(3, 3, false).nodes.empty());
    assert(g.path(2, 2, false).cost == 0);
    g.build(c, 0, 2, false, false);
    assert(g.links() == 2);
    assert(g.path(0, 2, false).cost == 2);
    assert(Centrality::compute(g)[1] == 1);
    // 四边形每个节点只有一对端点会经由它，且有两条等长路。
    Corpus square{{1, 1, 1, 1}, {}};
    for (int i = 0; i < 4; ++i)
        square.works.push_back({0, 0, 0, {{i, 0, 0}, {(i + 1) % 4, 0, 1}}});
    g.build(square, 0, 1, false, false);
    for (double score : Centrality::compute(g))
        assert(std::abs(score - 1.0 / 6) < 1e-10);
}
