/**
 * 业务 API — 页面只调这里，底层是本地 store（云开通后可替换实现）
 */
const store = require('./store')
const { todayStr, calcDeadline90, isWithinDaysBeforeDeadline, isInCurrentMonth } = require('./date')
const { CHANNELS } = require('./constants')
const { resolveIncentiveStatus } = require('./gmv')
const { generateDailyReport } = require('./report')

function getMerchants(filters = {}) {
  let list = store.list('merchants')
  if (filters.channel) list = list.filter((m) => m.channel === filters.channel)
  if (filters.status) list = list.filter((m) => m.status === filters.status)
  if (filters.partnerId) list = list.filter((m) => m.partnerId === filters.partnerId)
  if (filters.keyword) {
    const kw = String(filters.keyword).trim().toLowerCase()
    list = list.filter(
      (m) =>
        (m.company && m.company.toLowerCase().includes(kw)) ||
        (m.brand && m.brand.toLowerCase().includes(kw)) ||
        (m.contact && m.contact.toLowerCase().includes(kw))
    )
  }
  return list
}

function getMerchant(id) {
  return store.getById('merchants', id)
}

function saveMerchant(doc) {
  if (doc._id) {
    // 直招 / 服务商渠道切换时同步 partnerId
    const patch = { ...doc }
    if (patch.channel === CHANNELS.DIRECT) patch.partnerId = ''
    if (patch.status === '已入驻' && !patch.openDate) {
      patch.openDate = todayStr()
    }
    const updated = store.update('merchants', doc._id, patch)
    syncIncentiveForMerchant(updated)
    return updated
  }
  const created = store.add('merchants', {
    ...doc,
    partnerId: doc.channel === CHANNELS.PARTNER ? doc.partnerId || '' : '',
    openDate: doc.status === '已入驻' ? doc.openDate || todayStr() : doc.openDate || '',
    createdAt: todayStr()
  })
  syncIncentiveForMerchant(created)
  return created
}

function syncIncentiveForMerchant(merchant) {
  if (!merchant || merchant.channel !== CHANNELS.PARTNER || merchant.status !== '已入驻') return
  if (!merchant.openDate) return
  const existing = store.list('incentives', (x) => x.merchantId === merchant._id)[0]
  const settings = store.getSettings()
  if (existing) {
    store.update('incentives', existing._id, {
      partnerId: merchant.partnerId,
      openDate: merchant.openDate,
      deadline90: calcDeadline90(merchant.openDate)
    })
  } else {
    const base = {
      merchantId: merchant._id,
      partnerId: merchant.partnerId,
      openDate: merchant.openDate,
      deadline90: calcDeadline90(merchant.openDate),
      gmv: 0,
      gmvStages: [],
      createdAt: todayStr()
    }
    const resolved = resolveIncentiveStatus(base, settings.gmvTiers)
    store.add('incentives', {
      ...base,
      tier: resolved.tier,
      incentiveStatus: resolved.incentiveStatus
    })
  }
}

function getFollowsByMerchant(merchantId) {
  return store
    .list('follows', (f) => f.merchantId === merchantId)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
}

function addFollow(doc) {
  const item = store.add('follows', {
    ...doc,
    date: doc.date || todayStr(),
    issueTags: doc.issueTags || [],
    createdAt: todayStr()
  })
  // 触达打通：邮件方式同步一条触达记录，避免重复手记
  if (doc.method === '邮件') {
    store.add('outreaches', {
      targetType: '商家',
      targetId: doc.merchantId,
      targetName: (getMerchant(doc.merchantId) || {}).brand || '',
      templateId: doc.templateId || '',
      templateName: doc.templateName || '',
      date: item.date,
      replied: false,
      followId: item._id,
      createdAt: todayStr()
    })
  }
  return item
}

function getPartners() {
  return store.list('partners')
}

function getPartner(id) {
  return store.getById('partners', id)
}

function savePartner(doc) {
  if (doc._id) return store.update('partners', doc._id, doc)
  return store.add('partners', { ...doc, createdAt: todayStr() })
}

function getPartnerStats(partnerId) {
  const merchants = getMerchants({ partnerId })
  const total = merchants.length
  const opened = merchants.filter((m) => m.status === '已入驻').length
  const rate = total ? Math.round((opened / total) * 100) : 0
  return { total, opened, rate }
}

function getCollabs(partnerId) {
  return store
    .list('collabs', (c) => !partnerId || c.partnerId === partnerId)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
}

function addCollab(doc) {
  return store.add('collabs', { ...doc, date: doc.date || todayStr(), createdAt: todayStr() })
}

function getEvents(partnerId) {
  return store
    .list('events', (e) => !partnerId || e.partnerId === partnerId)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
}

function saveEvent(doc) {
  if (doc._id) return store.update('events', doc._id, doc)
  return store.add('events', {
    ...doc,
    merchantCount: doc.merchantCount || 0,
    merchantIds: doc.merchantIds || [],
    createdAt: todayStr()
  })
}

function getIncentives(partnerId) {
  const settings = store.getSettings()
  return store
    .list('incentives', (i) => !partnerId || i.partnerId === partnerId)
    .map((rec) => {
      const merchant = getMerchant(rec.merchantId)
      const resolved = resolveIncentiveStatus(rec, settings.gmvTiers)
      return {
        ...rec,
        ...resolved,
        merchantName: merchant ? merchant.brand || merchant.company : '',
        daysLeft: rec.deadline90
          ? require('./date').diffDays(todayStr(), rec.deadline90)
          : null
      }
    })
}

function saveIncentive(doc) {
  const settings = store.getSettings()
  const resolved = resolveIncentiveStatus(doc, settings.gmvTiers)
  const patch = {
    ...doc,
    deadline90: doc.openDate ? calcDeadline90(doc.openDate) : doc.deadline90,
    tier: resolved.tier,
    incentiveStatus:
      doc.incentiveStatus === '激励已发放' ? '激励已发放' : resolved.incentiveStatus
  }
  if (doc._id) return store.update('incentives', doc._id, patch)
  return store.add('incentives', { ...patch, gmvStages: doc.gmvStages || [], createdAt: todayStr() })
}

function getLeads(filters = {}) {
  let list = store.list('leads')
  if (filters.status) list = list.filter((l) => l.status === filters.status)
  if (filters.type) list = list.filter((l) => l.type === filters.type)
  return list
}

function saveLead(doc) {
  if (doc._id) return store.update('leads', doc._id, doc)
  return store.add('leads', { ...doc, createdAt: todayStr() })
}

/** 线索转正式跟进 */
function promoteLead(leadId) {
  const lead = store.getById('leads', leadId)
  if (!lead) return null
  store.update('leads', leadId, { status: '已转正式跟进' })
  if (lead.type === '商家') {
    return saveMerchant({
      company: lead.name,
      brand: lead.name,
      category: lead.categoryOrService || '',
      region: lead.region || '其他',
      contact: '',
      email: '',
      phone: '',
      source: lead.source === '展会名片' ? '展会' : lead.source === '转介绍' ? '转介绍' : '邮件触达',
      channel: CHANNELS.DIRECT,
      status: '待联系',
      remark: '由线索池转入'
    })
  }
  return savePartner({
    name: lead.name,
    contact: '',
    region: lead.region || '其他',
    exclusiveLink: '',
    status: '洽谈中'
  })
}

function getTemplates() {
  return store.list('templates')
}

function saveTemplate(doc) {
  if (doc._id) return store.update('templates', doc._id, doc)
  return store.add('templates', { ...doc, createdAt: todayStr() })
}

function removeTemplate(id) {
  return store.remove('templates', id)
}

function getSettings() {
  return store.getSettings()
}

function saveSettings(patch) {
  return store.saveSettings(patch)
}

function getDashboard() {
  const settings = getSettings()
  const merchants = getMerchants()
  const partners = getPartners()
  const follows = store.list('follows')
  const collabs = store.list('collabs')
  const incentives = store.list('incentives')
  const today = todayStr()

  const achievedList = merchants.filter((m) => m.status === '已入驻')
  const directAchieved = achievedList.filter((m) => m.channel === CHANNELS.DIRECT).length
  const partnerAchieved = achievedList.filter((m) => m.channel === CHANNELS.PARTNER).length
  const target = settings.monthlyTarget || 7
  const achieved = achievedList.length
  const remain = Math.max(target - achieved, 0)

  // 今日待跟进：下次跟进日期 = 今天
  const dueFollows = follows
    .filter((f) => f.nextFollowDate === today)
    .map((f) => {
      const m = merchants.find((x) => x._id === f.merchantId)
      return {
        type: 'merchant',
        id: f.merchantId,
        title: m ? m.brand || m.company : '商家',
        subtitle: f.content || '待跟进',
        tag: m ? m.status : ''
      }
    })

  // 90 天 GMV 截止日前 7 天提醒
  const dueGmv = incentives
    .filter((i) => isWithinDaysBeforeDeadline(i.deadline90, 7))
    .map((i) => {
      const m = merchants.find((x) => x._id === i.merchantId)
      return {
        type: 'gmv',
        id: i.merchantId,
        incentiveId: i._id,
        partnerId: i.partnerId,
        title: m ? m.brand || m.company : '店铺',
        subtitle: `90天 GMV 截止 ${i.deadline90}`,
        tag: '激励临期'
      }
    })

  // 最近动态
  const recentFollows = follows.slice(0, 10).map((f) => {
    const m = merchants.find((x) => x._id === f.merchantId)
    return {
      type: 'follow',
      date: f.date,
      text: `${m ? m.brand || m.company : '商家'}：${f.content}`
    }
  })
  const recentCollabs = collabs.slice(0, 10).map((c) => {
    const p = partners.find((x) => x._id === c.partnerId)
    return {
      type: 'collab',
      date: c.date,
      text: `${p ? p.name : '服务商'}：${c.content || c.type}`
    }
  })
  const recent = [...recentFollows, ...recentCollabs]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .slice(0, 3)

  return {
    target,
    achieved,
    remain,
    directAchieved,
    partnerAchieved,
    dueList: [...dueFollows, ...dueGmv],
    recent,
    today
  }
}

function buildReportText() {
  return generateDailyReport({
    merchants: store.list('merchants'),
    follows: store.list('follows'),
    collabs: store.list('collabs'),
    partners: store.list('partners'),
    events: store.list('events'),
    settings: store.getSettings()
  })
}

function resetSeed() {
  return store.resetWithSeed()
}

function associateMerchantToPartner(merchantId, partnerId) {
  const m = getMerchant(merchantId)
  if (!m) return null
  return saveMerchant({
    ...m,
    channel: CHANNELS.PARTNER,
    partnerId
  })
}

module.exports = {
  getMerchants,
  getMerchant,
  saveMerchant,
  getFollowsByMerchant,
  addFollow,
  getPartners,
  getPartner,
  savePartner,
  getPartnerStats,
  getCollabs,
  addCollab,
  getEvents,
  saveEvent,
  getIncentives,
  saveIncentive,
  getLeads,
  saveLead,
  promoteLead,
  getTemplates,
  saveTemplate,
  removeTemplate,
  getSettings,
  saveSettings,
  getDashboard,
  buildReportText,
  resetSeed,
  associateMerchantToPartner,
  todayStr,
  isInCurrentMonth
}
