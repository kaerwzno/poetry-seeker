// C++17 查找基线。输入为 UTF-8，每段正文独占一行，段内匹配保留原标点。
// 协议：段落数、各段、查询词列表（每项一行）。输出从 0 开始的查询号、段序号、字位。
#include <iostream>
#include "kmp.hpp"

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
    while (std::getline(std::cin, line)) {
        kmp_search(paragraphs, line, [query](size_t part, size_t pos) {
            std::cout << query << ' ' << part << ' ' << pos << '\n';
        });
        ++query;
    }
    return std::cin.bad() ? 1 : 0;
}
