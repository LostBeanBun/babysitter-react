import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act } from 'react'
import { renderHook } from '@/test/render'
import { useNow } from './useNow'

describe('useNow', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-29T10:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('多个订阅者共享单个定时器，全部卸载后自动清理', () => {
    const setIntervalSpy = vi.spyOn(window, 'setInterval')
    const clearIntervalSpy = vi.spyOn(window, 'clearInterval')

    const a = renderHook(() => useNow())
    const b = renderHook(() => useNow())
    expect(setIntervalSpy).toHaveBeenCalledTimes(1)
    expect(a.result.current).toBe(Date.now())
    expect(b.result.current).toBe(Date.now())

    act(() => {
      vi.advanceTimersByTime(60_000)
    })
    expect(a.result.current).toBe(Date.now())
    expect(b.result.current).toBe(Date.now())

    // 仅卸载第一个订阅者时不清理定时器
    a.unmount()
    expect(clearIntervalSpy).not.toHaveBeenCalled()

    // 最后一个订阅者卸载后清理定时器
    b.unmount()
    expect(clearIntervalSpy).toHaveBeenCalledTimes(1)
  })
})
