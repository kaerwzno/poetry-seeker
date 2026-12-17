#pragma once
#include "graph.hpp"
namespace atlas {
class UnionFind {
    std::vector<int> parent;

  public:
    explicit UnionFind(int size) : parent(size, -1) {}
    int find(int v) { return parent[v] < 0 ? v : parent[v] = find(parent[v]); }
    bool join(int a, int b) {
        a = find(a);
        b = find(b);
        if (a == b)
            return false;
        if (parent[a] > parent[b])
            std::swap(a, b);
        parent[a] += parent[b];
        parent[b] = a;
        return true;
    }
};

struct Portrait {
    int n = 0;
    std::vector<std::vector<int>> docs;
    std::vector<double> unit;
    explicit Portrait(int m) : docs(m), unit(m) {}
    void add(int id, const Work &work) {
        ++n;
        for (auto h : work.hits) {
            auto &d = docs[h.term];
            if (d.empty() || d.back() != id)
                d.push_back(id);
        }
    }
    void normalize(const std::vector<double> &weights) {
        double norm = 0;
        for (int i = 0; i < int(unit.size()); ++i) {
            unit[i] = weights[i] * docs[i].size() / std::max(1, n);
            norm += unit[i] * unit[i];
        }
        if (norm > 0)
            for (double &u : unit)
                u /= std::sqrt(norm);
    }
};
struct Connection {
    int a, b;
    double similarity;
};
class Portraits {
    std::vector<Portrait> authors;

  public:
    const Portrait &operator[](int i) const { return authors[i]; }
    int size() const { return authors.size(); }

    // 作者 ID 由前端传入，作品总数包含未出现任何研究词条的作品。
    void build(const Corpus &corpus, const std::vector<int> &ids, bool idf, int cap) {
        int m = corpus.lengths.size();
        authors.assign(ids.size(), Portrait(m));
        std::map<int, int> byAuthor;
        for (int i = 0; i < size(); ++i)
            byAuthor[ids[i]] = i;
        std::vector<std::vector<int>> pool(size());
        for (int d = 0; d < int(corpus.works.size()); ++d) {
            const auto &w = corpus.works[d];
            auto it = byAuthor.find(w.author);
            if (w.collection == 1 && w.author >= 0 && it != byAuthor.end())
                pool[it->second].push_back(d);
        }
        int n = 0;
        std::vector<double> weights(m, 1);
        for (int i = 0; i < size(); ++i) {
            int all = pool[i].size(), limit = cap ? std::min(all, cap) : all;
            for (int j = 0; j < limit; ++j) {
                int d = pool[i][(2 * j + 1) * all / (2 * limit)];
                authors[i].add(d, corpus.works[d]);
            }
            n += limit;
        }
        if (idf)
            for (int t = 0; t < m; ++t) {
                int df = 0;
                for (const auto &a : authors)
                    df += a.docs[t].size();
                weights[t] = 1 + std::log((1.0 + n) / (1.0 + df));
            }
        for (auto &a : authors)
            a.normalize(weights);
    }
    double similarity(int a, int b) const {
        const auto &u = authors[a].unit;
        return std::inner_product(u.begin(), u.end(), authors[b].unit.begin(), 0.0);
    }
    std::vector<int> contributions(int a, int b) const {
        std::vector<int> order(authors[a].unit.size());
        std::iota(order.begin(), order.end(), 0);
        auto score = [&](int t) { return authors[a].unit[t] * authors[b].unit[t]; };
        std::stable_sort(order.begin(), order.end(),
                         [&](int x, int y) { return score(x) > score(y); });
        while (!order.empty() && score(order.back()) == 0)
            order.pop_back();
        return order;
    }

    // Kruskal 最大生成树等价于对距离 1 - cos 求最小生成树。
    std::vector<Connection> forest(int groups, bool balance = false,
                                   std::vector<Connection> *removed = nullptr) const {
        std::vector<Connection> edges, tree;
        for (int i = 0; i < size(); ++i)
            for (int j = 0; j < i; ++j)
                edges.push_back({j, i, similarity(j, i)});
        std::stable_sort(edges.begin(), edges.end(),
                         [](auto x, auto y) { return x.similarity > y.similarity; });
        UnionFind sets(size());
        for (auto e : edges) {
            if (int(tree.size()) >= size() - 1)
                break;
            if (sets.join(e.a, e.b))
                tree.push_back(e);
        }
        // 树中每对端点只有一条路径。移除一条边会分开 a*b 对端点。
        // 逐轮重算各分支的子树大小，兼顾组规模模式下按 距离*a*b 切边。
        if (removed)
            removed->clear();
        for (int k = 1; k < groups && !tree.empty(); ++k) {
            int cut = int(tree.size()) - 1;
            if (balance) {
                using Arc = std::pair<int, int>;
                std::vector<std::vector<Arc>> adj(size());
                for (int i = 0; i < int(tree.size()); ++i) {
                    auto e = tree[i];
                    adj[e.a].emplace_back(e.b, i);
                    adj[e.b].emplace_back(e.a, i);
                }
                double best = -1;
                std::vector<int> parent(size(), -1), sub(size(), 1), incoming(size());
                for (int r = 0; r < size(); ++r) {
                    if (parent[r] >= 0)
                        continue;
                    std::vector<int> visit{r};
                    parent[r] = r;
                    for (int i = 0; i < int(visit.size()); ++i) {
                        int v = visit[i];
                        for (auto [u, id] : adj[v])
                            if (parent[u] < 0) {
                                parent[u] = v;
                                incoming[u] = id;
                                visit.push_back(u);
                            }
                    }
                    for (int i = int(visit.size()) - 1; i > 0; --i) {
                        int v = visit[i], id = incoming[v];
                        sub[parent[v]] += sub[v];
                        double score =
                            (1 - tree[id].similarity) * sub[v] * (int(visit.size()) - sub[v]);
                        if (score > best || (score == best && id > cut)) {
                            best = score;
                            cut = id;
                        }
                    }
                }
            }
            if (removed)
                removed->push_back(tree[cut]);
            tree.erase(tree.begin() + cut);
        }
        return tree;
    }
};
} // namespace atlas
