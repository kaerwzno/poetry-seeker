#pragma once
#include <functional>
#include <vector>
namespace atlas {
// Compare(parent, child) 为真表示需要向上交换，支持大根堆和小根堆。
template <class T, class Compare = std::less<T>> class BinaryHeap {
    std::vector<T> items;
    Compare swapNeeded;

  public:
    explicit BinaryHeap(Compare cmp = Compare{}) : swapNeeded(cmp) {}
    bool empty() const { return items.empty(); }
    int size() const { return items.size(); }
    const T &top() const { return items.front(); }
    void push(T item) {
        int j = size();
        items.push_back(item);
        while (j > 0) {
            int i = (j - 1) / 2;
            if (!swapNeeded(items[i], items[j]))
                break;
            std::swap(items[i], items[j]);
            j = i;
        }
    }
    void pop() {
        items.front() = items.back();
        items.pop_back();
        int i = 0;
        while (2 * i + 1 < size()) {
            int j = 2 * i + 1;
            if (j + 1 < size() && swapNeeded(items[j], items[j + 1]))
                ++j;
            if (!swapNeeded(items[i], items[j]))
                break;
            std::swap(items[i], items[j]);
            i = j;
        }
    }
};
} // namespace atlas
