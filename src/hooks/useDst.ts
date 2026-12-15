'use client'

import { useSyncExternalStore } from 'react'
import { readDstEnabled, writeDstEnabled } from '@/utils/dst'

/**
 * 冬夏令时适配开关（模块级状态 + 订阅）：
 * 设置页切换后，统计 / 首页 / 记录页等订阅方立即按新口径重算。
 * 默认关闭，与 Vue 端 `useDst` 行为一致。
 */
let enabled = readDstEnabled()
const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot(): boolean {
  return enabled
}

/**
 * 服务端 / 构建期静态渲染时没有 localStorage，按默认关闭返回。
 *
 * 不能复用 getSnapshot：静态导出的 HTML 在构建期生成（此时开关为关闭），
 * 若水合阶段也用客户端快照，React 会保留构建期的 `aria-checked=false`，
 * 刷新后出现「开关显示关闭、实际已开启」的错位。
 */
function getServerSnapshot(): boolean {
  return false
}

/** 当前开关值（非组件场景直接读取，如纯函数默认参数） */
export function isDstEnabled(): boolean {
  return enabled
}

/** 设置并持久化冬夏令时适配开关 */
export function setDstEnabled(next: boolean): void {
  if (next === enabled) return
  enabled = next
  writeDstEnabled(next)
  listeners.forEach((listener) => listener())
}

/** 切换冬夏令时适配开关 */
export function toggleDstEnabled(): void {
  setDstEnabled(!enabled)
}

/** 订阅冬夏令时适配开关 */
export function useDst(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
