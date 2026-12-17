// C++17 查找基线。输入为 UTF-8，每段正文独占一行，段内匹配保留原标点。
// 协议：段落数、各段、查询词列表（每项一行）。输出从 0 开始的查询号、段序号、字位。
#include <iostream>
#include <string>
#include <vector>

using std::size_t;

std::vector<size_t> prefix_table(const std::string& pattern) {
    std::vector<size_t> prefix(pattern.size());
    for (size_t i = 1, j = 0; i < pattern.size(); ++i) {
        while (j > 0 && pattern[i] != pattern[j]) j = prefix[j - 1];
        if (pattern[i] == pattern[j]) ++j;
        prefix[i] = j;
    }
    return prefix;
}

void search(const std::vector<std::string>& paragraphs,
            const std::string& pattern, size_t query) {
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
                std::cout << query << ' ' << part << ' ' << chars - length << '\n';
                j = prefix[j - 1];  // 允许“花花花”中的两个“花花”共享一个字。
            }
        }
    }
}

int main() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);
    size_t count;
    if (!(std::cin >> count)) return 1;
    std::string line;
    std::getline(std::cin, line);
    std::vector<std::string> paragraphs(count);
    for (auto& p : paragraphs) {
        if (!std::getline(std::cin, p)) return 1;
    }
    size_t query = 0;
    while (std::getline(std::cin, line)) search(paragraphs, line, query++);
    return std::cin.bad() ? 1 : 0;
}
