#!/usr/bin/env node
/**
 * 真实浏览器回归冒烟（两端仓库各持一份，逻辑一致）
 *
 * 覆盖 AGENTS.md「回归核查」要求的固定清单：
 *   今日照护卡布局（标题在图标下方、水平居中、不裁切）· 提醒横幅点击直达弹窗
 *   提醒配置按宝宝隔离（旧版配置迁移、作用域提示、只写当前宝宝的键）· 首页「值得留意」异常卡
 *   今日 / 记录 / 统计 / 设置 四页浅色 + 深色巡检 · 统计三 tab 切换 · 图表与儿保报告 PNG 导出
 *   prefers-reduced-motion: reduce 下布局与静态兜底 · 全程无 console / pageerror
 *
 * 用法（先起 dev server）：
 *   npm run smoke                      # 默认 APP=vue，http://127.0.0.1:5173
 *   APP=react npm run smoke            # http://localhost:3000
 *   BASE_URL=http://127.0.0.1:4173 APP=vue npm run smoke   # 也可指向 preview / 线上
 *   HEADED=1 npm run smoke             # 有头模式，便于观察
 *   CHROME_PATH=/path/to/chrome npm run smoke
 *
 * 截图与结果写入 e2e/.artifacts/<APP>/（已 gitignore）。
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const APP = (process.env.APP ?? 'vue').toLowerCase()
const IS_REACT = APP === 'react'
const BASE_URL = process.env.BASE_URL ?? (IS_REACT ? 'http://localhost:3000' : 'http://127.0.0.1:5173')
const OUT_DIR = join(ROOT, 'e2e', '.artifacts', APP)
const HEADED = process.env.HEADED === '1'
const ROUTES = IS_REACT
  ? { home: '/', log: '/log', stats: '/stats', settings: '/settings' }
  : { home: '/', log: '/#/log', stats: '/#/stats', settings: '/#/settings' }
/** 统计页四个视图 tab 的可见文案（冒烟固定按中文口径定位） */
const TABS = { summary: '总览', trend: '趋势', compare: '对比', monthly: '月报' }
/** 与 src/db 的 store 名称保持一致；缺失时会先让应用重建库 */
const STORES = [
  'babies',
  'feedings',
  'diapers',
  'pumpings',
  'sleeps',
  'growths',
  'solidFoods',
  'medications',
  'vaccinations',
  'temperatures',
  'milestones',
]
const CARE_SECTION = 'section[aria-labelledby="care-title"]'
const NOISE = [/WebSocket/i, /Download the React DevTools/i, /\[HMR\]/i, /\[Fast Refresh\]/i, /favicon/i, /preload.*was not used/i]

const results = []
const errors = []
const check = (name, pass, detail = '') => {
  results.push({ name, pass, detail })
  console.log(`  ${pass ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`)
}

const localDate = (ts) => {
  const d = new Date(ts)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 时间戳 → datetime-local 输入值（含秒，与表单 step=1 对齐） */
const localDateTime = (ts) => {
  const d = new Date(ts)
  const pad = (n) => String(n).padStart(2, '0')
  return `${localDate(ts)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

/** 种入一份可复现的数据：2 月龄宝宝 + 4h 前喂养 / 2h 前睡眠 / 4h 前尿布 + 跨零点睡眠（昨 20:00 → 今 01:00） */
async function seed(page, now) {
  await page.goto(`${BASE_URL}${ROUTES.home}`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1200)

  const missing = await page.evaluate(async (stores) => {
    const open = () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('babysitter')
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
      })
    const db = await open()
    const absent = stores.filter((name) => !db.objectStoreNames.contains(name))
    db.close()
    return absent
  }, STORES)

  if (missing.length) {
    // 应用还没建库（或库版本过旧）：删库后让应用按自己的 schema 重建
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          const req = indexedDB.deleteDatabase('babysitter')
          req.onsuccess = req.onerror = req.onblocked = () => resolve()
        }),
    )
    await page.reload({ waitUntil: 'networkidle' })
    await page.waitForTimeout(1200)
  }

  const birthDate = localDate(now - 60 * 86400_000)
  await page.evaluate(
    async ({ now, birthDate }) => {
      const open = () =>
        new Promise((resolve, reject) => {
          const req = indexedDB.open('babysitter')
          req.onsuccess = () => resolve(req.result)
          req.onerror = () => reject(req.error)
        })
      const db = await open()
      const stores = Array.from(db.objectStoreNames)
      const tx = db.transaction(stores, 'readwrite')
      for (const name of stores) tx.objectStore(name).clear()
      const put = (name, value) => tx.objectStore(name).put(value)

      put('babies', {
        id: 1,
        name: '小糯米',
        gender: 'girl',
        birthDate,
        avatar: '👶',
        avatarColor: '#F2A28C',
        createdAt: now,
      })
      const feedStart = Math.floor((now - 4 * 3600_000) / 60000) * 60000
      put('feedings', {
        id: 1,
        babyId: 1,
        type: 'bottle_formula',
        startTime: feedStart,
        endTime: feedStart + 20 * 60_000,
        amount: 120,
        createdAt: now,
        updatedAt: now,
      })
      put('sleeps', {
        id: 1,
        babyId: 1,
        type: 'nap',
        startTime: now - 2 * 3600_000,
        endTime: now - 1.5 * 3600_000,
        duration: 30 * 60_000,
        createdAt: now,
        updatedAt: now,
      })
      // 跨零点睡眠：昨天 20:00 → 今天 01:00，今日部分应为 1 小时（1.9.4 回归点）
      const today = new Date(now)
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
      put('sleeps', {
        id: 2,
        babyId: 1,
        type: 'nap',
        startTime: todayStart - 4 * 3600_000,
        endTime: todayStart + 3600_000,
        duration: 5 * 3600_000,
        createdAt: now,
        updatedAt: now,
      })
      put('diapers', { id: 1, babyId: 1, type: 'wet', time: now - 4 * 3600_000, createdAt: now, updatedAt: now })

      // 1.16.0 异常提示卡数据：近 3 个完整自然日明显少于前 7 个完整自然日（喂养 4→1 次/天、尿布 5→2 次/天）
      const dayAt = (daysAgo, hour) => {
        const d = new Date(now)
        return new Date(d.getFullYear(), d.getMonth(), d.getDate() - daysAgo, hour, 0, 0, 0).getTime()
      }
      for (let d = 1; d <= 3; d++) {
        put('feedings', {
          id: 200 + d,
          babyId: 1,
          type: 'bottle_formula',
          startTime: dayAt(d, 8),
          amount: 120,
          createdAt: now,
          updatedAt: now,
        })
        for (let i = 0; i < 2; i++) {
          put('diapers', {
            id: 300 + d * 10 + i,
            babyId: 1,
            type: 'wet',
            time: dayAt(d, 9 + i * 6),
            createdAt: now,
            updatedAt: now,
          })
        }
      }
      for (let d = 4; d <= 10; d++) {
        for (let i = 0; i < 4; i++) {
          put('feedings', {
            id: 400 + d * 10 + i,
            babyId: 1,
            type: 'bottle_formula',
            startTime: dayAt(d, 8 + i * 4),
            amount: 120,
            createdAt: now,
            updatedAt: now,
          })
        }
        for (let i = 0; i < 5; i++) {
          put('diapers', {
            id: 500 + d * 10 + i,
            babyId: 1,
            type: 'wet',
            time: dayAt(d, 7 + i * 3),
            createdAt: now,
            updatedAt: now,
          })
        }
      }

      await new Promise((resolve, reject) => {
        tx.oncomplete = resolve
        tx.onerror = () => reject(tx.error)
      })
      db.close()

      localStorage.setItem('babysitter.activeBabyId', '1')
      localStorage.setItem('babysitter.locale', 'zh-CN')
      localStorage.setItem('babysitter.theme', 'light')
      localStorage.setItem(
        'babysitter.reminders',
        JSON.stringify({
          feed: { enabled: true, intervalHours: 3 },
          sleep: { enabled: true, time: '20:00', intervalHours: 1 },
          medication: { enabled: false, intervalHours: 8 },
          vaccination: { enabled: false },
          diaper: { enabled: true, intervalHours: 3 },
          quiet: { enabled: false, start: '22:00', end: '07:00' },
        }),
      )
      localStorage.setItem('active_records', '[]')
    },
    { now, birthDate },
  )

  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForSelector(CARE_SECTION, { timeout: 20000 })
  await page.waitForTimeout(400)
}

/** 屏蔽 Next.js 开发浮层等与页面无关的遮罩 */
async function settle(page) {
  await page.waitForTimeout(400)
  await page.addStyleTag({ content: 'nextjs-portal{display:none!important}' }).catch(() => {})
}

/** 照护卡三行的几何与样式：标题必须在图标下方且水平居中 */
async function readCareLayout(page) {
  return page.locator(CARE_SECTION).evaluate((section) => {
    const rows = Array.from(section.querySelectorAll('[class*="care-row"]'))
    return rows.map((row) => {
      const icon = row.querySelector('[class*="care-icon"]')
      const label = row.querySelector('[class*="care-label"]')
      const value = row.querySelector('[class*="care-value"]')
      const hint = row.querySelector('[class*="care-hint"]')
      if (!icon || !label || !value) return { label: label?.textContent?.trim() ?? '', incomplete: true }
      const ir = icon.getBoundingClientRect()
      const lr = label.getBoundingClientRect()
      const style = getComputedStyle(label)
      return {
        label: label.textContent.trim(),
        hint: hint?.textContent?.trim() ?? '',
        underIcon: lr.top >= ir.bottom - 1,
        centered: Math.abs(lr.left + lr.width / 2 - (ir.left + ir.width / 2)) <= 1.5,
        clipped: label.scrollWidth > label.clientWidth + 1,
        fontSize: style.fontSize,
        valueVisible: value.getBoundingClientRect().width > 0,
      }
    })
  })
}

/**
 * 点击统计页 tab 并确认 aria-selected 真的生效。
 * 路由组件懒加载 / hydration 未完成时首次点击可能被吞（1.12.1 冒烟偶发），因此重试。
 */
async function clickTab(page, label, attempts = 3) {
  const tab = page.getByRole('tab', { name: label, exact: true }).first()
  try {
    await tab.waitFor({ state: 'visible', timeout: 15000 })
  } catch {
    return false
  }
  for (let i = 0; i < attempts; i++) {
    await tab.click({ timeout: 10000 }).catch(() => {})
    try {
      await page.waitForFunction(
        (name) => {
          const el = Array.from(document.querySelectorAll('[role="tab"]')).find(
            (node) => node.textContent?.trim() === name,
          )
          return el?.getAttribute('aria-selected') === 'true'
        },
        label,
        { timeout: 3000 },
      )
      return true
    } catch {
      await page.waitForTimeout(400)
    }
  }
  return false
}

/** 四页巡检：文案无 undefined / NaN / [object Object]，统计页逐个切 tab 并记录图表 / 对比数据 */
async function sweep(page, theme) {
  const pages = {}
  for (const [name, route] of Object.entries(ROUTES)) {
    await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' })
    await settle(page)
    // 哈希路由只改 hash 不会整页刷新，懒加载路由组件需要额外等待
    await page.waitForTimeout(600)
    let tabs = null
    if (name === 'stats') {
      const trendSelected = await clickTab(page, TABS.trend)
      await page
        .locator('canvas')
        .first()
        .waitFor({ state: 'attached', timeout: 8000 })
        .catch(() => {})
      const canvases = await page.locator('canvas').count()

      const compareSelected = await clickTab(page, TABS.compare)
      const compareItems = page.locator('[class*="compare-item"]')
      await compareItems
        .first()
        .waitFor({ state: 'visible', timeout: 8000 })
        .catch(() => {})
      const compareTexts = await compareItems.allInnerTexts()
      const compareSub = await page
        .locator('[class*="overview-sub"]')
        .first()
        .innerText()
        .catch(() => '')
      // tab 高亮有 --dur-slow 的 background-color 过渡，等它结束再截图 / 读计算样式
      await page.waitForTimeout(600)
      const tabStyles = await page.evaluate(() =>
        Array.from(document.querySelectorAll('[role="tab"]')).map((el) => {
          const style = getComputedStyle(el)
          return {
            label: el.textContent?.trim() ?? '',
            selected: el.getAttribute('aria-selected') === 'true',
            background: style.backgroundColor,
            color: style.color,
          }
        }),
      )
      await page.screenshot({ path: join(OUT_DIR, `${theme}-stats-compare.png`), fullPage: true })

      // 月报（1.15.0）：汇总 / 日均环比 / 月份切换 / 打印按钮
      const monthlySelected = await clickTab(page, TABS.monthly)
      // 环比行用「上月日均」文本定位，避免 [class*="month-row"] 同时命中 label / daily 等子元素
      const monthRows = page.locator('[class*="month-row-prev"]')
      await monthRows
        .first()
        .waitFor({ state: 'visible', timeout: 8000 })
        .catch(() => {})
      const monthRowTexts = await monthRows.allInnerTexts()
      const monthSummaryCount = await page.locator('[class*="summary-item"]').count()
      const monthSub = (
        await page
          .locator('[class*="overview-sub"]')
          .first()
          .innerText()
          .catch(() => '')
      ).trim()
      const monthLabel = (
        await page
          .locator('[class*="month-label"]')
          .first()
          .innerText()
          .catch(() => '')
      ).trim()
      const careCount = await page.locator('[class*="care-item"]').count()
      const printBtnCount = await page.getByRole('button', { name: /打印/ }).count()
      await page.getByRole('button', { name: '上一个月' }).click()
      await page.waitForTimeout(400)
      const prevLabel = (
        await page
          .locator('[class*="month-label"]')
          .first()
          .innerText()
          .catch(() => '')
      ).trim()
      const backBtn = page.getByRole('button', { name: '回到本月' })
      const backVisible = await backBtn.isVisible().catch(() => false)
      if (backVisible) await backBtn.click()
      await page.waitForTimeout(400)
      const backLabel = (
        await page
          .locator('[class*="month-label"]')
          .first()
          .innerText()
          .catch(() => '')
      ).trim()
      // 汇总数字有 600ms 的 CountUp 动画：等它结束再截图，避免截到中间值
      await page.waitForTimeout(1000)
      const monthlyTabStyles = await page.evaluate(() =>
        Array.from(document.querySelectorAll('[role="tab"]')).map((el) => {
          const style = getComputedStyle(el)
          return {
            label: el.textContent?.trim() ?? '',
            selected: el.getAttribute('aria-selected') === 'true',
            background: style.backgroundColor,
            color: style.color,
          }
        }),
      )
      await page.screenshot({ path: join(OUT_DIR, `${theme}-stats-monthly.png`), fullPage: true })

      // 回到「趋势」，让主截图继续记录图表状态
      await clickTab(page, TABS.trend)
      // 图表有入场动画（默认 1000ms）：等动画结束再截图，截图才可逐字节比对
      await page.waitForTimeout(1200)
      tabs = {
        trendSelected,
        compareSelected,
        canvases,
        compareTexts,
        compareSub: compareSub.trim(),
        tabStyles,
        monthlySelected,
        monthRowTexts,
        monthSummaryCount,
        monthSub,
        monthLabel,
        prevLabel,
        backLabel,
        backVisible,
        careCount,
        printBtnCount,
        monthlyTabStyles,
      }
    }
    const info = await page.evaluate(() => {
      const text = document.body.innerText.replace(/\s+/g, ' ').trim()
      return {
        length: text.length,
        broken: /undefined|NaN|\[object Object\]/.test(text),
        canvases: document.querySelectorAll('canvas').length,
      }
    })
    pages[name] = tabs ? { ...info, canvases: tabs.canvases, tabs } : info
    await page.screenshot({ path: join(OUT_DIR, `${theme}-${name}.png`), fullPage: true })
  }
  return pages
}

async function closeDialog(page) {
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  if (await page.locator('[role="dialog"]').count()) {
    await page.goto(`${BASE_URL}${ROUTES.home}`, { waitUntil: 'networkidle' })
    await page.waitForSelector(CARE_SECTION, { timeout: 20000 })
  }
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true })
  const chromePath = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  const launch = existsSync(chromePath)
    ? { executablePath: chromePath, headless: !HEADED }
    : { channel: 'chrome', headless: !HEADED }
  const browser = await chromium.launch(launch)
  const context = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 })
  const page = await context.newPage()
  // 记录长延时唤醒（>=5s）：提醒循环改为按到期时间 setTimeout 后，应出现 5 分钟级别的单次唤醒，
  // 而不是固定 60 秒轮询（旧实现为 setInterval(60_000)，不会产生长延时）
  await page.addInitScript(() => {
    const original = window.setTimeout
    window.__wakeDelays = []
    window.setTimeout = function (fn, delay, ...args) {
      if (typeof delay === 'number' && delay >= 5000 && window.__wakeDelays.length < 200) {
        window.__wakeDelays.push(delay)
      }
      return original.call(window, fn, delay, ...args)
    }
  })
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
  page.on('console', (message) => {
    if (message.type() !== 'error') return
    const text = message.text()
    // 资源加载失败的文案不含地址，补上来源 URL 才能定位（NOISE 也要一并匹配地址，如 favicon）
    const from = message.location().url
    const full = from ? `${text} @ ${from}` : text
    if (NOISE.some((pattern) => pattern.test(full))) return
    errors.push(`console: ${full}`)
  })
  /** 失败请求的 URL：console 里的 404 文案不带地址，定位问题时需要原始地址 */
  const failedRequests = []
  context.on('response', (response) => {
    if (response.status() >= 400) failedRequests.push(`http ${response.status()} ${response.url()}`)
  })

  const now = Date.now()
  console.log(`[smoke] ${APP} → ${BASE_URL}`)

  await seed(page, now)

  // 提醒配置按宝宝隔离（1.16.0 回归点）：旧版全局配置首次读取时迁移给当前宝宝
  const reminderStore = await page.evaluate(() => ({
    scoped: localStorage.getItem('babysitter.reminders.1'),
    migrated: localStorage.getItem('babysitter.remindersMigrated'),
  }))
  let scopedCfg = null
  try {
    scopedCfg = reminderStore.scoped ? JSON.parse(reminderStore.scoped) : null
  } catch {
    scopedCfg = null
  }
  check(
    '旧版提醒配置迁移到当前宝宝（按 babyId 存储）',
    scopedCfg?.feed?.enabled === true &&
      scopedCfg?.diaper?.enabled === true &&
      reminderStore.migrated === '1',
    `reminders.1=${reminderStore.scoped ? '有' : '无'} · migrated=${reminderStore.migrated ?? '无'}`,
  )

  // 提醒精确调度（1.16.16 回归点）：无通知权限时按 5 分钟重试，不再是每分钟空转
  let wakeDelays = []
  for (let i = 0; i < 10; i++) {
    wakeDelays = await page.evaluate(() => window.__wakeDelays ?? [])
    if (wakeDelays.some((delay) => delay >= 300000)) break
    await page.waitForTimeout(200)
  }
  check(
    '提醒循环按到期时间唤醒（不再 60 秒轮询）',
    wakeDelays.some((delay) => delay >= 300000),
    `最长 ${Math.max(0, ...wakeDelays)}ms · 记录 ${wakeDelays.length} 次`,
  )

  const rows = await readCareLayout(page)
  check('照护卡三行齐全', rows.length === 3, `实际 ${rows.length} 行：${rows.map((row) => row.label).join(' / ')}`)
  check('照护卡标题在图标下方', rows.length > 0 && rows.every((row) => row.underIcon))
  check('照护卡标题水平居中（±1.5px）', rows.length > 0 && rows.every((row) => row.centered))
  check('照护卡标题未被裁切', rows.length > 0 && rows.every((row) => !row.clipped))
  check('照护卡数值可见', rows.length > 0 && rows.every((row) => row.valueVisible), `标题字号 ${rows[0]?.fontSize ?? '-'}`)
  // 1.9.4 回归点：跨零点睡眠必须计入今日（昨 20:00 → 今 01:00 应算 1 小时，修复前为 0）
  const sleepRow = rows.find((row) => row.label.includes('睡眠'))
  check(
    '今日睡眠计入跨零点部分',
    Boolean(sleepRow && sleepRow.hint.includes('1小时')),
    sleepRow?.hint ?? '未找到睡眠行',
  )
  await page.screenshot({ path: join(OUT_DIR, 'light-home.png'), fullPage: true })

  // 提醒横幅 → 点击直达「添加记录」弹窗（1.9.0 回归点）
  const banners = page.locator('[class*="reminder-banner"]')
  const bannerCount = await banners.count()
  check('首页提醒横幅已渲染', bannerCount > 0, `${bannerCount} 条`)
  let opened = 0
  for (let i = 0; i < Math.min(bannerCount, 3); i++) {
    const banner = banners.nth(i)
    if (!(await banner.isVisible())) continue
    await banner.click()
    await page.waitForTimeout(500)
    if (await page.locator('[role="dialog"]').count()) opened++
    await closeDialog(page)
  }
  check('横幅点击直达表单', bannerCount === 0 || opened > 0, `${opened}/${Math.min(bannerCount, 3)} 条弹出弹窗`)

  // 「值得留意」异常提示卡（1.16.0 回归点）：近 3 天 vs 前 7 天日均对比
  await page.goto(`${BASE_URL}${ROUTES.home}`, { waitUntil: 'networkidle' })
  await page.waitForSelector(CARE_SECTION, { timeout: 20000 })
  await settle(page)
  const anomalyCard = page.locator('[class*="anomaly-card"]').first()
  await anomalyCard.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
  const anomalyVisible = await anomalyCard.isVisible().catch(() => false)
  check('首页「值得留意」异常卡已渲染', anomalyVisible)
  const anomalyTitle = anomalyVisible
    ? (await anomalyCard.locator('[class*="anomaly-title"]').first().innerText()).trim()
    : ''
  check('异常卡标题为「值得留意」', anomalyTitle === '值得留意', anomalyTitle || '未渲染')
  const anomalyRows = anomalyVisible ? await anomalyCard.locator('[class*="anomaly-row"]').allInnerTexts() : []
  check(
    '异常卡列出喂养 / 尿布下降且带百分比',
    anomalyRows.some((text) => text.includes('喂养')) &&
      anomalyRows.some((text) => text.includes('尿布')) &&
      anomalyRows.every((text) => text.includes('%')),
    anomalyRows.map((text) => text.replace(/\s+/g, ' ')).join(' | ') || '无提示行',
  )
  const anomalyNote = anomalyVisible
    ? (await anomalyCard.locator('[class*="anomaly-note"]').first().innerText()).trim()
    : ''
  check('异常卡注明不构成医疗建议', anomalyNote.includes('不构成医疗建议'), anomalyNote || '无说明')
  await page.screenshot({ path: join(OUT_DIR, 'light-home-anomaly.png'), fullPage: true })

  if (anomalyVisible) {
    await anomalyCard.getByRole('button', { name: '查看统计' }).click()
    // 等真实跳转完成：CI 冷启动时 Next 首次按需编译 /stats 可能超过 1s
    const jumped = await page
      .waitForURL(/stats/, { timeout: 15000 })
      .then(() => true)
      .catch(() => false)
    check('异常卡「查看统计」跳到统计页', jumped, page.url())
  }
  await page.goto(`${BASE_URL}${ROUTES.home}`, { waitUntil: 'networkidle' })
  await page.waitForSelector(CARE_SECTION, { timeout: 20000 })

  // 深色
  await page.evaluate(() => localStorage.setItem('babysitter.theme', 'dark'))
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForSelector(CARE_SECTION, { timeout: 20000 })
  await settle(page)
  const darkRows = await readCareLayout(page)
  check('深色下照护卡布局不变', darkRows.length === 3 && darkRows.every((row) => row.underIcon && row.centered))
  const darkPages = await sweep(page, 'dark')

  // 浅色四页
  await page.evaluate(() => localStorage.setItem('babysitter.theme', 'light'))
  await page.goto(`${BASE_URL}${ROUTES.home}`, { waitUntil: 'networkidle' })
  await page.waitForSelector(CARE_SECTION, { timeout: 20000 })
  const lightPages = await sweep(page, 'light')

  for (const [theme, pages] of [
    ['浅色', lightPages],
    ['深色', darkPages],
  ]) {
    const broken = Object.entries(pages).filter(([, info]) => info.broken || info.length < 20)
    check(`${theme}四页文案正常`, broken.length === 0, broken.map(([name]) => name).join(' / ') || '今日 / 记录 / 统计 / 设置')
    check(`${theme}统计图表已渲染`, pages.stats.canvases > 0, `${pages.stats.canvases} 个 canvas`)
    const tabs = pages.stats.tabs
    check(`${theme}统计「趋势」tab 切换生效`, Boolean(tabs?.trendSelected))
    check(`${theme}统计「对比」tab 切换生效`, Boolean(tabs?.compareSelected))
    const compareLabels = ['总奶量', '睡眠时长']
    const missingLabels = compareLabels.filter((label) => !tabs?.compareTexts.some((text) => text.includes(label)))
    check(
      `${theme}对比面板指标行齐全`,
      (tabs?.compareTexts.length ?? 0) >= compareLabels.length && missingLabels.length === 0,
      `${tabs?.compareTexts.length ?? 0} 行 · ${tabs?.compareSub ?? '无副标题'}`,
    )
    check(
      `${theme}对比副标题为「上一周期」口径`,
      Boolean(tabs?.compareSub.includes('上一周期')),
      tabs?.compareSub ?? '',
    )
    const activeTabs = tabs?.tabStyles.filter((tab) => tab.selected) ?? []
    check(
      `${theme}对比 tab 高亮生效（计算样式）`,
      activeTabs.length === 1 &&
        activeTabs[0].label === TABS.compare &&
        activeTabs[0].background !== 'rgba(0, 0, 0, 0)',
      activeTabs.map((tab) => `${tab.label} bg=${tab.background} color=${tab.color}`).join(' / ') || '无选中 tab',
    )

    // 月报（1.15.0）
    check(`${theme}统计「月报」tab 切换生效`, Boolean(tabs?.monthlySelected))
    check(
      `${theme}月报汇总项齐全`,
      (tabs?.monthSummaryCount ?? 0) >= 6,
      `${tabs?.monthSummaryCount ?? 0} 项 · ${tabs?.monthLabel ?? '无月份'} · ${tabs?.monthSub ?? '无副标题'}`,
    )
    // 本月按已过去的日子统计：月末未到来的日子不计入天数（否则日均会被稀释成一半）
    check(
      `${theme}月报天数截至今天`,
      (tabs?.monthSub ?? '').includes(`共 ${new Date().getDate()} 天`),
      tabs?.monthSub ?? '',
    )
    check(
      `${theme}月报环比按日均展示`,
      (tabs?.monthRowTexts.length ?? 0) >= 6 && tabs.monthRowTexts.every((text) => text.includes('上月日均')),
      `${tabs?.monthRowTexts.length ?? 0} 行`,
    )
    check(`${theme}月报照护洞察非空`, (tabs?.careCount ?? 0) > 0, `${tabs?.careCount ?? 0} 条`)
    check(`${theme}月报有打印 / 保存 PDF 按钮`, (tabs?.printBtnCount ?? 0) === 1)
    check(
      `${theme}月报可切到上月并回到本月`,
      Boolean(tabs?.backVisible) &&
        tabs.prevLabel !== tabs.monthLabel &&
        tabs.backLabel === tabs.monthLabel,
      `${tabs?.monthLabel ?? '-'} → ${tabs?.prevLabel ?? '-'} → ${tabs?.backLabel ?? '-'}`,
    )
    const monthlyActive = tabs?.monthlyTabStyles.filter((tab) => tab.selected) ?? []
    check(
      `${theme}月报 tab 高亮生效（计算样式）`,
      monthlyActive.length === 1 &&
        monthlyActive[0].label === TABS.monthly &&
        monthlyActive[0].background !== 'rgba(0, 0, 0, 0)',
      monthlyActive.map((tab) => `${tab.label} bg=${tab.background} color=${tab.color}`).join(' / ') ||
        '无选中 tab',
    )
  }

  // 小结跟随时间范围（1.10.0 回归点）：默认近 7 天，切换范围后标题同步变化
  await page.goto(`${BASE_URL}${ROUTES.stats}`, { waitUntil: 'networkidle' })
  await settle(page)
  await page.waitForTimeout(600)
  const defaultRange = await page.locator('#range-select').inputValue()
  check('统计页默认时间范围为近7天', defaultRange === '7d', defaultRange)
  const readInsightTitle = async () => {
    const el = page.locator('[class*="insight-title"]').first()
    if (!(await el.count())) return ''
    return (await el.innerText()).replace(/\s+/g, ' ').trim()
  }
  const weekTitle = await readInsightTitle()
  check('小结标题跟随默认范围（近7天）', weekTitle.includes('近7天'), weekTitle)
  await page.selectOption('#range-select', '30d')
  await page.waitForTimeout(800)
  const monthTitle = await readInsightTitle()
  check('切换范围后小结跟随变更（近30天）', monthTitle.includes('近30天'), monthTitle)
  const insightItems = await page.locator('[class*="insight-item"]').allInnerTexts()
  const staleItem = insightItems.find((text) => /前\s*7\s*天/.test(text))
  check(
    '小结条目不再写死「前 7 天」',
    insightItems.length > 0 && !staleItem,
    staleItem || insightItems[0]?.trim() || '无条目',
  )

  // 本月口径（1.16.47 回归点）：天数截至今天，日均不被月末未到来的日子稀释
  const dayOfMonth = new Date().getDate()
  await page.selectOption('#range-select', 'month')
  await page.waitForTimeout(800)
  const monthRangeSub = (await page.locator('[class*="overview-sub"]').first().innerText()).trim()
  check(
    '本月区间天数截至今天',
    monthRangeSub.includes(`共 ${dayOfMonth} 天`),
    monthRangeSub,
  )
  await page.selectOption('#range-select', '30d')
  await page.waitForTimeout(600)
  await page.screenshot({ path: join(OUT_DIR, 'light-stats-30d.png'), fullPage: true })

  // 儿保报告 PNG 导出（1.12.2 回归点）：按钮在「总览」tab，下载真实 PNG
  const reportBtn = page.getByRole('button', { name: /导出儿保报告图片/ })
  check('统计页有儿保报告导出按钮', (await reportBtn.count()) === 1)
  const [reportDownload] = await Promise.all([
    page.waitForEvent('download', { timeout: 30000 }),
    reportBtn.first().click(),
  ])
  const reportName = reportDownload.suggestedFilename()
  check(
    '报告文件名为 babysitter-report-日期.png',
    /^babysitter-report-\d{4}-\d{2}-\d{2}\.png$/.test(reportName),
    reportName,
  )
  const reportBuf = readFileSync(await reportDownload.path())
  // 留一份到 artifacts，便于人工核查排版
  await reportDownload.saveAs(join(OUT_DIR, 'report.png'))
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const isPng = reportBuf.subarray(0, 8).equals(pngMagic)
  // IHDR 宽高：720px 布局 × 2 倍缩放 = 1440 宽
  const reportWidth = isPng ? reportBuf.readUInt32BE(16) : 0
  const reportHeight = isPng ? reportBuf.readUInt32BE(20) : 0
  check(
    '报告 PNG 内容有效（签名 + 尺寸）',
    isPng && reportWidth === 1440 && reportHeight > 720,
    isPng ? `${reportWidth}×${reportHeight} · ${Math.round(reportBuf.length / 1024)} KB` : '非 PNG',
  )
  // 分享按钮按 Web Share 能力渲染（Chromium 桌面也支持 canShare，因此不能写死「不渲染」）
  const shareBtn = page.getByRole('button', { name: /分享儿保报告图片/ })
  const shareCapable = await page.evaluate(() => {
    try {
      if (typeof navigator.canShare !== 'function') return false
      return navigator.canShare({ files: [new File([new Blob()], 'r.png', { type: 'image/png' })] })
    } catch {
      return false
    }
  })
  const shareBtnCount = await shareBtn.count()
  check(
    '分享按钮按 Web Share 能力渲染',
    shareBtnCount === (shareCapable ? 1 : 0),
    `canShare=${shareCapable} · 按钮 ${shareBtnCount}`,
  )

  // 月报成长速度（1.15.0 回归点）：两次成长记录 → g/周 + WHO 百分位
  await page.evaluate(
    async ({ latest, earlier }) => {
      const open = () =>
        new Promise((resolve, reject) => {
          const req = indexedDB.open('babysitter')
          req.onsuccess = () => resolve(req.result)
          req.onerror = () => reject(req.error)
        })
      const db = await open()
      const tx = db.transaction('growths', 'readwrite')
      tx.objectStore('growths').put({
        id: 101,
        babyId: 1,
        date: earlier,
        weight: 5.2,
        height: 57.5,
        headCircumference: 38.8,
        createdAt: earlier,
        updatedAt: earlier,
      })
      tx.objectStore('growths').put({
        id: 102,
        babyId: 1,
        date: latest,
        weight: 5.8,
        height: 60,
        headCircumference: 39.4,
        createdAt: latest,
        updatedAt: latest,
      })
      await new Promise((resolve, reject) => {
        tx.oncomplete = resolve
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    },
    { latest: now - 4 * 86400_000, earlier: now - 24 * 86400_000 },
  )
  await page.goto(`${BASE_URL}${ROUTES.stats}`, { waitUntil: 'networkidle' })
  // 原生 IDB 写入不会被 Dexie liveQuery 感知，必须整页刷新后成长记录才会进入 store
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForTimeout(1200)
  await clickTab(page, TABS.monthly)
  // 汇总数字有 600ms 的 CountUp 动画：等动画与数据加载都稳定后再截图
  await page.waitForTimeout(1400)
  const velocityItems = page.locator('[class*="velocity-item"]')
  await velocityItems
    .first()
    .waitFor({ state: 'visible', timeout: 10000 })
    .catch(() => {})
  const velocityTexts = await velocityItems.allInnerTexts()
  check(
    '月报成长速度显示体重 g/周 与百分位',
    velocityTexts.some((text) => text.includes('g/周')) &&
      velocityTexts.some((text) => text.includes('百分位')),
    velocityTexts.map((text) => text.replace(/\s+/g, ' ')).join(' | ') || '无成长速度',
  )

  // 打印 / 保存 PDF（1.15.0 回归点）：按钮调用 window.print()，打印媒体下隐藏导航与控件
  await page.evaluate(() => {
    window.__printCalls = 0
    window.print = () => {
      window.__printCalls += 1
    }
  })
  await page.getByRole('button', { name: /打印/ }).click()
  await page.waitForTimeout(200)
  const printCalls = await page.evaluate(() => window.__printCalls)
  check('月报打印按钮调用 window.print()', printCalls === 1, `${printCalls} 次`)

  await page.emulateMedia({ media: 'print' })
  await page.waitForTimeout(300)
  const printState = await page.evaluate(() => {
    const hidden = (selector) => {
      const el = document.querySelector(selector)
      return !el || getComputedStyle(el).display === 'none'
    }
    const card = document.querySelector('.card')
    return {
      tabbar: hidden('[class*="tabbar"]'),
      header: hidden('[class*="page-header"]'),
      rangeRow: hidden('[class*="range-select-row"]'),
      tabs: hidden('[class*="overview-tabs"]'),
      monthLabelVisible: !hidden('[class*="month-label"]'),
      printBtn: hidden('[class*="report-btn"]'),
      printHint: hidden('[class*="print-hint"]'),
      cardBg: card ? getComputedStyle(card).backgroundColor : 'missing',
    }
  })
  await page.screenshot({ path: join(OUT_DIR, 'light-stats-monthly-print.png'), fullPage: true })
  await page.emulateMedia({ media: 'screen' })
  check(
    '打印样式隐藏 TabBar / 页头 / 操作控件，保留月份',
    printState.tabbar &&
      printState.header &&
      printState.rangeRow &&
      printState.tabs &&
      printState.monthLabelVisible &&
      printState.printBtn &&
      printState.printHint,
    JSON.stringify(printState),
  )
  check('打印样式卡片去底色', printState.cardBg === 'rgb(255, 255, 255)', printState.cardBg)

  await page.screenshot({ path: join(OUT_DIR, 'light-stats-monthly-growth.png'), fullPage: true })

  // 编辑成长记录回填（1.13.1 回归点）：头围必须回填，保存后不被清空
  await page.goto(`${BASE_URL}${ROUTES.log}`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1200)
  const growthDay = new Date(now)
  growthDay.setHours(0, 0, 0, 0)
  // 成长记录放在昨天：时间轴首屏只挂载前 10 个日期分组，更早的记录需要滚动才会渲染
  const growthDate = growthDay.getTime() - 1 * 86400_000
  await page.evaluate(async (date) => {
    const open = () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('babysitter')
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
      })
    const db = await open()
    const tx = db.transaction('growths', 'readwrite')
    tx.objectStore('growths').put({
      id: 1,
      babyId: 1,
      date,
      weight: 5.4,
      height: 59,
      headCircumference: 39.5,
      notes: '儿保体检',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    })
    await new Promise((resolve, reject) => {
      tx.oncomplete = resolve
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  }, growthDate)
  // 原生 IDB 写入不会被 Dexie liveQuery 感知，刷新一次让页面按库内容重建
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForTimeout(1200)
  const growthItem = page.locator('[class*="tl-item"]').filter({ hasText: '头围 39.5' }).first()
  await growthItem.waitFor({ state: 'visible', timeout: 20000 })
  check('记录页显示含头围的成长记录', true)
  // 记录页按日期筛选（1.16.42 回归点）：单日区间只命中当天，跨日记录被排除；清除后恢复
  const todayDate = new Date(now)
  const todayStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`
  await page.getByRole('button', { name: '按日期筛选' }).first().click()
  const dateInput = page.locator('input[type="date"]').first()
  await dateInput.fill(todayStr)
  await page.waitForTimeout(400)
  const growthHiddenByDate = await growthItem.isVisible().catch(() => false)
  check('按日期筛选只保留当天记录', growthHiddenByDate === false, `昨天成长记录可见=${growthHiddenByDate}`)
  await page.getByRole('button', { name: '清除日期筛选' }).first().click()
  await page.waitForTimeout(400)
  await growthItem.waitFor({ state: 'visible', timeout: 10000 })
  check('清除日期筛选后恢复全部记录', true)
  await page.getByRole('button', { name: '按日期筛选' }).first().click()
  await growthItem.click()
  const editDialog = page.locator('[role="dialog"]').filter({ hasText: '编辑记录' }).first()
  await editDialog.waitFor({ state: 'visible', timeout: 10000 })
  const editTitle = (await editDialog.locator('[class*="modal-title"]').innerText()).trim()
  check('成长记录打开的是编辑弹窗', editTitle === '编辑记录', editTitle)
  const headValue = await editDialog
    .locator('.form-field')
    .filter({ hasText: '头围' })
    .locator('input')
    .inputValue()
  check('编辑成长记录回填头围', headValue === '39.5', `头围=${headValue || '空'}`)
  await page.screenshot({ path: join(OUT_DIR, 'light-log-growth-edit.png'), fullPage: true })
  await editDialog.getByRole('button', { name: '取消' }).click()
  await page.waitForTimeout(400)

  // 记录页关键词搜索（1.17.0 新功能）：匹配备注、无结果空态、清除恢复
  const searchBox = page.getByRole('searchbox', { name: '搜索记录' }).first()
  check('记录页显示关键词搜索框', (await searchBox.count()) === 1)
  const logCountBeforeSearch = await page.locator('[class*="tl-item"]').count()
  await searchBox.fill('儿保体检')
  await page.waitForTimeout(300)
  const growthSearchVisible = await growthItem.isVisible().catch(() => false)
  const logCountAfterSearch = await page.locator('[class*="tl-item"]').count()
  check(
    '关键词搜索按备注命中年记录并过滤其他条目',
    growthSearchVisible && logCountAfterSearch === 1 && logCountAfterSearch < logCountBeforeSearch,
    `命中 ${logCountAfterSearch} / 搜索前 ${logCountBeforeSearch}`,
  )
  await searchBox.fill('不存在的关键词xyz')
  await page.waitForTimeout(300)
  const emptySearchText = await page
    .locator('[class*="empty-inline"]')
    .first()
    .innerText()
    .catch(() => '')
  check('搜索无结果展示无匹配空态', emptySearchText.includes('没有匹配的记录'), emptySearchText.replace(/\s+/g, ' '))
  await page.getByRole('button', { name: '清除搜索' }).first().click()
  await page.waitForTimeout(300)
  const logCountAfterClear = await page.locator('[class*="tl-item"]').count()
  check(
    '清除搜索后恢复全部记录',
    (await searchBox.inputValue()) === '' && logCountAfterClear === logCountBeforeSearch,
    `输入=${await searchBox.inputValue()} · ${logCountAfterClear}/${logCountBeforeSearch}`,
  )

  // 新增 → 删除 → 撤销（1.13.2 回归点）：删除分发与 3 秒撤销窗口的 UI 级链路
  await page.goto(`${BASE_URL}${ROUTES.home}`, { waitUntil: 'networkidle' })
  await settle(page)
  await page.locator('[class*="quick-actions"]').getByRole('button', { name: /体温/ }).click()
  const addDialog = page.locator('[role="dialog"]').filter({ hasText: '添加记录' }).first()
  await addDialog.waitFor({ state: 'visible', timeout: 10000 })
  await addDialog.locator('input[type="number"]').fill('37.6')
  await addDialog.getByRole('button', { name: '保存记录' }).click()
  await addDialog.waitFor({ state: 'hidden', timeout: 10000 })

  await page.goto(`${BASE_URL}${ROUTES.log}`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1000)
  const tempItem = page.locator('[class*="tl-item"]').filter({ hasText: '37.6℃' }).first()
  await tempItem.waitFor({ state: 'visible', timeout: 20000 })
  check('新增体温记录出现在记录页', true)

  await tempItem.locator('[class*="tl-delete"]').click()
  const deleteDialog = page.locator('[role="dialog"]').filter({ hasText: '删除记录' }).first()
  await deleteDialog.waitFor({ state: 'visible', timeout: 10000 })
  await deleteDialog.getByRole('button', { name: '确认删除' }).click()
  await page.waitForTimeout(300)
  const undoBtn = page.getByRole('button', { name: '撤销' }).first()
  check('删除后进入 3 秒撤销窗口', (await undoBtn.count()) === 1 && (await tempItem.count()) === 0)
  await undoBtn.click()
  await page.waitForTimeout(300)
  check('撤销后记录恢复', await tempItem.isVisible())

  await tempItem.locator('[class*="tl-delete"]').click()
  await deleteDialog.waitFor({ state: 'visible', timeout: 10000 })
  await deleteDialog.getByRole('button', { name: '确认删除' }).click()
  await page.waitForTimeout(3600)
  check('撤销窗口结束后真实删除', (await tempItem.count()) === 0)

  // 计时表单回归（1.13.3）：开始计时 → 悬浮球 → 结束记录，时长写入时间轴
  await page.goto(`${BASE_URL}${ROUTES.home}`, { waitUntil: 'networkidle' })
  await settle(page)
  await page.locator('[class*="quick-actions"]').getByRole('button', { name: /吸奶/ }).click()
  const pumpDialog = page.locator('[role="dialog"]').filter({ hasText: '添加记录' }).first()
  await pumpDialog.waitFor({ state: 'visible', timeout: 10000 })
  await pumpDialog.getByRole('button', { name: /开始记录/ }).click()
  await pumpDialog.waitFor({ state: 'hidden', timeout: 10000 })
  const ball = page.locator('[class*="floating-ball"]').first()
  await ball.waitFor({ state: 'visible', timeout: 10000 })
  check('开始吸奶计时后出现悬浮球', true)

  await ball.click()
  const timerDialog = page.locator('[role="dialog"]').filter({ hasText: '添加记录' }).first()
  await timerDialog.waitFor({ state: 'visible', timeout: 10000 })
  const timerInputs = timerDialog.locator('input[type="datetime-local"]')
  const timerStart = await timerInputs.first().inputValue()
  await timerInputs.nth(1).fill(localDateTime(new Date(timerStart).getTime() + 30 * 60_000))
  await timerDialog.getByRole('button', { name: /结束记录/ }).click()
  await timerDialog.waitFor({ state: 'hidden', timeout: 10000 })
  await page.waitForTimeout(800)

  const pumpItem = page.locator('[class*="tl-item"]').filter({ hasText: '30分钟' }).first()
  const pumpText = await pumpItem.innerText().catch(() => '')
  check('结束计时后记录写入 30 分钟时长', pumpText.includes('吸奶') && pumpText.includes('30分钟'), pumpText.replace(/\s+/g, ' '))
  const ballGone = await ball
    .waitFor({ state: 'detached', timeout: 5000 })
    .then(() => true)
    .catch(() => false)
  check('结束记录后悬浮球消失', ballGone)

  // 备份提醒可关闭且不立刻重现（1.11.0 回归点）：关闭后静默 1 天，设置页可永久关闭
  await page.evaluate(() => {
    localStorage.removeItem('babysitter.backupSnoozeUntil')
    localStorage.removeItem('babysitter.backupRemindEnabled')
    localStorage.removeItem('babysitter.lastBackupAt')
  })
  await page.goto(`${BASE_URL}${ROUTES.home}`, { waitUntil: 'networkidle' })
  await page.waitForSelector(CARE_SECTION, { timeout: 20000 })
  await settle(page)
  const backupBanner = page.locator('[class*="reminder-banner--backup"]').first()
  check('备份提醒条默认显示', await backupBanner.isVisible())
  await backupBanner.locator('[class*="rb-close"]').click()
  await page.waitForTimeout(500)
  check('关闭后备份提醒条消失', !(await backupBanner.isVisible()))
  const snoozeUntil = await page.evaluate(() => Number(localStorage.getItem('babysitter.backupSnoozeUntil')))
  check(
    '关闭写入 1 天静默截止时间',
    snoozeUntil > Date.now() + 20 * 3600_000,
    snoozeUntil ? new Date(snoozeUntil).toLocaleString() : '未写入',
  )
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForSelector(CARE_SECTION, { timeout: 20000 })
  await settle(page)
  check('刷新后备份提醒仍不出现', !(await backupBanner.isVisible()))

  // 设置页「首页备份提醒」开关：关闭后永久不提示，重新打开恢复
  await page.goto(`${BASE_URL}${ROUTES.settings}`, { waitUntil: 'networkidle' })
  await settle(page)
  const backupSwitch = page.locator('[class*="backup-remind"] [role="switch"]').first()
  check('设置页有「首页备份提醒」开关', (await backupSwitch.count()) === 1)
  await backupSwitch.click()
  await page.waitForTimeout(300)
  const remindOff = await page.evaluate(() => localStorage.getItem('babysitter.backupRemindEnabled'))
  check('关闭开关写入永久关闭', remindOff === '0', String(remindOff))
  // 清掉静默期，单独验证开关本身生效
  await page.evaluate(() => localStorage.removeItem('babysitter.backupSnoozeUntil'))
  await page.goto(`${BASE_URL}${ROUTES.home}`, { waitUntil: 'networkidle' })
  await page.waitForSelector(CARE_SECTION, { timeout: 20000 })
  await settle(page)
  check('永久关闭后不再提示备份', !(await backupBanner.isVisible()))
  await page.goto(`${BASE_URL}${ROUTES.settings}`, { waitUntil: 'networkidle' })
  await settle(page)
  await page.locator('[class*="backup-remind"] [role="switch"]').first().click()
  await page.waitForTimeout(300)
  const remindOn = await page.evaluate(() => localStorage.getItem('babysitter.backupRemindEnabled'))
  check('重新打开开关后恢复提醒', remindOn === '1', String(remindOn))

  // 提醒按宝宝隔离（1.16.0 回归点）：设置页说明作用域 + 关闭开关只写当前宝宝的键
  const scopeTip = page.locator('[class*="reminder-scope"]').first()
  const scopeText = (await scopeTip.count()) ? (await scopeTip.innerText()).trim() : ''
  check(
    '设置页提示提醒配置仅对当前宝宝生效',
    (await scopeTip.count()) === 1 && scopeText.includes('小糯米'),
    scopeText || '未渲染',
  )
  const feedRow = page.locator('[class*="reminder-block"]').filter({ hasText: '喂奶提醒' }).first()
  const feedSwitch = feedRow.locator('[role="switch"]').first()
  check('设置页有「喂奶提醒」开关', (await feedSwitch.count()) === 1)
  const readReminderKeys = () =>
    page.evaluate(() => {
      const parse = (key) => {
        try {
          return JSON.parse(localStorage.getItem(key) || 'null')
        } catch {
          return null
        }
      }
      return { scoped: parse('babysitter.reminders.1'), legacy: parse('babysitter.reminders') }
    })
  const beforeToggle = await readReminderKeys()
  await feedSwitch.click()
  await page.waitForTimeout(300)
  const afterToggle = await readReminderKeys()
  check(
    '关闭喂奶提醒只写入当前宝宝配置',
    beforeToggle.scoped?.feed?.enabled === true &&
      afterToggle.scoped?.feed?.enabled === false &&
      afterToggle.legacy?.feed?.enabled === true,
    `reminders.1 ${beforeToggle.scoped?.feed?.enabled} → ${afterToggle.scoped?.feed?.enabled} · 旧全局键 ${afterToggle.legacy?.feed?.enabled}`,
  )

  // 冬夏令时适配开关（1.16.47 回归点）：默认关闭，切换写入 localStorage，刷新后开关与口径一致
  const dstRow = page.locator('[class*="reminder-row"]').filter({ hasText: '冬夏令时适配' }).first()
  const dstSwitch = dstRow.locator('[role="switch"]').first()
  const dstRead = () => page.evaluate(() => localStorage.getItem('babysitter.dstEnabled'))
  check(
    '设置页有「冬夏令时适配」开关',
    (await dstSwitch.count()) === 1 && (await dstRow.innerText()).includes('冬夏令时适配'),
    (await dstRow.innerText()).replace(/\n+/g, ' | '),
  )
  const dstAria = await dstSwitch.getAttribute('aria-checked')
  check(
    '冬夏令时适配默认关闭',
    dstAria === 'false' && (await dstRead()) !== 'true',
    `aria=${dstAria} · storage=${await dstRead()}`,
  )
  await dstSwitch.click()
  await page.waitForTimeout(300)
  check('开启冬夏令时适配写入 localStorage', (await dstRead()) === 'true', String(await dstRead()))
  await page.reload({ waitUntil: 'networkidle' })
  await settle(page)
  const dstRowAfter = page.locator('[class*="reminder-row"]').filter({ hasText: '冬夏令时适配' }).first()
  const dstSwitchAfter = dstRowAfter.locator('[role="switch"]').first()
  const dstAriaAfter = await dstSwitchAfter.getAttribute('aria-checked')
  check(
    '刷新后冬夏令时适配保持开启',
    dstAriaAfter === 'true',
    `aria=${dstAriaAfter} · storage=${await dstRead()}`,
  )
  await dstSwitchAfter.click()
  await page.waitForTimeout(300)
  check(
    '关闭冬夏令时适配恢复默认口径',
    (await dstSwitchAfter.getAttribute('aria-checked')) === 'false' && (await dstRead()) === 'false',
    `aria=${await dstSwitchAfter.getAttribute('aria-checked')} · storage=${await dstRead()}`,
  )

  // 通知权限状态行（1.14.1 回归点）：按 Notification.permission 展示，拒绝时给出可操作提示
  const notifyStatus = page.locator('[class*="notify-status"]').first()
  check('设置页显示通知权限状态', (await notifyStatus.count()) === 1)
  const statusClass = (await notifyStatus.getAttribute('class')) ?? ''
  check('通知状态行带色调类', /notify-status--(ok|warn|danger|muted)/.test(statusClass), statusClass)
  await page.evaluate(() => {
    Object.defineProperty(Notification, 'permission', { configurable: true, get: () => 'denied' })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.waitForTimeout(300)
  const deniedClass = (await notifyStatus.getAttribute('class')) ?? ''
  const deniedText = (await notifyStatus.innerText()).trim()
  check('通知权限被拒绝时状态行变红', /notify-status--danger/.test(deniedClass), deniedClass)
  check('通知权限被拒绝时提示去浏览器设置', deniedText.includes('浏览器设置'), deniedText)

  // 发送测试通知（1.17.0 新功能）：已拒绝给出提示；授权后发送并反馈成功
  const testNotifyBtn = page.getByRole('button', { name: '发送测试通知' }).first()
  check('设置页有发送测试通知按钮', (await testNotifyBtn.count()) === 1)
  await testNotifyBtn.click()
  const notifyDeniedToast = page.getByText('通知权限被拒绝，提醒只会显示在页面内').first()
  await notifyDeniedToast.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {})
  check('通知被拒绝时点击测试通知给出提示', await notifyDeniedToast.isVisible())
  await page.evaluate(() => {
    Object.defineProperty(Notification, 'permission', { configurable: true, get: () => 'granted' })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.waitForTimeout(300)
  await testNotifyBtn.click()
  const notifySentToast = page.getByText('已发送测试通知').first()
  await notifySentToast.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {})
  check('通知已授权时点击测试通知提示发送成功', await notifySentToast.isVisible())

  await page.goto(`${BASE_URL}${ROUTES.home}`, { waitUntil: 'networkidle' })
  await page.waitForSelector(CARE_SECTION, { timeout: 20000 })
  await settle(page)
  check('重新打开后备份提醒条恢复显示', await backupBanner.isVisible())

  // CSV 导出含宝宝信息行与头像列（1.12.0 回归点）
  await page.goto(`${BASE_URL}${ROUTES.settings}`, { waitUntil: 'networkidle' })
  await settle(page)
  const [csvDownload] = await Promise.all([
    page.waitForEvent('download', { timeout: 20000 }),
    page.getByRole('button', { name: /导出全部宝宝记录/ }).click(),
  ])
  const csvText = readFileSync(await csvDownload.path(), 'utf8').replace(/^\ufeff/, '')
  const csvLines = csvText.split('\r\n')
  check(
    'CSV 表头含头像 / 头像色列',
    /头像/.test(csvLines[0]) && /头像色/.test(csvLines[0]),
    csvLines[0],
  )
  check(
    'CSV 含宝宝信息行（姓名 + 出生日期）',
    csvLines[1].includes('宝宝') && csvLines[1].includes('小糯米'),
    csvLines[1],
  )

  // prefers-reduced-motion: reduce —— 动画被压到 0.01ms 时布局仍成立
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${BASE_URL}${ROUTES.home}`, { waitUntil: 'networkidle' })
  await page.waitForSelector(CARE_SECTION, { timeout: 20000 })
  await settle(page)
  const reduceRows = await readCareLayout(page)
  const transition = await page
    .locator(`${CARE_SECTION} [class*="care-row"]`)
    .first()
    .evaluate((el) => getComputedStyle(el).transitionDuration)
  check('reduce 下照护卡布局不变', reduceRows.length === 3 && reduceRows.every((row) => row.underIcon && row.centered))
  check('reduce 下动画被压缩', /^(0s|0\.0*1m?s|1e-05s)$/.test(transition.replace('0.00001s', '1e-05s')), transition)
  const reduceAnomaly = page.locator('[class*="anomaly-card"]').first()
  check('reduce 下异常卡仍显示（静态兜底）', await reduceAnomaly.isVisible().catch(() => false))
  const reduceLinkTransition = await reduceAnomaly
    .getByRole('button', { name: '查看统计' })
    .evaluate((el) => getComputedStyle(el).transitionDuration)
    .catch(() => 'missing')
  const reduceLinkMs = reduceLinkTransition.endsWith('ms')
    ? Number.parseFloat(reduceLinkTransition)
    : Number.parseFloat(reduceLinkTransition) * 1000
  check(
    'reduce 下异常卡按钮过渡被压缩',
    Number.isFinite(reduceLinkMs) && reduceLinkMs <= 0.01,
    reduceLinkTransition,
  )
  await page.screenshot({ path: join(OUT_DIR, 'reduce-home.png'), fullPage: true })
  await page.emulateMedia({ reducedMotion: 'no-preference' })

  // 备份导入（1.12.9 回归点）：合法备份可恢复；非本应用 JSON 被拒且不改动数据
  const backupFixture = {
    meta: { app: 'babysitter', version: 4, exportedAt: new Date().toISOString() },
    babies: [
      {
        id: 1,
        name: '导入宝宝',
        gender: 'girl',
        birthDate: '2026-09-03',
        avatar: '👶',
        avatarColor: '#F2A28C',
        createdAt: Date.now(),
      },
    ],
    feedings: [
      {
        id: 1,
        babyId: 1,
        type: 'bottle_formula',
        startTime: Date.now() - 3600_000,
        amount: 137,
        createdAt: Date.now(),
      },
    ],
    diapers: [],
    pumpings: [],
    sleeps: [],
    growths: [],
    solidFoods: [],
    medications: [],
    vaccinations: [],
    temperatures: [],
    milestones: [],
  }
  const backupPath = join(OUT_DIR, 'backup-fixture.json')
  writeFileSync(backupPath, JSON.stringify(backupFixture, null, 2))
  const jsonInput = page.locator('input[accept=".json,application/json"]')
  const confirmRestore = page.getByRole('button', { name: '确认恢复' })

  await page.goto(`${BASE_URL}${ROUTES.settings}`, { waitUntil: 'networkidle' })
  await settle(page)
  const settingsText = await page.evaluate(() => document.body.innerText)
  check(
    '设置页展示本地存储用量与持久化状态',
    settingsText.includes('本地存储') && settingsText.includes('已用'),
    settingsText.slice(0, 80).replace(/\s+/g, ' '),
  )
  await jsonInput.setInputFiles(backupPath)
  await confirmRestore.waitFor({ state: 'visible', timeout: 8000 })
  const restorePreviewSeen = await page.getByText('备份内容：1 个宝宝 · 1 条记录').first().isVisible()
  const restoreExportedSeen = await page.getByText('导出时间：').first().isVisible()
  check('恢复确认弹窗展示备份内容与导出时间', restorePreviewSeen && restoreExportedSeen)
  await page.locator('[role="dialog"]').first().screenshot({ path: join(OUT_DIR, 'settings-restore-preview.png') })
  await confirmRestore.click()
  const restoreOk = page.getByText('恢复成功，已还原 1 个宝宝及全部记录').first()
  await restoreOk.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
  check('备份恢复成功提示', await restoreOk.isVisible())

  // 恢复后重载，确认数据已落库（不只是内存态）
  await page.reload({ waitUntil: 'networkidle' })
  await settle(page)
  await page.goto(`${BASE_URL}${ROUTES.log}`, { waitUntil: 'networkidle' })
  await settle(page)
  const restoredLog = await page.evaluate(() => document.body.innerText)
  check(
    '备份恢复后记录页显示导入数据',
    restoredLog.includes('导入宝宝') && restoredLog.includes('137 ml'),
    restoredLog.slice(0, 60).replace(/\s+/g, ' '),
  )

  // 非本应用 JSON：拒绝且不改动已有数据
  await page.goto(`${BASE_URL}${ROUTES.settings}`, { waitUntil: 'networkidle' })
  await settle(page)
  const badBackupPath = join(OUT_DIR, 'backup-not-ours.json')
  writeFileSync(badBackupPath, JSON.stringify({ meta: { app: 'other', version: 1 }, babies: [] }))
  await jsonInput.setInputFiles(badBackupPath)
  const restoreRejected = page.getByText('这不是宝宝日记的备份文件').first()
  await restoreRejected.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
  check('非本应用备份被拒绝', await restoreRejected.isVisible())
  check('非法备份不进入确认弹窗', (await page.getByRole('dialog').count()) === 0)

  await page.reload({ waitUntil: 'networkidle' })
  await settle(page)
  await page.goto(`${BASE_URL}${ROUTES.log}`, { waitUntil: 'networkidle' })
  await settle(page)
  const afterRejectLog = await page.evaluate(() => document.body.innerText)
  check('备份被拒后数据未被改动', afterRejectLog.includes('137 ml'))

  check(
    '全程无 console / pageerror',
    errors.length === 0,
    (errors.length ? [...errors, ...failedRequests] : []).slice(0, 3).join(' | '),
  )

  await browser.close()

  const failed = results.filter((result) => !result.pass)
  writeFileSync(
    join(OUT_DIR, 'results.json'),
    JSON.stringify({ app: APP, baseUrl: BASE_URL, at: new Date().toISOString(), results, errors }, null, 2),
  )
  console.log(`\n[smoke] ${results.length - failed.length}/${results.length} 通过，截图见 ${OUT_DIR}`)
  if (failed.length) {
    console.error(`[smoke] 失败：${failed.map((result) => result.name).join('、')}`)
    process.exit(1)
  }
  console.log('[smoke] SMOKE-OK')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
