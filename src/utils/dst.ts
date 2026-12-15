const DST_STORAGE_KEY = 'babysitter.dstEnabled'

/** 读取冬夏令时适配开关（默认关闭） */
export function readDstEnabled(): boolean {
  if (typeof localStorage === 'undefined') return false
  return localStorage.getItem(DST_STORAGE_KEY) === 'true'
}

/** 持久化冬夏令时适配开关 */
export function writeDstEnabled(enabled: boolean): void {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(DST_STORAGE_KEY, enabled ? 'true' : 'false')
}
