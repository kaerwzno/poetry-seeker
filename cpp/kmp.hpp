#pragma once
#include <string>
#include <vector>

using std::size_t;

inline std::vector<size_t> prefix_table(const std::string& pattern) {
    std::vector<size_t> prefix(pattern.size());
    for (size_t i = 1, j = 0; i < pattern.size(); ++i) {
        while (j > 0 && pattern[i] != pattern[j]) j = prefix[j - 1];
        if (pattern[i] == pattern[j]) ++j;
        prefix[i] = j;
    }
    return prefix;
}

template<class Emit>
void kmp_search(const std::vector<std::string>& paragraphs,
                const std::string& pattern, Emit emit) {
    if (pattern.empty()) return;
    const auto prefix = prefix_table(pattern);
    // 精确匹配有效 UTF-8 时可逐字节比较。只在非续字节处递增原文码点位置。
    const auto is_start = [](unsigned char byte) { return (byte & 0xc0) != 0x80; };
    size_t length = 0;
    for (unsigned char byte : pattern) length += is_start(byte);

    for (size_t part = 0; part < paragraphs.size(); ++part) {
        size_t j = 0, chars = 0;
        for (char byte : paragraphs[part]) {
            chars += is_start(byte);
            while (j > 0 && byte != pattern[j]) j = prefix[j - 1];
            if (byte == pattern[j]) ++j;
            if (j == pattern.size()) {
                emit(part, chars - length);
                j = prefix[j - 1];  // 允许“花花花”中的两个“花花”共享一个字。
            }
        }
    }
}
