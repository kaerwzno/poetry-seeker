#pragma once
#include "heap.hpp"
#include <algorithm>
#include <cmath>
#include <functional>
#include <limits>
#include <map>
#include <numeric>
#include <queue>
#include <tuple>
#include <utility>
#include <vector>

namespace atlas {
struct Hit {
    int term, part, start;
};
struct Work {
    int author, collection, period;
    std::vector<Hit> hits;
};
struct Corpus {
    std::vector<int> lengths;
    std::vector<Work> works;

    // 0 花间，1 宋词，2/3 北宋和南宋生平样本。跨期作者不进入两组。
    bool includes(const Work &w, int sample) const {
        if (sample == 2 || sample == 3)
            return w.collection == 1 && w.period == sample;
        return w.collection == (sample >= 4 ? sample - 2 : sample);
    }

    int prolific(int sample) const {
        std::map<int, int> counts;
        for (auto &w : works)
            if (includes(w, sample) && w.author >= 0)
                ++counts[w.author];
        int id = -1, maximum = 0;
        for (auto [author, n] : counts) {
            if (n > maximum) {
                id = author;
                maximum = n;
            }
        }
        return id;
    }
};

struct Edge {
    int a, b;
    std::vector<int> works;
    double weight = 0;
    int other(int v) const { return a == v ? b : a; }
};

struct Path {
    std::vector<int> nodes;
    double cost = 0;
    int visited = 0;
};

class Cooccurrence {
    std::vector<Edge> edges;
    std::vector<std::vector<int>> adjacency;
    std::vector<std::vector<int>> documents;
    int eligible = 0, excluded = -1;

    // 同段时要求两个命中区间互不相交。不同段只允许在同篇模式下连边。
    static bool independent(const Hit &x, const Hit &y, const Corpus &corpus, bool paragraph) {
        if (x.part != y.part)
            return !paragraph;
        return x.start + corpus.lengths[x.term] <= y.start ||
               y.start + corpus.lengths[y.term] <= x.start;
    }

  public:
    int total() const { return eligible; }
    int omitted() const { return excluded; }
    int size() const { return adjacency.size(); }
    int links() const { return edges.size(); }
    const auto &docs(int v) const { return documents[v]; }
    const auto &adj(int v) const { return adjacency[v]; }
    const Edge &edge(int id) const { return edges[id]; }

    void build(const Corpus &corpus, int sample, int minimum, bool paragraph, bool omit) {
        const int n = corpus.lengths.size();
        adjacency.assign(n, {});
        documents.assign(n, {});
        edges.clear();
        eligible = 0;
        excluded = omit ? corpus.prolific(sample) : -1;
        // 构建时用临时矩阵定位无向边，之后只保留稀疏邻接表和独立证据表。
        std::vector<int> ids(n * n, -1);
        for (int d = 0; d < int(corpus.works.size()); ++d) {
            const auto &w = corpus.works[d];
            if (!corpus.includes(w, sample) || (excluded >= 0 && excluded == w.author))
                continue;
            ++eligible;
            for (int i = 0; i < int(w.hits.size()); ++i) {
                const auto &x = w.hits[i];
                auto &list = documents[x.term];
                if (list.empty() || list.back() != d)
                    list.push_back(d);
                for (int j = 0; j < i; ++j) {
                    const auto &y = w.hits[j];
                    if (x.term == y.term || !independent(x, y, corpus, paragraph))
                        continue;
                    auto [a, b] = std::minmax(x.term, y.term);
                    int &id = ids[a * n + b];
                    if (id < 0) {
                        id = edges.size();
                        edges.push_back({a, b, {}});
                    }
                    auto &evidence = edges[id].works;
                    if (evidence.empty() || evidence.back() != d)
                        evidence.push_back(d);
                }
            }
        }
        // 分母是真实的文档并集，分子只含满足窗口和非重叠条件的作品。
        std::vector<Edge> accepted;
        for (auto &e : edges) {
            if (int(e.works.size()) < minimum)
                continue;
            const auto &a = docs(e.a);
            const auto &b = docs(e.b);
            auto i = a.begin(), j = b.begin();
            int both = 0;
            while (i != a.end() && j != b.end()) {
                if (*i < *j)
                    ++i;
                else if (*i > *j)
                    ++j;
                else {
                    ++both;
                    ++i;
                    ++j;
                }
            }
            e.weight = double(e.works.size()) / (a.size() + b.size() - both);
            adjacency[e.a].push_back(accepted.size());
            adjacency[e.b].push_back(accepted.size());
            accepted.push_back(std::move(e));
        }
        edges.swap(accepted);
    }

    std::vector<int> top(int v, int k) const {
        auto better = [&](int x, int y) {
            const auto &a = edge(x);
            const auto &b = edge(y);
            if (a.weight != b.weight)
                return a.weight > b.weight;
            if (a.works.size() != b.works.size())
                return a.works.size() > b.works.size();
            return a.other(v) < b.other(v);
        };
        BinaryHeap<int, decltype(better)> heap(better);
        for (int id : adj(v)) {
            heap.push(id);
            if (int(heap.size()) > k)
                heap.pop();
        }
        std::vector<int> result;
        while (!heap.empty()) {
            result.push_back(heap.top());
            heap.pop();
        }
        std::reverse(result.begin(), result.end());
        return result;
    }

    // DFS 标记连通分量。未出现的词不计入孤立点。
    std::vector<int> components() const {
        std::vector<int> label(size(), -1);
        int next = 0;
        for (int v = 0; v < size(); ++v) {
            if (docs(v).empty() || label[v] >= 0)
                continue;
            std::vector<int> stack{v};
            label[v] = next;
            while (!stack.empty()) {
                int u = stack.back();
                stack.pop_back();
                for (int id : adj(u)) {
                    int y = edge(id).other(u);
                    if (label[y] < 0) {
                        label[y] = next;
                        stack.push_back(y);
                    }
                }
            }
            ++next;
        }
        return label;
    }

    Path path(int s, int t, bool weighted) const {
        Path result;
        if (docs(s).empty() || docs(t).empty())
            return result;
        std::vector<int> prev(size(), -1);
        std::vector<double> dist(size(), std::numeric_limits<double>::infinity());
        using Item = std::pair<double, int>;
        BinaryHeap<Item, std::greater<Item>> heap;
        std::queue<Item> fifo;
        auto push = [&](double d, int v) {
            dist[v] = d;
            if (weighted)
                heap.push({d, v});
            else
                fifo.emplace(d, v);
        };
        push(0, s);
        while (!fifo.empty() || !heap.empty()) {
            auto [d, u] = weighted ? heap.top() : fifo.front();
            if (weighted)
                heap.pop();
            else
                fifo.pop();
            if (d > dist[u])
                continue;
            ++result.visited;
            if (u == t) {
                for (int y = t; y != -1; y = prev[y])
                    result.nodes.push_back(y);
                std::reverse(result.nodes.begin(), result.nodes.end());
                result.cost = d;
                break;
            }
            for (int id : adj(u)) {
                auto &e = edge(id);
                int y = e.other(u);
                double cost = d + (weighted ? 1 / e.weight : 1);
                if (cost < dist[y]) {
                    prev[y] = u;
                    push(cost, y);
                }
            }
        }
        return result;
    }
};
} // namespace atlas
