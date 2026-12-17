// 浏览器只传入数值和坐标，中文文本留在 JS，所有图运算由 C++ 完成。
#include "graph.hpp"
using namespace atlas;
namespace {
Corpus corpus;
Cooccurrence graphs[2];
std::vector<int> input;
std::vector<double> out;
template<class... T> void emit(T... values) { (out.push_back(double(values)), ...); }
}
#define API(name) extern "C" __attribute__((export_name(#name)))
API(buffer) int* buffer(int length) { input.resize(length); return input.data(); }
API(result) double* result() { return out.data(); }
API(count) int count() { return out.size(); }

API(init) void init(int n, int m) {
    corpus.lengths.assign(input.begin(),input.begin()+n);
    corpus.works.assign(m,{});
    int p = n;
    for (auto& w : corpus.works) {
        w.author=input[p++]; w.collection=input[p++]; w.period=input[p++];
    }
    while (p<int(input.size())) {
        corpus.works[input[p]].hits.push_back({input[p+1],input[p+2],input[p+3]});
        p+=4;
    }
}
API(build) void build(int slot, int sample, int minimum, int paragraph, int omit) {
    auto& g=graphs[slot];
    g.build(corpus,sample,minimum,paragraph,omit);
    auto labels=g.components();
    out.clear();
    emit(g.total(),g.omitted(),g.links(),1+*std::max_element(labels.begin(),labels.end()));
    for (int i=0; i<g.size(); ++i) emit(g.docs(i).size(),g.adj(i).size(),labels[i]);
}
API(rank) void rank(int slot,int v,int k) {
    auto& g=graphs[slot];
    out.clear();
    for (int id : g.top(v,k)) {
        auto& e=g.edge(id);
        emit(e.other(v),e.works.size(),e.weight,id);
    }
}
API(evidence) void evidence(int slot,int id,int term) {
    auto& g=graphs[slot];
    const auto& docs=id<0?g.docs(term):g.edge(id).works;
    out.assign(docs.begin(),docs.end());
}
API(route) void route(int slot,int start,int end,int weighted) {
    auto p=graphs[slot].path(start,end,weighted);
    out.clear(); emit(p.visited,p.cost);
    for (int v:p.nodes) emit(v);
}
