/**
 * 悬浮计时球：内容、定位变量、拖拽 / 离场类与手势事件。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { flush, render, type RenderResult } from '@/test/render'
import FloatingBall, { type FloatingBallProps } from './FloatingBall'

let rendered: RenderResult | null = null

async function mountBall(overrides: Partial<FloatingBallProps> = {}): Promise<void> {
  rendered = render(
    <FloatingBall
      icon="🍼"
      label="喂养中"
      time="21:30"
      posX={120}
      posY={80}
      color="#e8906c"
      bg="rgba(232, 144, 108, 0.12)"
      {...overrides}
    />,
  )
  await flush()
}

beforeEach(() => {
  document.body.innerHTML = ''
})

afterEach(() => {
  rendered?.unmount()
  rendered = null
})

describe('FloatingBall', () => {
  it('渲染图标、类别与时间，并写入位置与配色变量', async () => {
    await mountBall()
    const ball = document.body.querySelector<HTMLElement>('[class*="floating-ball"]')!
    expect(ball.textContent).toContain('🍼')
    expect(ball.textContent).toContain('喂养中')
    expect(ball.textContent).toContain('21:30')
    expect(ball.style.top).toBe('80px')
    expect(ball.style.left).toBe('120px')
    expect(ball.style.getPropertyValue('--ball-color')).toBe('#e8906c')
  })

  it('dragging / leaving 附加对应类名', async () => {
    await mountBall({ dragging: true, leaving: true })
    const ball = document.body.querySelector<HTMLElement>('[class*="floating-ball"]')!
    expect(ball.className).toContain('dragging')
    expect(ball.className).toContain('leaving')
  })

  it('点击球触发 onClick', async () => {
    const onClick = vi.fn()
    await mountBall({ onClick })
    document.body.querySelector<HTMLElement>('[class*="floating-ball"]')!.click()
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('指针按下与取消原样抛出事件', async () => {
    const onPointerDown = vi.fn()
    const onPointerCancel = vi.fn()
    await mountBall({ onPointerDown, onPointerCancel })
    const ball = document.body.querySelector<HTMLElement>('[class*="floating-ball"]')!
    ball.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 20 }))
    ball.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true }))
    expect(onPointerDown).toHaveBeenCalledTimes(1)
    expect(onPointerCancel).toHaveBeenCalledTimes(1)
  })
})
