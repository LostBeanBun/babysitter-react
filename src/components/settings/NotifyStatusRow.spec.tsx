/**
 * 通知权限状态行：五种状态的文案与色调。
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import i18n from '@/i18n'
import { flush, render, type RenderResult } from '@/test/render'
import type { NotifyStatus } from '@/services/notification'
import NotifyStatusRow from './NotifyStatusRow'

const t = (key: string) => i18n.t(key)

const CASES: { status: NotifyStatus; text: string; tone: string }[] = [
  { status: 'granted', text: 'settings.notifyGranted', tone: 'ok' },
  { status: 'default', text: 'settings.notifyDefault', tone: 'warn' },
  { status: 'denied', text: 'settings.notifyDenied', tone: 'danger' },
  { status: 'ios-install', text: 'settings.notifyIosInstall', tone: 'warn' },
  { status: 'unsupported', text: 'settings.notifyUnsupported', tone: 'muted' },
]

let rendered: RenderResult | null = null

async function mountRow(status: NotifyStatus): Promise<void> {
  rendered = render(<NotifyStatusRow status={status} />)
  await flush()
}

beforeEach(() => {
  document.body.innerHTML = ''
})

afterEach(() => {
  rendered?.unmount()
  rendered = null
})

describe('NotifyStatusRow', () => {
  it.each(CASES)('$status 显示对应文案与色调', async ({ status, text, tone }) => {
    await mountRow(status)
    expect(document.body.textContent).toContain(t(text))
    expect(document.body.querySelector('[class*="notify-status"]')!.className).toContain(
      `notify-status--${tone}`,
    )
  })
})
