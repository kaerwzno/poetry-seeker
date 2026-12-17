// 浏览器只传入数值和坐标，中文文本留在 JS，所有图运算由 C++ 完成。
#include "graph.hpp"
using namespace atlas;
namespace {
Corpus corpus;
Cooccurrence graphs[2];
std::vector<int> input;
std::vector<double> out;
template <class... T> void emit(T... values) { (out.push_back(double(values)), ...); }
} // namespace
#define API(name) extern "C" __attribute__((export_name(#name)))
API(buffer) int *buffer(int length) {
    input.resize(length);
    return input.data();
}
API(result) double *result() { return out.data(); }
API(count) int count() { return out.size(); }

API(init) void init(int n, int m) {
    corpus.lengths.assign(input.begin(), input.begin() + n);
    corpus.works.assign(m, {});
    int p = n;
    for (auto &w : corpus.works) {
        w.author = input[p++];
        w.collection = input[p++];
        w.period = input[p++];
    }
    while (p < int(input.size())) {
        corpus.works[input[p]].hits.push_back({input[p + 1], input[p + 2], input[p + 3]});
        p += 4;
    }
}
API(build) void build(int slot, int sample, int minimum, int paragraph, int omit) {
    auto &g = graphs[slot];
    g.build(corpus, sample, minimum, paragraph, omit);
    auto labels = g.components();
    out.clear();
    emit(g.total(), g.omitted(), g.links(), 1 + *std::max_element(labels.begin(), labels.end()));
    for (int i = 0; i < g.size(); ++i)
        emit(g.docs(i).size(), g.adj(i).size(), labels[i]);
}
API(rank) void rank(int slot, int v, int k) {
    auto &g = graphs[slot];
    out.clear();
    for (int id : g.top(v, k)) {
        auto &e = g.edge(id);
        emit(e.other(v), e.works.size(), e.weight, id);
    }
}
API(evidence) void evidence(int slot, int id, int term) {
    auto &g = graphs[slot];
    const auto &docs = id < 0 ? g.docs(term) : g.edge(id).works;
    out.assign(docs.begin(), docs.end());
}
API(route) void route(int slot, int start, int end, int weighted) {
    auto p = graphs[slot].path(start, end, weighted);
    out.clear();
    emit(p.visited, p.cost);
    for (int v : p.nodes)
        emit(v);
}

#include "profiles.hpp"
namespace {
Portraits profiles;
}
API(portraits) void portraits(int idf, int cap) {
    profiles.build(corpus, input, idf, cap);
    out.clear();
    for (int i = 0; i < profiles.size(); ++i)
        emit(profiles[i].n);
}
API(compareAuthors) void compareAuthors(int a, int b) {
    out.clear();
    for (int i = 0; i < profiles.size(); ++i)
        emit(profiles.similarity(a, i));
    for (int t : profiles.contributions(a, b))
        emit(t, profiles[a].docs[t].size(), profiles[b].docs[t].size(),
             profiles[a].unit[t] * profiles[b].unit[t]);
}
API(authorDocs) void authorDocs(int a, int t) {
    const auto &list = profiles[a].docs[t];
    out.assign(list.begin(), list.end());
}
API(forest) void forest(int groups) {
    out.clear();
    auto tree = profiles.forest(groups);
    UnionFind components(profiles.size());
    for (auto e : tree)
        components.join(e.a, e.b);
    for (int i = 0; i < profiles.size(); ++i)
        emit(components.find(i));
    for (auto e : tree)
        emit(e.a, e.b, e.similarity);
}

#include "geography.hpp"
namespace {
PlaceTree places;
}
API(regions) void regions(int term) {
    std::map<int, Region> data;
    std::vector<Site> points;
    for (int i = 0; i < int(input.size()); i += 4) {
        int person = input[i];
        points.push_back({{input[i + 2] / 100.0, input[i + 3] / 100.0}, person});
        data[input[i + 1]].add(profiles[person], term);
    }
    places.reset(std::move(points));
    out.clear();
    for (auto &[id, r] : data)
        emit(id, r.poets, r.works, r.hits, r.byAuthor / r.poets);
}
API(nearest) void nearest(double x, double y) {
    out.clear();
    emit(places.nearest(x, y));
}
