/**
 * 日期工具 — 统一按 America/Los_Angeles 显示与比较
 * 小程序端用 Intl，不依赖第三方库
 */

const TZ = 'America/Los_Angeles'

function pad(n) {
  return n < 10 ? `0${n}` : `${n}`
}

/** 把任意日期转成 LA 时区的年月日时分秒部件 */
function partsInLA(input) {
  const d = input instanceof Date ? input : new Date(input)
  if (Number.isNaN(d.getTime())) return null
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  })
  const map = {}
  fmt.formatToParts(d).forEach((p) => {
    if (p.type !== 'literal') map[p.type] = p.value
  })
  // 部分环境 hour12:false 仍可能给出 24
  if (map.hour === '24') map.hour = '00'
  return map
}

/** YYYY-MM-DD（LA） */
function formatDate(input) {
  const p = partsInLA(input || new Date())
  if (!p) return ''
  return `${p.year}-${p.month}-${p.day}`
}

/** YYYY-MM-DD HH:mm（LA） */
function formatDateTime(input) {
  const p = partsInLA(input || new Date())
  if (!p) return ''
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`
}

/** 今天 YYYY-MM-DD（LA） */
function todayStr() {
  return formatDate(new Date())
}

/** 本月 YYYY-MM（LA） */
function currentMonthStr() {
  const p = partsInLA(new Date())
  return `${p.year}-${p.month}`
}

/** 判断日期字符串是否在本月（LA） */
function isInCurrentMonth(dateStr) {
  if (!dateStr) return false
  return String(dateStr).slice(0, 7) === currentMonthStr()
}

/** 日期加减天数，返回 YYYY-MM-DD（基于 UTC 正午避免 DST 偏移） */
function addDays(dateStr, days) {
  const [y, m, d] = String(dateStr).split('-').map(Number)
  const utc = Date.UTC(y, m - 1, d, 12, 0, 0)
  const next = new Date(utc + days * 86400000)
  return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`
}

/** 两日期间隔天数（dateB - dateA） */
function diffDays(dateA, dateB) {
  const [y1, m1, d1] = String(dateA).split('-').map(Number)
  const [y2, m2, d2] = String(dateB).split('-').map(Number)
  const a = Date.UTC(y1, m1 - 1, d1, 12, 0, 0)
  const b = Date.UTC(y2, m2 - 1, d2, 12, 0, 0)
  return Math.round((b - a) / 86400000)
}

/** 开店日 + 90 天截止日 */
function calcDeadline90(openDate) {
  return addDays(openDate, 90)
}

/** 是否在截止日前 N 天内（含当天），且尚未过期 */
function isWithinDaysBeforeDeadline(deadline, days = 7) {
  if (!deadline) return false
  const today = todayStr()
  const left = diffDays(today, deadline)
  return left >= 0 && left <= days
}

module.exports = {
  TZ,
  formatDate,
  formatDateTime,
  todayStr,
  currentMonthStr,
  isInCurrentMonth,
  addDays,
  diffDays,
  calcDeadline90,
  isWithinDaysBeforeDeadline
}
