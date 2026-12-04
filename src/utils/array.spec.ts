import { describe, it, expect } from 'vitest'
import { maxBy } from './array'

describe('maxBy', () => {
  it('返回比较值最大的项，空数组返回 undefined', () => {
    expect(maxBy([], (x: number) => x)).toBeUndefined()
    expect(maxBy([3, 1, 4, 2], (x) => x)).toBe(4)
  })

  it('相同最大值时保留先出现的项', () => {
    const items = [
      { id: 'a', time: 10 },
      { id: 'b', time: 20 },
      { id: 'c', time: 20 },
    ]
    expect(maxBy(items, (x) => x.time)?.id).toBe('b')
  })

  it('支持负数比较值且不修改原数组', () => {
    const items = [-5, -1, -3]
    const copy = [...items]
    expect(maxBy(items, (x) => x)).toBe(-1)
    expect(items).toEqual(copy)
  })
})
