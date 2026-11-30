/**
 * 10 个记录表单的提交流程回归：必填校验、字段校验、编辑回填、保存/开始计时分支。
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import type { ReactElement } from 'react'
import i18n from '@/i18n'
import { useActiveTimerStore } from '@/hooks/useActiveTimer'
import { click, flush, query, render, submit, typeInto, type RenderResult } from '@/test/render'
import FeedingForm from './FeedingForm'
import DiaperForm from './DiaperForm'
import PumpingForm from './PumpingForm'
import SleepForm from './SleepForm'
import GrowthForm from './GrowthForm'
import SolidFoodForm from './SolidFoodForm'
import MedicationForm from './MedicationForm'
import VaccinationForm from './VaccinationForm'
import TemperatureForm from './TemperatureForm'
import MilestoneForm from './MilestoneForm'

const { tables } = vi.hoisted(() => {
  const make = () => ({
    add: vi.fn(async () => 1),
    update: vi.fn(async () => 1),
    get: vi.fn(async () => undefined),
    delete: vi.fn(async () => {}),
  })
  return {
    tables: {
      feedings: make(),
      diapers: make(),
      pumpings: make(),
      sleeps: make(),
      growths: make(),
      solidFoods: make(),
      medications: make(),
      vaccinations: make(),
      temperatures: make(),
      milestones: make(),
    },
  }
})

vi.mock('@/db', () => ({ db: tables }))
vi.mock('@/stores/baby', () => ({
  useBabies: () => ({ activeBabyId: 1, activeBaby: { id: 1, birthDate: '2026-01-01' }, babies: [] }),
}))
vi.mock('@/hooks/useRecordsLive', () => ({ useRecordsLive: () => [] }))

const t = (key: string) => i18n.t(key)
const TS = new Date('2026-05-01T10:00:00').getTime()

const rendered: RenderResult[] = []

function mount(ui: ReactElement): RenderResult {
  const r = render(ui)
  rendered.push(r)
  return r
}

function table(name: keyof typeof tables) {
  return tables[name]
}

afterEach(() => {
  while (rendered.length) rendered.pop()!.unmount()
})

beforeEach(() => {
  for (const t of Object.values(tables)) {
    t.add.mockClear()
    t.update.mockClear()
    t.get.mockClear()
  }
  useActiveTimerStore.setState({ records: [] })
})

describe('DiaperForm', () => {
  it('默认值提交 → add 到 diapers 并通知 saved', async () => {
    const onSaved = vi.fn()
    const { container } = mount(<DiaperForm onSaved={onSaved} />)
    submit(query(container, 'form'))
    await flush()

    expect(table('diapers').add).toHaveBeenCalledWith(
      expect.objectContaining({ babyId: 1, type: 'wet', time: expect.any(Number) }),
    )
    expect(onSaved).toHaveBeenCalledTimes(1)
  })

  it('编辑态提交 → update(id, payload)', async () => {
    const { container } = mount(
      <DiaperForm editing={{ id: 9, type: 'dirty', time: TS }} onSaved={() => {}} />,
    )
    submit(query(container, 'form'))
    await flush()

    expect(table('diapers').update).toHaveBeenCalledWith(
      9,
      expect.objectContaining({ type: 'dirty' }),
    )
    expect(table('diapers').add).not.toHaveBeenCalled()
  })
})

describe('FeedingForm', () => {
  it('亲喂默认提交 → 新建记录并开始计时', async () => {
    const onStartRecord = vi.fn()
    const { container } = mount(<FeedingForm onStartRecord={onStartRecord} />)
    submit(query(container, 'form'))
    await flush()

    expect(table('feedings').add).toHaveBeenCalledWith(
      expect.objectContaining({ babyId: 1, type: 'breast', side: 'left', startTime: expect.any(Number) }),
    )
    expect(onStartRecord).toHaveBeenCalledTimes(1)
    expect(useActiveTimerStore.getState().records).toHaveLength(1)
  })

  it('瓶喂未填奶量 → 字段错误且不落库', async () => {
    const { container } = mount(<FeedingForm />)
    click(container.querySelectorAll('button[aria-pressed]')[2]) // bottle_formula
    submit(query(container, 'form'))
    await flush()

    expect(container.textContent).toContain(t('feed.invalidAmount'))
    expect(table('feedings').add).not.toHaveBeenCalled()
  })

  it('瓶喂填奶量 → add 携带 amount，且不启动计时', async () => {
    const onSaved = vi.fn()
    const { container } = mount(<FeedingForm onSaved={onSaved} />)
    click(container.querySelectorAll('button[aria-pressed]')[2])
    typeInto(query(container, 'input[type="number"]') as HTMLInputElement, '120')
    submit(query(container, 'form'))
    await flush()

    expect(table('feedings').add).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'bottle_formula', amount: 120, side: undefined }),
    )
    expect(onSaved).toHaveBeenCalledTimes(1)
    expect(useActiveTimerStore.getState().records).toHaveLength(0)
  })

  it('编辑亲喂且结束时间早于开始 → 区间错误且不更新', async () => {
    const { container } = mount(
      <FeedingForm editing={{ id: 3, type: 'breast', startTime: TS, endTime: TS - 60_000 }} />,
    )
    submit(query(container, 'form'))
    await flush()

    expect(container.textContent).toContain(t('feed.invalidOrder'))
    expect(table('feedings').update).not.toHaveBeenCalled()
  })
})

describe('PumpingForm', () => {
  it('默认提交 → 新建并开始计时', async () => {
    const onStartRecord = vi.fn()
    const { container } = mount(<PumpingForm onStartRecord={onStartRecord} />)
    submit(query(container, 'form'))
    await flush()

    expect(table('pumpings').add).toHaveBeenCalledWith(
      expect.objectContaining({ side: 'both', startTime: expect.any(Number) }),
    )
    expect(onStartRecord).toHaveBeenCalledTimes(1)
  })

  it('奶量填 0 → 字段错误且不落库', async () => {
    const { container } = mount(<PumpingForm />)
    typeInto(query(container, 'input[type="number"]') as HTMLInputElement, '0')
    submit(query(container, 'form'))
    await flush()

    expect(container.textContent).toContain(t('pump.invalidAmount'))
    expect(table('pumpings').add).not.toHaveBeenCalled()
  })
})

describe('SleepForm', () => {
  it('默认提交 → 按「小睡」新建并开始计时', async () => {
    const onStartRecord = vi.fn()
    const { container } = mount(<SleepForm onStartRecord={onStartRecord} />)
    submit(query(container, 'form'))
    await flush()

    expect(table('sleeps').add).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'nap', startTime: expect.any(Number) }),
    )
    expect(onStartRecord).toHaveBeenCalledTimes(1)
  })

  it('编辑缺少结束时间 → 区间不完整错误', async () => {
    const { container } = mount(<SleepForm editing={{ id: 4, startTime: TS, endTime: 0 }} />)
    submit(query(container, 'form'))
    await flush()

    expect(container.textContent).toContain(t('sleep.invalidRange'))
    expect(table('sleeps').update).not.toHaveBeenCalled()
  })

  it('编辑结束早于开始 → 顺序错误', async () => {
    const { container } = mount(
      <SleepForm editing={{ id: 5, startTime: TS, endTime: TS - 1000 }} />,
    )
    submit(query(container, 'form'))
    await flush()

    expect(container.textContent).toContain(t('sleep.invalidOrder'))
    expect(table('sleeps').update).not.toHaveBeenCalled()
  })
})

describe('GrowthForm', () => {
  it('三项都为空 → 表单级错误且不落库', async () => {
    const { container } = mount(<GrowthForm />)
    submit(query(container, 'form'))
    await flush()

    expect(container.textContent).toContain(t('growth.invalidEmpty'))
    expect(table('growths').add).not.toHaveBeenCalled()
  })

  it('体重为 0 → 字段错误', async () => {
    const { container } = mount(<GrowthForm editing={{ id: 6, date: TS, weight: 0 }} />)
    submit(query(container, 'form'))
    await flush()

    expect(container.textContent).toContain(t('growth.invalidWeight'))
    expect(table('growths').update).not.toHaveBeenCalled()
  })

  it('编辑提交 → update 携带体重/身高', async () => {
    const { container } = mount(
      <GrowthForm editing={{ id: 6, date: TS, weight: 5.2, height: 60 }} onSaved={() => {}} />,
    )
    submit(query(container, 'form'))
    await flush()

    expect(table('growths').update).toHaveBeenCalledWith(
      6,
      expect.objectContaining({ weight: 5.2, height: 60, date: expect.any(Number) }),
    )
  })
})

describe('SolidFoodForm', () => {
  it('食物为空 → 字段错误', async () => {
    const { container } = mount(<SolidFoodForm />)
    submit(query(container, 'form'))
    await flush()

    expect(container.textContent).toContain(t('solidFood.invalidFood'))
    expect(table('solidFoods').add).not.toHaveBeenCalled()
  })

  it('编辑提交 → update 携带食物与分量', async () => {
    const { container } = mount(
      <SolidFoodForm editing={{ id: 7, time: TS, food: '米糊', amount: '50g' }} onSaved={() => {}} />,
    )
    submit(query(container, 'form'))
    await flush()

    expect(table('solidFoods').update).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ food: '米糊', amount: '50g' }),
    )
  })
})

describe('MedicationForm', () => {
  it('药名为空 → 字段错误', async () => {
    const { container } = mount(<MedicationForm />)
    submit(query(container, 'form'))
    await flush()

    expect(container.textContent).toContain(t('medication.invalidName'))
    expect(table('medications').add).not.toHaveBeenCalled()
  })

  it('编辑提交 → update 携带药名与剂量', async () => {
    const { container } = mount(
      <MedicationForm editing={{ id: 8, time: TS, name: '维生素D', dose: '400IU' }} onSaved={() => {}} />,
    )
    submit(query(container, 'form'))
    await flush()

    expect(table('medications').update).toHaveBeenCalledWith(
      8,
      expect.objectContaining({ name: '维生素D', dose: '400IU' }),
    )
  })
})

describe('VaccinationForm', () => {
  it('疫苗名为空 → 字段错误', async () => {
    const { container } = mount(<VaccinationForm />)
    submit(query(container, 'form'))
    await flush()

    expect(container.textContent).toContain(t('vaccination.invalidName'))
    expect(table('vaccinations').add).not.toHaveBeenCalled()
  })

  it('编辑提交 → update 携带名称/剂次/状态', async () => {
    const { container } = mount(
      <VaccinationForm
        editing={{ id: 9, date: TS, name: '乙肝疫苗', dose: '第1剂', status: 'done' }}
        onSaved={() => {}}
      />,
    )
    submit(query(container, 'form'))
    await flush()

    expect(table('vaccinations').update).toHaveBeenCalledWith(
      9,
      expect.objectContaining({ name: '乙肝疫苗', dose: '第1剂', status: 'done' }),
    )
  })
})

describe('TemperatureForm', () => {
  it('体温为空 → 字段错误', async () => {
    const { container } = mount(<TemperatureForm />)
    submit(query(container, 'form'))
    await flush()

    expect(container.textContent).toContain(t('temperature.invalidValue'))
    expect(table('temperatures').add).not.toHaveBeenCalled()
  })

  it('体温超出 35–43 范围 → 字段错误', async () => {
    const { container } = mount(<TemperatureForm />)
    typeInto(query(container, 'input[type="number"]') as HTMLInputElement, '50')
    submit(query(container, 'form'))
    await flush()

    expect(container.textContent).toContain(t('temperature.invalidValue'))
    expect(table('temperatures').add).not.toHaveBeenCalled()
  })

  it('编辑提交 → update 携带数值与方法', async () => {
    const { container } = mount(
      <TemperatureForm editing={{ id: 10, time: TS, value: 36.8, method: 'armpit' }} onSaved={() => {}} />,
    )
    submit(query(container, 'form'))
    await flush()

    expect(table('temperatures').update).toHaveBeenCalledWith(
      10,
      expect.objectContaining({ value: 36.8, method: 'armpit' }),
    )
  })
})

describe('MilestoneForm', () => {
  it('默认提交 → add 到 milestones 并通知 saved', async () => {
    const onSaved = vi.fn()
    const { container } = mount(<MilestoneForm onSaved={onSaved} />)
    submit(query(container, 'form'))
    await flush()

    expect(table('milestones').add).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'roll', time: expect.any(Number) }),
    )
    expect(onSaved).toHaveBeenCalledTimes(1)
  })
})
