import { describe, it, expect } from 'vitest'
import {
  trendTooltip,
  trendAxes,
  areaLineSeries,
  milkTrendOption,
  sleepTrendOption,
  diaperTrendOption,
  pumpTrendOption,
  temperatureTrendOption,
  growthChartOption,
} from '@/services/chartOptions'
import type { DayAggregate } from '@/services/stats'
import type { WhoPoint } from '@/constants/whoGrowth'

interface TooltipShape {
  trigger?: string
  formatter: (params: unknown) => string
}
interface AxesShape {
  grid: { left: number; right: number; top: number; bottom: number }
  xAxis: {
    type: string
    data: unknown[]
    axisLabel: { color: string }
    axisLine: { lineStyle: { color: string } }
  }
  yAxis: {
    min?: number
    max?: number
    axisLabel: { color: string; formatter?: (v: number) => string }
    splitLine: { lineStyle: { color: string } }
  }
}
interface SeriesShape {
  type: string
  smooth: boolean
  name: string
  data: unknown[]
  symbolSize: number
  lineStyle: { color: string }
  areaStyle: { color: { colorStops: Array<{ offset: number; color: string }> } }
}

describe('trendTooltip', () => {
  const fmt = (v: number) => `${v}ml`
  const tooltip = trendTooltip(fmt) as unknown as TooltipShape

  it('axis 触发，格式化日期与各系列值', () => {
    expect(tooltip.trigger).toBe('axis')
    const out = tooltip.formatter([
      { seriesName: '奶量', marker: '●', value: 500, axisValue: '10-01' },
      { seriesName: '泵出', marker: '■', value: null, axisValue: '10-01' },
    ])
    expect(out).toContain('<b>10-01</b>')
    expect(out).toContain('●奶量: 500ml')
    expect(out).toContain('■泵出: -')
  })

  it('全部无值返回空串', () => {
    expect(tooltip.formatter([{ seriesName: 'x', marker: '', value: null }])).toBe('')
    expect(tooltip.formatter([])).toBe('')
  })
})

describe('trendAxes', () => {
  const theme = { axisColor: '#333', axisLineColor: '#666', splitLineColor: '#eee' }

  it('应用主题色、标签与 yFormatter', () => {
    const axes = trendAxes({
      theme,
      xLabels: ['10-01', '10-02'],
      yFormatter: (v) => `${v}ml`,
      yMin: 0,
      yMax: 1000,
    }) as unknown as AxesShape
    expect(axes.grid).toMatchObject({ left: 44, right: 16, top: 12, bottom: 28 })
    expect(axes.xAxis.type).toBe('category')
    expect(axes.xAxis.data).toEqual(['10-01', '10-02'])
    expect(axes.xAxis.axisLabel.color).toBe('#333')
    expect(axes.xAxis.axisLine.lineStyle.color).toBe('#666')
    expect(axes.yAxis.min).toBe(0)
    expect(axes.yAxis.max).toBe(1000)
    expect(axes.yAxis.axisLabel.formatter).toBeTypeOf('function')
    expect(axes.yAxis.splitLine.lineStyle.color).toBe('#eee')
  })

  it('无 yFormatter 不注入 formatter', () => {
    const { yAxis } = trendAxes({ theme, xLabels: [] }) as unknown as Pick<AxesShape, 'yAxis'>
    expect(yAxis.axisLabel).not.toHaveProperty('formatter')
  })
})

describe('areaLineSeries', () => {
  it('折线 + 渐变面积，数据原样透传', () => {
    const data = [100, null, 300]
    const series = areaLineSeries({
      name: '奶量',
      data,
      color: '#8FB9D8',
      area: ['rgba(143,185,216,0.4)', 'rgba(143,185,216,0)'],
    }) as unknown as SeriesShape
    expect(series.type).toBe('line')
    expect(series.smooth).toBe(true)
    expect(series.name).toBe('奶量')
    expect(series.data).toEqual(data)
    expect(series.lineStyle.color).toBe('#8FB9D8')
    expect(series.symbolSize).toBe(5)
    const stops = series.areaStyle.color.colorStops
    expect(stops[0]).toEqual({ offset: 0, color: 'rgba(143,185,216,0.4)' })
    expect(stops[1]).toEqual({ offset: 1, color: 'rgba(143,185,216,0)' })
  })

  it('可覆盖 symbolSize', () => {
    const series = areaLineSeries({
      name: 'x',
      data: [1],
      color: '#fff',
      area: ['#fff', '#fff'],
      symbolSize: 8,
    }) as unknown as Pick<SeriesShape, 'symbolSize'>
    expect(series.symbolSize).toBe(8)
  })
})

describe('趋势图 builder', () => {
  const theme = { axisColor: '#333', axisLineColor: '#666', splitLineColor: '#eee' }
  const t = (key: string) => key
  const day = (partial: Partial<DayAggregate>): DayAggregate => ({
    date: '2025-11-01',
    dayStart: 0,
    bottleAmount: 0,
    breastMilkAmount: 0,
    formulaAmount: 0,
    totalMilkAmount: 0,
    breastCount: 0,
    bottleCount: 0,
    feedCount: 0,
    sleepMs: 0,
    diaperCount: 0,
    wetCount: 0,
    dirtyCount: 0,
    pumpAmount: 0,
    pumpCount: 0,
    pumpMs: 0,
    solidFoodCount: 0,
    medicationCount: 0,
    temperatureCount: 0,
    temperatureAvg: 0,
    ...partial,
  })
  const days = [
    day({ totalMilkAmount: 500, sleepMs: 8 * 3600_000, wetCount: 4, dirtyCount: 2, pumpAmount: 300, temperatureCount: 1, temperatureAvg: 37.2 }),
    day({ totalMilkAmount: 600, sleepMs: 9 * 3600_000, wetCount: 5, dirtyCount: 1, pumpAmount: 0, temperatureCount: 0 }),
  ]
  const args = { days, xLabels: ['11/01', '11/02'], theme, t }
  type Opt = { tooltip: unknown; series: Array<{ name: string; data: unknown[]; type?: string; markLine?: { data: Array<{ yAxis: number }> } }> }

  it('奶量趋势：单系列、总奶量数据', () => {
    const opt = milkTrendOption(args) as Opt
    expect(opt.series).toHaveLength(1)
    expect(opt.series[0].name).toBe('stats.series.milk')
    expect(opt.series[0].data).toEqual([500, 600])
  })

  it('睡眠趋势：柱状、小时换算', () => {
    const opt = sleepTrendOption(args) as Opt
    expect(opt.series[0].type).toBe('bar')
    expect(opt.series[0].data).toEqual([8, 9])
  })

  it('纸尿裤趋势：双系列堆叠', () => {
    const opt = diaperTrendOption(args) as Opt
    expect(opt.series).toHaveLength(2)
    expect(opt.series.map((s) => s.name)).toEqual(['stats.series.wet', 'stats.series.dirty'])
    expect(opt.series[0].data).toEqual([4, 5])
    expect(opt.series[1].data).toEqual([2, 1])
  })

  it('吸奶趋势：单系列、吸奶量数据', () => {
    const opt = pumpTrendOption(args) as Opt
    expect(opt.series[0].name).toBe('stats.series.pump')
    expect(opt.series[0].data).toEqual([300, 0])
  })

  it('体温趋势：无记录日断点 + 37.3 参考线', () => {
    const opt = temperatureTrendOption(args) as Opt
    expect(opt.series[0].data).toEqual([37.2, null])
    expect(opt.series[0].markLine?.data).toEqual([{ yAxis: 37.3 }])
  })
})

interface GrowthSeriesShape {
  name: string
  type: string
  data: unknown[]
  symbol: string
  symbolSize?: number
  lineStyle: { color: string; type?: string; width: number }
}

interface GrowthOptionShape {
  grid: { left: number; right: number; top: number; bottom: number }
  legend: { textStyle: { color: string } }
  xAxis: { min: number; max: number; axisLabel: { formatter: (v: number) => string } }
  yAxis: { axisLabel: { formatter?: (v: number) => string } }
  tooltip: { trigger?: string; formatter: (params: unknown) => string }
  series: GrowthSeriesShape[]
}

const WHO_FIXTURE: WhoPoint[] = [
  {
    month: 0,
    weight: { p3: 2, p15: 3, p50: 4, p85: 5, p97: 6 },
    length: { p3: 40, p15: 45, p50: 50, p85: 55, p97: 60 },
    hc: { p3: 30, p15: 33, p50: 35, p85: 37, p97: 40 },
  },
  {
    month: 2,
    weight: { p3: 3, p15: 4, p50: 5, p85: 6, p97: 7 },
    length: { p3: 45, p15: 50, p50: 55, p85: 60, p97: 65 },
    hc: { p3: 33, p15: 36, p50: 38, p85: 40, p97: 43 },
  },
]

describe('growthChartOption', () => {
  const theme = { axisColor: '#111111', axisLineColor: '#222222', splitLineColor: '#333333' }
  const whoColors = { strong: '#aaaaaa', mid: '#bbbbbb', soft: '#cccccc' }
  const birthTs = new Date(2026, 0, 1).getTime()
  const xLabel = () => '1/1'
  const points = [
    { ts: birthTs, value: 4 },
    { ts: birthTs + 60 * 86400_000, value: 5 },
  ]

  function build(overrides: Partial<Parameters<typeof growthChartOption>[0]> = {}): GrowthOptionShape {
    return growthChartOption({
      theme,
      whoColors,
      points,
      field: 'weight',
      label: '体重',
      unit: 'kg',
      color: '#ff6b35',
      xMin: birthTs,
      xMax: birthTs + 90 * 86400_000,
      birthTs,
      maxMonth: 2,
      birthDate: '2026-01-01',
      whoPoints: WHO_FIXTURE,
      xLabel,
      ...overrides,
    }) as unknown as GrowthOptionShape
  }

  it('五条 WHO 参考线 + 一条用户测量线，配色按 whoColors 分层', () => {
    const opt = build()
    expect(opt.series.map((s) => s.name)).toEqual(['P97', 'P85', 'P50', 'P15', 'P3', '体重'])
    expect(opt.series[0]!.lineStyle).toEqual({ width: 1, color: whoColors.mid, type: 'dashed' })
    expect(opt.series[1]!.lineStyle.color).toBe(whoColors.soft)
    expect(opt.series[2]!.lineStyle.color).toBe(whoColors.strong)
    const userLine = opt.series[5]!
    expect(userLine.data).toEqual([
      [birthTs, 4],
      [birthTs + 60 * 86400_000, 5],
    ])
    expect(userLine.lineStyle).toEqual({ width: 2.5, color: '#ff6b35' })
    expect(userLine.symbolSize).toBe(7)
  })

  it('坐标轴跟随主题与单位，x 轴使用传入的日期标签', () => {
    const opt = build()
    expect(opt.grid).toEqual({ left: 44, right: 16, top: 34, bottom: 30 })
    expect(opt.legend.textStyle.color).toBe(theme.axisColor)
    expect(opt.xAxis.min).toBe(birthTs)
    expect(opt.xAxis.axisLabel.formatter).toBe(xLabel)
    expect(opt.yAxis.axisLabel.formatter!(7.5)).toBe('7.5kg')
    expect(build({ unit: 'cm' }).yAxis.axisLabel.formatter!(66)).toBe('66cm')
  })

  it('参考线只保留覆盖月龄内的点（出生日 + 月龄换算）', () => {
    const opt = build({ maxMonth: 0 })
    expect(opt.series[0]!.data).toHaveLength(1)
    expect(opt.series[0]!.data[0]).toEqual([birthTs, 6])
  })

  it('tooltip 显示日期、数值与用户数据百分位', () => {
    const opt = build()
    const out = opt.tooltip.formatter([
      { seriesName: 'P50', marker: '—', value: [birthTs, 4] },
      { seriesName: '体重', marker: '●', value: [birthTs, 4] },
    ])
    expect(out).toContain('<b>2026-01-01</b>')
    expect(out).toContain('—P50: 4.0 kg')
    expect(out).toContain('●体重: 4.0 kg ≈ P50')
  })

  it('无出生日期时 tooltip 不估算百分位', () => {
    const opt = build({ birthDate: undefined })
    const out = opt.tooltip.formatter([{ seriesName: '体重', marker: '●', value: [birthTs, 4] }])
    expect(out).toContain('●体重: 4.0 kg')
    expect(out).not.toContain('P50')
  })

  it('全部无值时返回空串', () => {
    const opt = build()
    expect(opt.tooltip.formatter([])).toBe('')
    expect(opt.tooltip.formatter([{ seriesName: '体重', marker: '●', value: undefined }])).toBe('')
  })
})
