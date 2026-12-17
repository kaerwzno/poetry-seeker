#pragma once
#include <cstddef>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

// 每段在两部选集中有唯一的顺序编号；导出时映射回作品、段号及段内码点。
using Hit = std::pair<std::size_t, std::size_t>;
using Postings = std::vector<Hit>;

class InvertedIndex {
    struct Node {
        std::unordered_map<unsigned char, std::size_t> next;
        std::size_t term = std::string::npos;
    };
    std::unordered_map<std::string, std::size_t> dictionary;
    std::vector<Postings> lists;

public:
    InvertedIndex(const std::vector<std::string>& paragraphs,
                  const std::vector<std::string>& words) {
        // 构建阶段使用字节 Trie 共享词表前缀，结束后释放。
        std::vector<Node> trie(1);
        for (const auto& word : words) {
            if (word.empty() || !dictionary.emplace(word, lists.size()).second) continue;
            std::size_t node = 0;
            for (unsigned char byte : word) {
                auto [it, added] = trie[node].next.emplace(byte, trie.size());
                node = it->second;
                if (added) trie.emplace_back();
            }
            trie[node].term = lists.size();
            lists.emplace_back();
        }
        for (std::size_t part = 0; part < paragraphs.size(); ++part) {
            const auto& text = paragraphs[part];
            std::size_t pos = 0;
            for (std::size_t i = 0; i < text.size(); ++i) {
                if ((text[i] & 0xc0) == 0x80) continue;
                std::size_t node = 0;
                for (std::size_t j = i; j < text.size(); ++j) {
                    auto it = trie[node].next.find(text[j]);
                    if (it == trie[node].next.end()) break;
                    node = it->second;
                    // 一个起点可能同时产生“明月”和“明月夜”。
                    if (trie[node].term != std::string::npos)
                        lists[trie[node].term].emplace_back(part, pos);
                }
                ++pos;
            }
        }
    }

    // nullptr 表示词表外；表内无匹配返回空列表。
    const Postings* find(const std::string& word) const {
        const auto it = dictionary.find(word);
        return it == dictionary.end() ? nullptr : &lists[it->second];
    }
};
