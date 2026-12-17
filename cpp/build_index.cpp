#include "inverted.hpp"
#include "kmp.hpp"
#include <algorithm>
#include <chrono>
#include <iostream>

using Clock = std::chrono::steady_clock;
using Millis = std::chrono::duration<double, std::milli>;

Postings scan(const std::vector<std::string>& paragraphs, const std::string& word) {
    Postings result;
    kmp_search(paragraphs, word, [&](size_t p, size_t i) { result.emplace_back(p, i); });
    return result;
}

// 两种方法都收集全部位置，不把打印耗时算作查找。
template<class Search>
double median_ms(const std::vector<std::string>& words, Search search, int repetitions) {
    std::vector<double> times;
    volatile size_t hits = 0;
    for (int sample = 0; sample < 3; ++sample) {
        auto start = Clock::now();
        for (int i = 0; i < repetitions; ++i) {
            for (const auto& w : words) {
                const Postings result = search(w);
                hits += result.size();
            }
        }
        times.push_back(Millis(Clock::now() - start).count() / repetitions);
    }
    std::sort(times.begin(), times.end());
    return times[1];
}

int main(int argc, char** argv) {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);
    size_t n;
    if (!(std::cin >> n)) return 1;
    std::string line;
    std::getline(std::cin, line);
    std::vector<std::string> paragraphs(n), words;
    for (auto& p : paragraphs) if (!std::getline(std::cin, p)) return 1;
    while (std::getline(std::cin, line)) words.push_back(line);
    if (words.empty() || std::cin.bad()) return 1;

    const auto start = Clock::now();
    InvertedIndex index(paragraphs, words);
    std::cerr << "build_ms=" << Millis(Clock::now() - start).count() << '\n';

    for (const auto& word : words) {
        const auto* hits = index.find(word);
        if (!hits || *hits != scan(paragraphs, word)) {
            std::cerr << "KMP mismatch: " << word << '\n';
            return 2;
        }
        // 每词一行，命中按原文顺序输出。
        std::cout << hits->size();
        for (const auto& [part, pos] : *hits) std::cout << ' ' << part << ' ' << pos;
        std::cout << '\n';
    }
    if (argc == 2 && std::string(argv[1]) == "--bench") {
        auto lookup = [&](const std::string& w) { return *index.find(w); };
        auto kmp = [&](const std::string& w) { return scan(paragraphs, w); };
        std::cerr << "single=" << words.front()
                  << " indexed_ms=" << median_ms({words.front()}, lookup, 100)
                  << " kmp_ms=" << median_ms({words.front()}, kmp, 1)
                  << "\nbatch=" << words.size()
                  << " indexed_ms=" << median_ms(words, lookup, 10)
                  << " kmp_ms=" << median_ms(words, kmp, 1) << '\n';
    }
    return std::cout.good() ? 0 : 1;
}
