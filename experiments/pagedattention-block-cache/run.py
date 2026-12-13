"""Compare reserved KV slots and reuse physical blocks in a toy allocator."""

from collections import deque
from math import ceil
from platform import python_version


BLOCK_SIZE = 4
CONTIGUOUS_LIMIT = 12
LENGTHS = {"A": 3, "B": 7, "C": 10}


def allocate(length, free_blocks):
    count = ceil(length / BLOCK_SIZE)
    if count > len(free_blocks):
        raise ValueError("可用物理块不足")
    return [free_blocks.popleft() for _ in range(count)]


def main():
    free_blocks = deque([4, 1, 6, 0, 3, 5, 2, 7])
    tables = {name: allocate(length, free_blocks) for name, length in LENGTHS.items()}
    used = sum(LENGTHS.values())
    reserved = CONTIGUOUS_LIMIT * len(LENGTHS)
    paged = sum(map(len, tables.values())) * BLOCK_SIZE
    print(f"Python {python_version()}｜标准库｜每块 {BLOCK_SIZE} 个 KV 槽位")
    print(f"连续预留｜{reserved} 槽位｜有效 {used}｜空余 {reserved - used}")
    print(f"按需分块｜{paged} 槽位｜有效 {used}｜块尾空余 {paged - used}")
    print(f"逻辑块到物理块｜{tables}")
    assert (reserved, used, paged) == (36, 20, 24)

    released = tables.pop("B")
    free_blocks.extendleft(reversed(released))
    tables["D"] = allocate(8, free_blocks)
    print(f"B 完成后释放 {released}，长度 8 的 D 复用 {tables['D']}")
    active = [block for table in tables.values() for block in table]
    assert tables["D"] == released
    assert len(active) == len(set(active))
    assert sorted([*active, *free_blocks]) == list(range(8))


if __name__ == "__main__":
    main()
