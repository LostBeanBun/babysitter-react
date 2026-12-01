'use client'

import { useSyncExternalStore } from 'react'

const INTERVAL = 60_000

let now = Date.now()
let timer: number | null = null
const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  // 首个订阅者接管定时器：多个组件共用同一个 60s tick
  if (listeners.size === 1 && typeof window !== 'undefined') {
    now = Date.now()
    timer = window.setInterval(() => {
      now = Date.now()
      listeners.forEach((l) => l())
    }, INTERVAL)
  }
  return () => {
    listeners.delete(listener)
    // 最后一个订阅者卸载时清理定时器
    if (listeners.size === 0 && timer !== null && typeof window !== 'undefined') {
      window.clearInterval(timer)
      timer = null
    }
  }
}

function getSnapshot(): number {
  return now
}

/**
 * 共享分钟级当前时间戳：
 * 多个组件同时订阅时只维护一个全局定时器，最后一个订阅者卸载时自动清理。
 */
export function useNow(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
