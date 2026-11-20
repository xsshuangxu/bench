/**
 * 招商日报一键生成
 */
const { todayStr, isInCurrentMonth } = require('./date')
const { CHANNELS } = require('./constants')

function countBy(arr, keyFn) {
  const map = {}
  arr.forEach((item) => {
    const k = keyFn(item) || '其他'
    map[k] = (map[k] || 0) + 1
  })
  return map
}

function formatBreakdown(map) {
  const parts = Object.keys(map).map((k) => `${k} ${map[k]} 家`)
  return parts.length ? parts.join('、') : '暂无'
}

/**
 * @param {object} data
 * @param {Array} data.merchants
 * @param {Array} data.follows
 * @param {Array} data.collabs
 * @param {Array} data.partners
 * @param {Array} data.events
 * @param {object} data.settings
 * @param {string} [data.today]
 */
function generateDailyReport(data) {
  const today = data.today || todayStr()
  const target = (data.settings && data.settings.monthlyTarget) || 7
  const merchants = data.merchants || []
  const partners = data.partners || []
  const partnerName = (id) => {
    const p = partners.find((x) => x._id === id)
    return p ? p.name : '服务商'
  }

  const onboarded = merchants.filter((m) => m.status === '已入驻')
  const onboardedThisMonth = onboarded.filter((m) => {
    // 优先看开店日期，否则看创建时间所在月（种子场景）
    const d = m.openDate || m.createdAt || ''
    return isInCurrentMonth(d) || (m.status === '已入驻' && !m.openDate)
  })

  // 「本月已达成」：状态=已入驻的商家（按需求：已达成数 = 状态已入驻）
  // 首页与日报一致：统计全部已入驻；地区/品类分列也基于全部已入驻
  const achieved = onboarded
  const byRegion = countBy(achieved, (m) => m.region)
  const partnerChannelOnboardedThisMonth = onboarded.filter(
    (m) => m.channel === CHANNELS.PARTNER && isInCurrentMonth(m.openDate || m.createdAt || '')
  )

  const regionText = formatBreakdown(byRegion)
  const partnerCount = partnerChannelOnboardedThisMonth.length

  const line1 = `一、整体目标进度：本月招商目标 ${target} 家，已达成 ${achieved.length} 家（${regionText}）；服务商渠道本月带来开店 ${partnerCount} 家。`

  const todayFollows = (data.follows || []).filter((f) => f.date === today)
  const todayCollabs = (data.collabs || []).filter((c) => c.date === today)
  const todayEvents = (data.events || []).filter((e) => e.date === today)

  const directLines = []
  const partnerLines = []

  todayFollows.forEach((f) => {
    const m = merchants.find((x) => x._id === f.merchantId)
    const name = m ? m.brand || m.company : '商家'
    const tags = (f.issueTags || []).length ? `，问题集中在${f.issueTags.join('、')}` : ''
    const sentence = `${f.content || `${f.method || ''}沟通 ${name}`}${tags}`
    if (m && m.channel === CHANNELS.PARTNER) {
      partnerLines.push(sentence)
    } else {
      directLines.push(sentence)
    }
  })

  todayCollabs.forEach((c) => {
    partnerLines.push(c.content || `${partnerName(c.partnerId)}：${c.type}`)
  })

  todayEvents.forEach((e) => {
    partnerLines.push(
      `${partnerName(e.partnerId)}的${e.location}招商会（${e.scale} 人）定于 ${e.date}，${e.status}`
    )
  })

  const allLines = [...directLines, ...partnerLines]
  let line2 = '二、今日核心事宜：'
  if (!allLines.length) {
    line2 += '\n（今日暂无新跟进 / 协同记录）'
  } else {
    allLines.forEach((s, i) => {
      line2 += `\n${i + 1}. ${s}${/[。！？]$/.test(s) ? '' : '；'}`
    })
  }

  return `${line1}\n${line2}`
}

module.exports = {
  generateDailyReport,
  countBy,
  formatBreakdown
}
