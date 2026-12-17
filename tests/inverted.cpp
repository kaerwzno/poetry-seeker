// 手算样例。第 0 段先有扩展汉字和逗号，第 1 段不能接续第 0 段。
#include "../cpp/inverted.hpp"
#include <cassert>

int main() {
    InvertedIndex index({"𠮷，花花花", "花明月夜。明月"},
                        {"花", "花花", "明月", "明月夜", "月", "花花花花", "雪"});
    assert((*index.find("花花") == Postings{{0, 2}, {0, 3}}));
    assert((*index.find("明月") == Postings{{1, 1}, {1, 5}}));
    assert((*index.find("明月夜") == Postings{{1, 1}}));
    assert((*index.find("月") == Postings{{1, 2}, {1, 6}}));
    assert(index.find("花花花花")->empty());
    assert(index.find("雪")->empty());
    assert(index.find("霜") == nullptr);
}
