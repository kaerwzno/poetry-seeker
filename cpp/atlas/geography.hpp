#pragma once
#include "profiles.hpp"
#include <array>
namespace atlas {
struct Site {
    std::array<double, 2> xy;
    int person;
};

// 平面近邻查询。坐标与矢量图使用同一等距圆柱投影，仅在样本内比较。
class PlaceTree {
    struct Node {
        Site site;
        int left = -1, right = -1;
    };
    std::vector<Node> tree;
    int root = -1;
    using It = std::vector<Site>::iterator;
    int build(It first, It last, int axis) {
        if (first == last)
            return -1;
        auto mid = first + (last - first) / 2;
        std::nth_element(first, mid, last,
                         [axis](auto a, auto b) { return a.xy[axis] < b.xy[axis]; });
        int i = tree.size();
        tree.push_back({*mid});
        tree[i].left = build(first, mid, 1 - axis);
        tree[i].right = build(mid + 1, last, 1 - axis);
        return i;
    }
    void visit(int i, int axis, const std::array<double, 2> &target, double &best, int &id) const {
        if (i < 0)
            return;
        auto &n = tree[i];
        double dx = target[0] - n.site.xy[0], dy = target[1] - n.site.xy[1];
        double d = dx * dx + dy * dy;
        if (d < best || (d == best && n.site.person < id)) {
            best = d;
            id = n.site.person;
        }
        double gap = target[axis] - n.site.xy[axis];
        visit(gap < 0 ? n.left : n.right, 1 - axis, target, best, id);
        if (gap * gap <= best)
            visit(gap < 0 ? n.right : n.left, 1 - axis, target, best, id);
    }

  public:
    void reset(std::vector<Site> sites) {
        tree.clear();
        tree.reserve(sites.size());
        root = build(sites.begin(), sites.end(), 0);
    }
    int nearest(double x, double y) const {
        int id = -1;
        double best = std::numeric_limits<double>::infinity();
        visit(root, 0, {x, y}, best, id);
        return id;
    }
};
struct Region {
    int poets = 0, works = 0, hits = 0;
    double byAuthor = 0;
    void add(const Portrait &p, int term) {
        if (!p.n)
            return;
        ++poets;
        works += p.n;
        hits += p.docs[term].size();
        byAuthor += double(p.docs[term].size()) / p.n;
    }
};
} // namespace atlas
