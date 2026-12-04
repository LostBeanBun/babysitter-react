/**
 * 通用数组工具：以单次遍历替代「复制 + 排序 + 取首项」的最近记录查找。
 */

/**
 * 取比较值最大的项。
 * 与 `[...items].sort((a, b) => valueOf(b) - valueOf(a))[0]` 行为一致：
 * 相同最大值时保留原数组中先出现的一项；空数组返回 undefined。
 */
export function maxBy<T>(items: readonly T[], valueOf: (item: T) => number): T | undefined {
  let best: T | undefined
  let bestValue = -Infinity
  for (const item of items) {
    const value = valueOf(item)
    if (value > bestValue) {
      best = item
      bestValue = value
    }
  }
  return best
}
