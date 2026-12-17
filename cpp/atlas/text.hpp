#pragma once
#include <algorithm>
#include <array>
#include <map>
#include <vector>
namespace atlas {
// 输入是连续汉字段，零为分隔符，保留原始流下标以便回指。
class SuffixLab {
    std::vector<int> text, remaining;
    int compare(int at, const std::vector<int> &word) const {
        for (int k = 0; k < int(word.size()); ++k) {
            if (k >= remaining[at])
                return -1;
            if (text[at + k] != word[k])
                return text[at + k] < word[k] ? -1 : 1;
        }
        return 0;
    }

  public:
    std::vector<int> sa, lcp;
    std::vector<std::array<int, 5>> trace;
    void build(const std::vector<int> &input) {
        text = input;
        sa.clear();
        remaining.assign(input.size(), 0);
        int maxLen = 0;
        for (int i = int(text.size()) - 1; i >= 0; --i)
            if (text[i]) {
                remaining[i] = 1 + (i + 1 < int(text.size()) ? remaining[i + 1] : 0);
                maxLen = std::max(maxLen, remaining[i]);
                sa.push_back(i);
            }
        auto rank = text;
        for (int width = 1; width < std::max(2, maxLen); width *= 2) {
            auto key = [&](int i) {
                return std::pair<int, int>{rank[i], remaining[i] > width ? rank[i + width] : -1};
            };
            std::stable_sort(sa.begin(), sa.end(), [&](int a, int b) { return key(a) < key(b); });
            auto next = rank;
            int r = 0;
            for (int i = 0; i < int(sa.size()); ++i) {
                if (i && key(sa[i]) != key(sa[i - 1]))
                    ++r;
                next[sa[i]] = r;
            }
            rank.swap(next);
        }
        lcp.assign(sa.size(), 0);
        for (int i = 1; i < int(sa.size()); ++i) {
            int a = sa[i - 1], b = sa[i], k = 0;
            while (k < std::min(remaining[a], remaining[b]) && text[a + k] == text[b + k])
                ++k;
            lcp[i] = k;
        }
    }
    int repeated() const {
        int total = 0;
        for (int n = 2; n <= 6; ++n)
            for (int i = 1; i < int(lcp.size()); ++i)
                if (lcp[i] >= n && lcp[i - 1] < n)
                    ++total;
        return total;
    }
    int bound(const std::vector<int> &word, bool upper) {
        int lo = 0, hi = sa.size();
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2, cmp = compare(sa[mid], word);
            trace.push_back({upper, lo, hi, mid, cmp});
            if (cmp < 0 || (cmp == 0 && upper))
                lo = mid + 1;
            else
                hi = mid;
        }
        return lo;
    }
    // 普通匹配与 KMP 在同一码点流上计数，统计实际字符比较次数。
    std::array<int, 4> scan(const std::vector<int> &w) const {
        const int n = text.size(), m = w.size();
        int brute = 0, na = 0, kmp = 0, nk = 0;
        if (!m)
            return {};
        for (int i = 0; i + m <= n; ++i) {
            int j = 0;
            while (j < m) {
                ++na;
                if (text[i + j] != w[j])
                    break;
                ++j;
            }
            brute += j == m;
        }
        std::vector<int> pi(m);
        for (int i = 1, j = 0; i < m; ++i) {
            while (j > 0 && w[i] != w[j])
                j = pi[j - 1];
            if (w[i] == w[j])
                ++j;
            pi[i] = j;
        }
        int j = 0;
        for (int c : text) {
            while (true) {
                ++nk;
                if (w[j] == c) {
                    ++j;
                    break;
                }
                if (j == 0)
                    break;
                j = pi[j - 1];
            }
            if (j == m) {
                ++kmp;
                j = pi[j - 1];
            }
        }
        return {brute, na, kmp, nk};
    }
};
class PrefixTree {
    struct Node {
        std::map<int, int> child;
        std::vector<int> ids;
    };
    std::vector<Node> nodes;

  public:
    void build(const std::vector<int> &input) {
        nodes.assign(1, {});
        int n = 0, word = 0;
        for (int c : input) {
            if (c == 0) {
                n = 0;
                ++word;
                continue;
            }
            auto [it, added] = nodes[n].child.emplace(c, nodes.size());
            n = it->second;
            if (added)
                nodes.emplace_back();
            nodes[n].ids.push_back(word);
        }
    }
    std::vector<int> find(const std::vector<int> &key) const {
        int n = 0;
        for (int c : key) {
            auto i = nodes[n].child.find(c);
            if (i == nodes[n].child.end())
                return {};
            n = i->second;
        }
        return nodes[n].ids;
    }
};
} // namespace atlas
