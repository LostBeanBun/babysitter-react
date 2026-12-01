/**
 * 设置页分享卡片：系统分享、取消、剪贴板降级与失败提示。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import i18n from '@/i18n'
import { click, flush, render, type RenderResult } from '@/test/render'
import ShareCard from './ShareCard'

const { copyText } = vi.hoisted(() => ({ copyText: vi.fn(async () => true) }))
vi.mock('@/utils/clipboard', () => ({ copyText }))

const t = (key: string) => i18n.t(key)
const shareUrl = () => `${window.location.origin}${window.location.pathname}`

function setShare(impl: (() => Promise<void>) | undefined) {
  Object.defineProperty(navigator, 'share', { configurable: true, value: impl })
}

let rendered: RenderResult | null = null

async function mountCard(): Promise<RenderResult> {
  rendered = render(<ShareCard />)
  await flush()
  return rendered
}

function shareButton(): Element {
  const btn = document.body.querySelector('button')
  if (!btn) throw new Error('未找到分享按钮')
  return btn
}

beforeEach(() => {
  copyText.mockReset()
  copyText.mockResolvedValue(true)
  setShare(undefined)
})

afterEach(() => {
  rendered?.unmount()
  rendered = null
  setShare(undefined)
  vi.restoreAllMocks()
})

describe('ShareCard', () => {
  it('系统分享可用时调用 share，且不再走剪贴板', async () => {
    const share = vi.fn(async () => {})
    setShare(share)
    await mountCard()
    click(shareButton())
    await flush()

    expect(share).toHaveBeenCalledWith({
      title: t('settings.shareTitle'),
      text: `${t('settings.shareText')} ${shareUrl()}`,
      url: shareUrl(),
    })
    expect(copyText).not.toHaveBeenCalled()
    expect(document.body.textContent).not.toContain(t('common.copied'))
  })

  it('用户取消系统分享时不降级复制', async () => {
    setShare(
      vi.fn(async () => {
        throw Object.assign(new Error('cancel'), { name: 'AbortError' })
      }),
    )
    await mountCard()
    click(shareButton())
    await flush()

    expect(copyText).not.toHaveBeenCalled()
    expect(document.body.textContent).not.toContain(t('settings.shareFallback'))
  })

  it('不支持系统分享时复制链接并提示', async () => {
    await mountCard()
    click(shareButton())
    await flush()

    expect(copyText).toHaveBeenCalledWith(`${t('settings.shareText')} ${shareUrl()}`)
    expect(document.body.textContent).toContain(t('common.copied'))
  })

  it('复制失败时展示可手动复制的链接', async () => {
    copyText.mockResolvedValue(false)
    await mountCard()
    click(shareButton())
    await flush()

    expect(document.body.textContent).toContain(`${t('settings.shareFallback')} ${shareUrl()}`)
  })
})
