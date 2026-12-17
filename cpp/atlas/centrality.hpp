#pragma once
#include "graph.hpp"

namespace atlas {
// Brandes 无权中介中心性。队列顺序反转后，先处理最短路 DAG 中离源最远的点。
class Centrality {
  public:
    static std::vector<double> compute(const Cooccurrence &g) {
        int n = g.size(), active = 0;
        std::vector<double> scores(n);
        for (int s = 0; s < n; ++s) {
            if (g.docs(s).empty())
                continue;
            ++active;
            std::vector<std::vector<int>> parents(n);
            std::vector<int> distance(n, -1), queue{s};
            std::vector<double> paths(n), dependency(n);
            distance[s] = 0;
            paths[s] = 1;
            for (int i = 0; i < int(queue.size()); ++i) {
                int x = queue[i];
                for (int id : g.adj(x)) {
                    int y = g.edge(id).other(x);
                    if (distance[y] < 0) {
                        distance[y] = distance[x] + 1;
                        queue.push_back(y);
                    }
                    if (distance[y] == distance[x] + 1) {
                        paths[y] += paths[x];
                        parents[y].push_back(x);
                    }
                }
            }
            for (auto it = queue.rbegin(); it != queue.rend(); ++it) {
                int y = *it;
                for (int x : parents[y])
                    dependency[x] += paths[x] / paths[y] * (1 + dependency[y]);
                if (y != s)
                    scores[y] += dependency[y];
            }
        }
        // 计算时起终点有序，所以按有序点对数归一化。不可达点对贡献零。
        if (active > 2)
            for (auto &v : scores)
                v /= (active - 1.0) * (active - 2);
        return scores;
    }
};
} // namespace atlas
