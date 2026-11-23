/** 招商跟进 — 浏览器网页版（localStorage，无需微信） */

const TZ = 'America/Los_Angeles'
const STORE_KEY = 'zhaoshang_web_v1'

const MERCHANT_STATUSES = ['待联系','已发邮件','已回复','资料审核','API对接中','已入驻','拒绝','搁置']
const REGIONS = ['美东','美西','其他']
const MERCHANT_SOURCES = ['展会','邮件触达','推荐','转介绍']
const FOLLOW_METHODS = ['电话','邮件','钉钉']
const PARTNER_STATUSES = ['洽谈中','合作中','暂停']
const COLLAB_TYPES = ['推荐商家','招商会计划','会后跟进','日常协同']
const EVENT_STATUSES = ['计划中','已举办','会后跟进中']
const LEAD_STATUSES = ['待筛选','已联系','不合适','已转正式跟进']
const LEAD_SOURCES = ['展会名片','转介绍','网上收集']
const DEFAULT_TAGS = ['自发货需求','自发货与官配差额补贴','上品后如何推流','MCF订单无法履约','批量改库存','API对接问题','EDD审核问题']
const GMV_TIERS = [{ name: '一档', min: 10000 }, { name: '二档', min: 50000 }, { name: '三档', min: 100000 }]

function pad(n) { return n < 10 ? `0${n}` : `${n}` }

function partsInLA(input = new Date()) {
  const d = input instanceof Date ? input : new Date(input)
  const map = {}
  new Intl.DateTimeFormat('en-US', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false
  }).formatToParts(d).forEach((p) => { if (p.type !== 'literal') map[p.type] = p.value })
  if (map.hour === '24') map.hour = '00'
  return map
}

function formatDate(input) {
  const p = partsInLA(input || new Date())
  return `${p.year}-${p.month}-${p.day}`
}
function todayStr() { return formatDate(new Date()) }
function addDays(dateStr, days) {
  const [y, m, d] = String(dateStr).split('-').map(Number)
  const next = new Date(Date.UTC(y, m - 1, d, 12) + days * 86400000)
  return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`
}
function diffDays(a, b) {
  const [y1,m1,d1] = String(a).split('-').map(Number)
  const [y2,m2,d2] = String(b).split('-').map(Number)
  return Math.round((Date.UTC(y2,m2-1,d2,12) - Date.UTC(y1,m1-1,d1,12)) / 86400000)
}
function calcDeadline90(openDate) { return addDays(openDate, 90) }
function isWithinDaysBeforeDeadline(deadline, days = 7) {
  if (!deadline) return false
  const left = diffDays(todayStr(), deadline)
  return left >= 0 && left <= days
}
function isInCurrentMonth(dateStr) {
  if (!dateStr) return false
  const p = partsInLA(new Date())
  return String(dateStr).slice(0, 7) === `${p.year}-${p.month}`
}

function calcTier(gmv, tiers = GMV_TIERS) {
  const amount = Number(gmv) || 0
  let tierIndex = -1, tierName = '未达标'
  ;[...tiers].sort((a,b)=>a.min-b.min).forEach((t,i) => {
    if (amount >= t.min) { tierIndex = i; tierName = t.name }
  })
  return { tierName, tierIndex, statusLabel: tierIndex < 0 ? '未达标' : `已达${tierName}` }
}

function uid(prefix) {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random()*10000)}`
}

function buildSeed() {
  const today = todayStr()
  const openDate = addDays(today, -84)
  const deadline = calcDeadline90(openDate)
  const partnerId = 'partner_seed_1'
  return {
    merchants: [
      { _id: 'merchant_direct_1', company: 'Pacific Home Goods LLC', brand: 'PacificHome', category: '家居', region: '美西', contact: 'Sarah Lee', email: 'sarah@pacifichome.example', phone: '+1-415-555-0101', source: '展会', channel: '直招', partnerId: '', status: '已回复', openDate: '', remark: '展会认识，待电话答疑自发货补贴', createdAt: addDays(today, -10) },
      { _id: 'merchant_direct_2', company: 'EastPeak Outdoor Inc', brand: 'EastPeak', category: '户外', region: '美东', contact: 'James Wong', email: 'james@eastpeak.example', phone: '+1-212-555-0188', source: '邮件触达', channel: '直招', partnerId: '', status: '资料审核', openDate: '', remark: '协助完成金融侧 EDD 审核', createdAt: addDays(today, -20) },
      { _id: 'merchant_partner_1', company: 'LA Beauty Collective', brand: 'LuminaBeauty', category: '美妆', region: '美西', contact: 'Amy Park', email: 'amy@luminabeauty.example', phone: '+1-310-555-0144', source: '推荐', channel: '服务商', partnerId, status: '已入驻', openDate, remark: '服务商 A 带来，GMV 跟踪中', createdAt: addDays(today, -90) },
      { _id: 'merchant_partner_2', company: 'Summit Gadgets Co', brand: 'SummitG', category: '消费电子', region: '美西', contact: 'David Kim', email: 'david@summitg.example', phone: '+1-408-555-0199', source: '推荐', channel: '服务商', partnerId, status: '已回复', openDate: '', remark: '服务商推荐，资料已发', createdAt: addDays(today, -5) }
    ],
    follows: [
      { _id: 'follow_1', merchantId: 'merchant_direct_1', date: addDays(today, -2), method: '邮件', content: '展会后首次跟进，发送开店资料包', nextFollowDate: today, issueTags: ['自发货需求'], createdAt: addDays(today, -2) },
      { _id: 'follow_2', merchantId: 'merchant_direct_2', date: today, method: '钉钉', content: '协助触发 EDD 的商家完成金融侧审核', nextFollowDate: addDays(today, 2), issueTags: ['EDD审核问题'], createdAt: today },
      { _id: 'follow_3', merchantId: 'merchant_partner_2', date: addDays(today, -1), method: '邮件', content: '服务商推荐后已发资料，等待回复', nextFollowDate: addDays(today, 1), issueTags: [], createdAt: addDays(today, -1) }
    ],
    partners: [
      { _id: partnerId, name: '西海岸跨境服务商 A', contact: 'Mike Chen', region: '美西', exclusiveLink: 'https://sell.aliexpress.com/us/?partner=eason-partner-A', status: '合作中', createdAt: addDays(today, -60) }
    ],
    collabs: [
      { _id: 'collab_1', partnerId, date: today, type: '推荐商家', content: '服务商 A 推荐 5 家新商家，已发资料', createdAt: today }
    ],
    events: [
      { _id: 'event_1', partnerId, date: addDays(today, 3), location: '洛杉矶', scale: 80, status: '计划中', merchantCount: 0, createdAt: addDays(today, -7) }
    ],
    incentives: [
      { _id: 'incentive_1', merchantId: 'merchant_partner_1', partnerId, openDate, deadline90: deadline, gmv: 12500, gmvStages: [{ date: addDays(today, -5), amount: 12500, note: '首月录入' }], tier: '一档', incentiveStatus: '已达某档', createdAt: openDate }
    ],
    leads: [
      { _id: 'lead_1', type: '商家', name: 'Nova Kitchenware', categoryOrService: '厨具', region: '美东', source: '展会名片', status: '待筛选', createdAt: addDays(today, -1) },
      { _id: 'lead_2', type: '服务商', name: '东岸跨境孵化中心', categoryOrService: '入驻代运营', region: '美东', source: '转介绍', status: '待筛选', createdAt: addDays(today, -3) }
    ],
    templates: [
      { _id: 'tpl_1', name: '首次触达（英文）', lang: '英文', purpose: '首次触达', content: "Hi {{contact}},\n\nI'm Eason from the AliExpress US Marketplace Business Development team. I came across {{brand}} and believe there's a strong fit for our US marketplace.\n\nWe help brands open a store quickly and scale with local fulfillment options. Would you be open to a 20-minute intro call this week?\n\nBest regards,\nEason", createdAt: today },
      { _id: 'tpl_2', name: '跟进催促（中文）', lang: '中文', purpose: '跟进催促', content: '{{contact}} 您好，\n\n我是 AliExpress 美国 marketplace 招商的 Eason。上次沟通后想再跟进一下 {{brand}} 的开店进展——资料是否齐全？是否还有自发货 / EDD 等卡点需要我协助？\n\n方便的话本周约个短会，我帮您把下一步路径理清。\n\n谢谢！\nEason', createdAt: today }
    ],
    settings: {
      _id: 'settings_1',
      monthlyTarget: 7,
      issueTags: [...DEFAULT_TAGS],
      gmvTiers: GMV_TIERS.map((t) => ({ ...t })),
      easonPersonalLink: 'https://sell.aliexpress.com/us/?ref=eason-personal'
    }
  }
}

function readDb() {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch { return null }
}
function writeDb(db) { localStorage.setItem(STORE_KEY, JSON.stringify(db)); return db }
function ensureDb() {
  let db = readDb()
  if (!db || !db.settings) { db = buildSeed(); writeDb(db) }
  return db
}
function list(col, fn) {
  const arr = ensureDb()[col] || []
  return fn ? arr.filter(fn) : [...arr]
}
function getById(col, id) { return list(col).find((x) => x._id === id) || null }
function add(col, doc) {
  const db = ensureDb()
  const item = { ...doc, _id: doc._id || uid(col) }
  db[col] = db[col] || []
  db[col].unshift(item)
  writeDb(db)
  return item
}
function update(col, id, patch) {
  const db = ensureDb()
  const i = (db[col] || []).findIndex((x) => x._id === id)
  if (i < 0) return null
  db[col][i] = { ...db[col][i], ...patch, _id: id }
  writeDb(db)
  return db[col][i]
}
function getSettings() { return { ...ensureDb().settings } }
function saveSettings(patch) {
  const db = ensureDb()
  db.settings = { ...db.settings, ...patch }
  writeDb(db)
  return db.settings
}
function resetSeed() { return writeDb(buildSeed()) }

function getMerchants(filters = {}) {
  let arr = list('merchants')
  if (filters.channel) arr = arr.filter((m) => m.channel === filters.channel)
  if (filters.status) arr = arr.filter((m) => m.status === filters.status)
  if (filters.partnerId) arr = arr.filter((m) => m.partnerId === filters.partnerId)
  if (filters.keyword) {
    const kw = filters.keyword.trim().toLowerCase()
    arr = arr.filter((m) =>
      (m.company || '').toLowerCase().includes(kw) ||
      (m.brand || '').toLowerCase().includes(kw) ||
      (m.contact || '').toLowerCase().includes(kw)
    )
  }
  return arr
}

function saveMerchant(doc) {
  const patch = { ...doc }
  if (patch.channel === '直招') patch.partnerId = ''
  if (patch.status === '已入驻' && !patch.openDate) patch.openDate = todayStr()
  let saved
  if (doc._id && getById('merchants', doc._id)) saved = update('merchants', doc._id, patch)
  else saved = add('merchants', { ...patch, createdAt: todayStr() })
  syncIncentive(saved)
  return saved
}

function syncIncentive(merchant) {
  if (!merchant || merchant.channel !== '服务商' || merchant.status !== '已入驻' || !merchant.openDate) return
  const existing = list('incentives', (x) => x.merchantId === merchant._id)[0]
  const base = {
    partnerId: merchant.partnerId,
    openDate: merchant.openDate,
    deadline90: calcDeadline90(merchant.openDate)
  }
  if (existing) update('incentives', existing._id, base)
  else {
    const info = calcTier(0)
    add('incentives', { ...base, merchantId: merchant._id, gmv: 0, gmvStages: [], tier: info.tierName, incentiveStatus: '未达标', createdAt: todayStr() })
  }
}

function addFollow(doc) {
  return add('follows', { ...doc, date: doc.date || todayStr(), issueTags: doc.issueTags || [], createdAt: todayStr() })
}

function partnerStats(partnerId) {
  const ms = getMerchants({ partnerId })
  const total = ms.length
  const opened = ms.filter((m) => m.status === '已入驻').length
  return { total, opened, rate: total ? Math.round((opened / total) * 100) : 0 }
}

function saveIncentive(doc) {
  const info = calcTier(doc.gmv, getSettings().gmvTiers)
  const patch = {
    ...doc,
    deadline90: doc.openDate ? calcDeadline90(doc.openDate) : doc.deadline90,
    tier: info.tierName,
    incentiveStatus: doc.incentiveStatus === '激励已发放' ? '激励已发放' : (info.tierIndex < 0 ? '未达标' : '已达某档')
  }
  if (doc._id && getById('incentives', doc._id)) return update('incentives', doc._id, patch)
  return add('incentives', { ...patch, gmvStages: doc.gmvStages || [], createdAt: todayStr() })
}

function generateDailyReport() {
  const settings = getSettings()
  const merchants = list('merchants')
  const partners = list('partners')
  const today = todayStr()
  const target = settings.monthlyTarget || 7
  const achieved = merchants.filter((m) => m.status === '已入驻')
  const byRegion = {}
  achieved.forEach((m) => { byRegion[m.region || '其他'] = (byRegion[m.region || '其他'] || 0) + 1 })
  const regionText = Object.keys(byRegion).map((k) => `${k} ${byRegion[k]} 家`).join('、') || '暂无'
  const partnerCount = achieved.filter((m) => m.channel === '服务商' && isInCurrentMonth(m.openDate || m.createdAt || '')).length
  const line1 = `一、整体目标进度：本月招商目标 ${target} 家，已达成 ${achieved.length} 家（${regionText}）；服务商渠道本月带来开店 ${partnerCount} 家。`

  const todayFollows = list('follows').filter((f) => f.date === today)
  const todayCollabs = list('collabs').filter((c) => c.date === today)
  const lines = []
  todayFollows.forEach((f) => {
    const tags = (f.issueTags || []).length ? `，问题集中在${f.issueTags.join('、')}` : ''
    lines.push(`${f.content}${tags}`)
  })
  todayCollabs.forEach((c) => lines.push(c.content || c.type))
  list('events').filter((e) => e.date === today).forEach((e) => {
    const p = partners.find((x) => x._id === e.partnerId)
    lines.push(`${p ? p.name : '服务商'}的${e.location}招商会（${e.scale} 人）定于 ${e.date}，${e.status}`)
  })

  let line2 = '二、今日核心事宜：'
  if (!lines.length) line2 += '\n（今日暂无新跟进 / 协同记录）'
  else lines.forEach((s, i) => { line2 += `\n${i + 1}. ${s}${/[。！？]$/.test(s) ? '' : '；'}` })
  return `${line1}\n${line2}`
}

function getDashboard() {
  const settings = getSettings()
  const merchants = list('merchants')
  const partners = list('partners')
  const follows = list('follows')
  const collabs = list('collabs')
  const incentives = list('incentives')
  const today = todayStr()
  const achievedList = merchants.filter((m) => m.status === '已入驻')
  const target = settings.monthlyTarget || 7
  const achieved = achievedList.length
  const dueFollows = follows.filter((f) => f.nextFollowDate === today).map((f) => {
    const m = merchants.find((x) => x._id === f.merchantId)
    return { type: 'merchant', id: f.merchantId, title: m ? (m.brand || m.company) : '商家', subtitle: f.content || '待跟进', tag: m ? m.status : '' }
  })
  const dueGmv = incentives.filter((i) => isWithinDaysBeforeDeadline(i.deadline90, 7)).map((i) => {
    const m = merchants.find((x) => x._id === i.merchantId)
    return { type: 'gmv', id: i.merchantId, partnerId: i.partnerId, title: m ? (m.brand || m.company) : '店铺', subtitle: `90天 GMV 截止 ${i.deadline90}`, tag: '激励临期' }
  })
  const recent = [
    ...follows.slice(0, 10).map((f) => {
      const m = merchants.find((x) => x._id === f.merchantId)
      return { date: f.date, text: `${m ? (m.brand || m.company) : '商家'}：${f.content}` }
    }),
    ...collabs.slice(0, 10).map((c) => {
      const p = partners.find((x) => x._id === c.partnerId)
      return { date: c.date, text: `${p ? p.name : '服务商'}：${c.content || c.type}` }
    })
  ].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 3)

  return {
    today, target, achieved, remain: Math.max(target - achieved, 0),
    directAchieved: achievedList.filter((m) => m.channel === '直招').length,
    partnerAchieved: achievedList.filter((m) => m.channel === '服务商').length,
    dueList: [...dueFollows, ...dueGmv], recent
  }
}

/* ---------------- UI ---------------- */

const state = {
  page: 'home',
  merchantId: null,
  partnerId: null,
  filters: { keyword: '', channel: '', status: '' },
  reportText: ''
}

const pages = [
  { id: 'home', label: '首页' },
  { id: 'merchants', label: '商家' },
  { id: 'partners', label: '服务商' },
  { id: 'leads', label: '线索池' },
  { id: 'outreach', label: '触达工具箱' },
  { id: 'report', label: '日报' },
  { id: 'settings', label: '设置' }
]

const $ = (sel) => document.querySelector(sel)
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))

function toast(msg) {
  const el = document.createElement('div')
  el.textContent = msg
  Object.assign(el.style, {
    position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%)',
    background: '#0B3D2E', color: '#fff', padding: '10px 16px', borderRadius: '999px',
    zIndex: 99, fontSize: '14px', boxShadow: '0 8px 24px rgba(0,0,0,.2)'
  })
  document.body.appendChild(el)
  setTimeout(() => el.remove(), 1800)
}

async function copyText(text) {
  await navigator.clipboard.writeText(text)
  toast('已复制')
}

function openModal(html) {
  $('#modal').innerHTML = html
  $('#modalMask').classList.remove('hidden')
}
function closeModal() { $('#modalMask').classList.add('hidden') }

function go(page, extra = {}) {
  state.page = page
  Object.assign(state, extra)
  render()
}

function renderNav() {
  $('#nav').innerHTML = pages.map((p) =>
    `<button class="${state.page === p.id || (['merchant-detail'].includes(state.page) && p.id==='merchants') || (['partner-detail'].includes(state.page) && p.id==='partners') ? 'active' : ''}" data-page="${p.id}">${p.label}</button>`
  ).join('')
  $('#nav').onclick = (e) => {
    const btn = e.target.closest('button[data-page]')
    if (btn) go(btn.dataset.page)
  }
}

function render() {
  renderNav()
  const titles = {
    home: '招商看板', merchants: '商家', 'merchant-detail': '商家详情',
    partners: '服务商', 'partner-detail': '服务商详情', leads: '线索池',
    outreach: '触达工具箱', report: '招商日报', settings: '设置'
  }
  $('#pageTitle').textContent = titles[state.page] || '招商跟进'
  $('#topActions').innerHTML = ''
  const map = {
    home: renderHome,
    merchants: renderMerchants,
    'merchant-detail': renderMerchantDetail,
    partners: renderPartners,
    'partner-detail': renderPartnerDetail,
    leads: renderLeads,
    outreach: renderOutreach,
    report: renderReport,
    settings: renderSettings
  }
  ;(map[state.page] || renderHome)()
}

function renderHome() {
  const d = getDashboard()
  $('#topActions').innerHTML = `<button class="btn primary" id="btnReport">生成日报</button>`
  $('#btnReport').onclick = () => go('report')
  $('#content').innerHTML = `
    <section class="hero">
      <div class="hero-label">本月招商进度 · ${esc(d.today)}</div>
      <div class="hero-nums">${d.achieved}<span>/ ${d.target}</span></div>
      <div style="opacity:.8">还差 ${d.remain} 家 · 目标 ${d.target} 家</div>
      <div class="channel-row">
        <div><div class="n">${d.directAchieved}</div><div style="opacity:.75;font-size:13px">直招达成</div></div>
        <div><div class="n">${d.partnerAchieved}</div><div style="opacity:.75;font-size:13px">服务商达成</div></div>
      </div>
    </section>
    <div class="grid-2">
      <section class="card">
        <h2>今日待跟进</h2>
        <div class="list">
          ${d.dueList.length ? d.dueList.map((item) => `
            <div class="list-item" data-due='${esc(JSON.stringify(item))}'>
              <div class="row">
                <div><strong>${esc(item.title)}</strong><div class="muted">${esc(item.subtitle)}</div></div>
                <span class="tag ${item.type==='gmv'?'warn':''}">${esc(item.tag || '跟进')}</span>
              </div>
            </div>`).join('') : '<div class="empty">今天没有到期跟进</div>'}
        </div>
      </section>
      <section class="card">
        <h2>最近动态</h2>
        <div class="list">
          ${d.recent.length ? d.recent.map((r) => `
            <div class="list-item" style="cursor:default">
              <div class="muted">${esc(r.date)}</div>
              <div>${esc(r.text)}</div>
            </div>`).join('') : '<div class="empty">暂无动态</div>'}
        </div>
      </section>
    </div>`
  $('#content').querySelectorAll('[data-due]').forEach((el) => {
    el.onclick = () => {
      const item = JSON.parse(el.dataset.due)
      if (item.type === 'gmv' && item.partnerId) go('partner-detail', { partnerId: item.partnerId })
      else go('merchant-detail', { merchantId: item.id })
    }
  })
}

function renderMerchants() {
  const { keyword, channel, status } = state.filters
  const listData = getMerchants({ keyword, channel: channel || undefined, status: status || undefined })
  $('#topActions').innerHTML = `<button class="btn primary" id="btnAddM">＋ 新增商家</button>`
  $('#btnAddM').onclick = () => openMerchantForm()
  $('#content').innerHTML = `
    <div class="card">
      <div class="toolbar" style="margin-bottom:14px">
        <input class="input search" id="kw" placeholder="搜索公司名或品牌" value="${esc(keyword)}" />
      </div>
      <div class="chips" id="chChips" style="margin-bottom:10px">
        ${['','直招','服务商'].map((c) => `<button class="chip ${channel===c?'active':''}" data-c="${c}">${c||'全部渠道'}</button>`).join('')}
      </div>
      <div class="chips" id="stChips" style="margin-bottom:14px">
        <button class="chip ${!status?'active':''}" data-s="">全部状态</button>
        ${MERCHANT_STATUSES.map((s) => `<button class="chip ${status===s?'active':''}" data-s="${s}">${s}</button>`).join('')}
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>品牌</th><th>公司</th><th>地区</th><th>渠道</th><th>状态</th></tr></thead>
          <tbody>
            ${listData.map((m) => `<tr class="clickable" data-id="${m._id}"><td><strong>${esc(m.brand)}</strong></td><td>${esc(m.company)}</td><td>${esc(m.region)}</td><td>${esc(m.channel)}</td><td><span class="tag">${esc(m.status)}</span></td></tr>`).join('') || '<tr><td colspan="5" class="empty">没有匹配的商家</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>`
  $('#kw').oninput = (e) => { state.filters.keyword = e.target.value; renderMerchants() }
  $('#chChips').onclick = (e) => { const b = e.target.closest('[data-c]'); if (!b) return; state.filters.channel = b.dataset.c; renderMerchants() }
  $('#stChips').onclick = (e) => { const b = e.target.closest('[data-s]'); if (!b) return; state.filters.status = b.dataset.s; renderMerchants() }
  $('#content').querySelectorAll('tr[data-id]').forEach((tr) => {
    tr.onclick = () => go('merchant-detail', { merchantId: tr.dataset.id })
  })
}

function renderMerchantDetail() {
  const m = getById('merchants', state.merchantId)
  if (!m) { go('merchants'); return }
  const follows = list('follows', (f) => f.merchantId === m._id).sort((a,b)=>String(b.date).localeCompare(String(a.date)))
  const partner = m.partnerId ? getById('partners', m.partnerId) : null
  $('#topActions').innerHTML = `
    <button class="btn ghost" id="btnBack">返回</button>
    <button class="btn ghost" id="btnEdit">编辑</button>
    <button class="btn ghost" id="btnStatus">改状态</button>
    <button class="btn primary" id="btnFollow">记一次跟进</button>`
  $('#btnBack').onclick = () => go('merchants')
  $('#btnEdit').onclick = () => openMerchantForm(m)
  $('#btnStatus').onclick = () => {
    const next = prompt(`当前：${m.status}\n输入新状态：\n${MERCHANT_STATUSES.join(' / ')}`, m.status)
    if (!next || !MERCHANT_STATUSES.includes(next)) return
    saveMerchant({ ...m, status: next })
    toast(`已改为${next}`)
    render()
  }
  $('#btnFollow').onclick = () => openFollowForm(m)
  $('#content').innerHTML = `
    <section class="card">
      <div class="row"><h2 style="margin:0;font-size:22px;font-family:var(--display)">${esc(m.brand || m.company)}</h2><span class="tag">${esc(m.status)}</span></div>
      <div class="muted" style="margin:6px 0 14px">${esc(m.company)}</div>
      <div class="form-grid">
        <div><span class="label">品类</span>${esc(m.category||'-')}</div>
        <div><span class="label">地区</span>${esc(m.region||'-')}</div>
        <div><span class="label">联系人</span>${esc(m.contact||'-')}</div>
        <div><span class="label">邮箱</span>${esc(m.email||'-')}</div>
        <div><span class="label">电话</span>${esc(m.phone||'-')}</div>
        <div><span class="label">来源</span>${esc(m.source||'-')}</div>
        <div><span class="label">渠道</span>${esc(m.channel||'-')}</div>
        <div><span class="label">服务商</span>${esc(partner?partner.name:'-')}</div>
        ${m.openDate ? `<div><span class="label">开店日期</span>${esc(m.openDate)}</div>` : ''}
        <div class="full"><span class="label">备注</span>${esc(m.remark||'-')}</div>
      </div>
      <div style="margin-top:14px"><button class="btn ghost small" id="btnLinkP">关联服务商</button></div>
    </section>
    <section class="card">
      <h2>跟进记录</h2>
      <div class="list">
        ${follows.length ? follows.map((f) => `
          <div class="list-item" style="cursor:default">
            <div class="row"><div class="muted">${esc(f.date)} · ${esc(f.method)}</div><div class="muted">${f.nextFollowDate?`下次 ${esc(f.nextFollowDate)}`:''}</div></div>
            <div style="margin:8px 0">${esc(f.content)}</div>
            ${(f.issueTags||[]).map((t)=>`<span class="tag">${esc(t)}</span>`).join('')}
          </div>`).join('') : '<div class="empty">暂无跟进记录</div>'}
      </div>
    </section>`
  $('#btnLinkP').onclick = () => {
    const partners = list('partners')
    const names = partners.map((p) => p.name).concat(['取消关联（改直招）'])
    const pick = prompt(`选择服务商：\n${names.map((n,i)=>`${i+1}. ${n}`).join('\n')}`, '1')
    const idx = Number(pick) - 1
    if (Number.isNaN(idx) || idx < 0 || idx >= names.length) return
    if (idx === names.length - 1) saveMerchant({ ...m, channel: '直招', partnerId: '' })
    else saveMerchant({ ...m, channel: '服务商', partnerId: partners[idx]._id })
    toast('已更新关联')
    render()
  }
}

function openMerchantForm(existing = null) {
  const partners = list('partners')
  const m = existing || { company:'', brand:'', category:'', region:'美东', contact:'', email:'', phone:'', source:'邮件触达', channel:'直招', partnerId:'', status:'待联系', remark:'' }
  openModal(`
    <h3>${existing ? '编辑商家' : '新增商家'}</h3>
    <div class="form-grid">
      <div><label class="label">公司名 *</label><input class="input" id="f_company" value="${esc(m.company)}" /></div>
      <div><label class="label">品牌 *</label><input class="input" id="f_brand" value="${esc(m.brand)}" /></div>
      <div><label class="label">品类</label><input class="input" id="f_category" value="${esc(m.category)}" /></div>
      <div><label class="label">地区</label><select class="select" id="f_region">${REGIONS.map(r=>`<option ${m.region===r?'selected':''}>${r}</option>`).join('')}</select></div>
      <div><label class="label">联系人</label><input class="input" id="f_contact" value="${esc(m.contact)}" /></div>
      <div><label class="label">邮箱</label><input class="input" id="f_email" value="${esc(m.email)}" /></div>
      <div><label class="label">电话</label><input class="input" id="f_phone" value="${esc(m.phone)}" /></div>
      <div><label class="label">来源</label><select class="select" id="f_source">${MERCHANT_SOURCES.map(r=>`<option ${m.source===r?'selected':''}>${r}</option>`).join('')}</select></div>
      <div><label class="label">渠道</label><select class="select" id="f_channel"><option ${m.channel==='直招'?'selected':''}>直招</option><option ${m.channel==='服务商'?'selected':''}>服务商</option></select></div>
      <div><label class="label">服务商</label><select class="select" id="f_partner"><option value="">无</option>${partners.map(p=>`<option value="${p._id}" ${m.partnerId===p._id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></div>
      <div><label class="label">状态</label><select class="select" id="f_status">${MERCHANT_STATUSES.map(r=>`<option ${m.status===r?'selected':''}>${r}</option>`).join('')}</select></div>
      <div class="full"><label class="label">备注</label><textarea class="textarea" id="f_remark">${esc(m.remark)}</textarea></div>
    </div>
    <div class="modal-actions">
      <button class="btn ghost" id="mCancel">取消</button>
      <button class="btn primary" id="mSave">保存</button>
    </div>`)
  $('#mCancel').onclick = closeModal
  $('#mSave').onclick = () => {
    const company = $('#f_company').value.trim()
    const brand = $('#f_brand').value.trim()
    if (!company || !brand) { toast('请填写公司名和品牌'); return }
    const saved = saveMerchant({
      _id: existing?._id,
      company, brand,
      category: $('#f_category').value.trim(),
      region: $('#f_region').value,
      contact: $('#f_contact').value.trim(),
      email: $('#f_email').value.trim(),
      phone: $('#f_phone').value.trim(),
      source: $('#f_source').value,
      channel: $('#f_channel').value,
      partnerId: $('#f_partner').value,
      status: $('#f_status').value,
      remark: $('#f_remark').value.trim(),
      openDate: existing?.openDate || ''
    })
    closeModal()
    toast('已保存')
    go('merchant-detail', { merchantId: saved._id })
  }
}

function openFollowForm(merchant) {
  const tags = getSettings().issueTags || []
  openModal(`
    <h3>记一次跟进 · ${esc(merchant.brand || merchant.company)}</h3>
    <div class="form-grid">
      <div><label class="label">日期</label><input class="input" type="date" id="ff_date" value="${todayStr()}" /></div>
      <div><label class="label">方式</label><select class="select" id="ff_method">${FOLLOW_METHODS.map(x=>`<option>${x}</option>`).join('')}</select></div>
      <div class="full"><label class="label">内容要点 *</label><textarea class="textarea" id="ff_content" placeholder="例如：电话沟通，问自发货补贴"></textarea></div>
      <div><label class="label">下次跟进日期</label><input class="input" type="date" id="ff_next" /></div>
      <div class="full"><label class="label">问题标签</label><div class="chips" id="ff_tags">${tags.map((t)=>`<button type="button" class="chip" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>
    </div>
    <div class="modal-actions">
      <button class="btn ghost" id="mCancel">取消</button>
      <button class="btn primary" id="mSave">保存</button>
    </div>`)
  const selected = new Set()
  $('#ff_tags').onclick = (e) => {
    const b = e.target.closest('[data-tag]')
    if (!b) return
    if (selected.has(b.dataset.tag)) { selected.delete(b.dataset.tag); b.classList.remove('active') }
    else { selected.add(b.dataset.tag); b.classList.add('active') }
  }
  $('#mCancel').onclick = closeModal
  $('#mSave').onclick = () => {
    const content = $('#ff_content').value.trim()
    if (!content) { toast('请填写内容'); return }
    addFollow({
      merchantId: merchant._id,
      date: $('#ff_date').value,
      method: $('#ff_method').value,
      content,
      nextFollowDate: $('#ff_next').value,
      issueTags: [...selected]
    })
    closeModal()
    toast('已记录')
    render()
  }
}

function renderPartners() {
  const partners = list('partners').map((p) => ({ ...p, stats: partnerStats(p._id) }))
  $('#topActions').innerHTML = `<button class="btn primary" id="btnAddP">＋ 新增服务商</button>`
  $('#btnAddP').onclick = () => openPartnerForm()
  $('#content').innerHTML = `
    <div class="list">
      ${partners.map((p) => `
        <div class="card list-item" data-id="${p._id}">
          <div class="row"><strong style="font-size:16px">${esc(p.name)}</strong><span class="tag">${esc(p.status)}</span></div>
          <div class="muted" style="margin:6px 0">${esc(p.region)} · ${esc(p.contact || '未填联系人')}</div>
          <div style="color:var(--bg-deep)">带来 ${p.stats.total} 家 · 已开店 ${p.stats.opened} · 开店率 ${p.stats.rate}%</div>
        </div>`).join('') || '<div class="card empty">暂无服务商</div>'}
    </div>`
  $('#content').querySelectorAll('[data-id]').forEach((el) => {
    el.onclick = () => go('partner-detail', { partnerId: el.dataset.id })
  })
}

function renderPartnerDetail() {
  const p = getById('partners', state.partnerId)
  if (!p) { go('partners'); return }
  const stats = partnerStats(p._id)
  const merchants = getMerchants({ partnerId: p._id })
  const collabs = list('collabs', (c) => c.partnerId === p._id)
  const events = list('events', (e) => e.partnerId === p._id)
  const incentives = list('incentives', (i) => i.partnerId === p._id).map((i) => {
    const m = getById('merchants', i.merchantId)
    const info = calcTier(i.gmv, getSettings().gmvTiers)
    return { ...i, ...info, merchantName: m ? (m.brand || m.company) : '', daysLeft: i.deadline90 ? diffDays(todayStr(), i.deadline90) : null }
  })
  $('#topActions').innerHTML = `
    <button class="btn ghost" id="btnBack">返回</button>
    <button class="btn ghost" id="btnEdit">编辑</button>
    <button class="btn primary" id="btnCopy">复制专属链接</button>`
  $('#btnBack').onclick = () => go('partners')
  $('#btnEdit').onclick = () => openPartnerForm(p)
  $('#btnCopy').onclick = () => { if (p.exclusiveLink) copyText(p.exclusiveLink); else toast('暂无链接') }
  $('#content').innerHTML = `
    <section class="card">
      <div class="row"><h2 style="margin:0;font-size:22px;font-family:var(--display)">${esc(p.name)}</h2><span class="tag">${esc(p.status)}</span></div>
      <div class="muted" style="margin:8px 0">${esc(p.region)} · ${esc(p.contact||'-')}</div>
      <div class="channel-row" style="border:0;padding:0;margin:16px 0;color:inherit">
        <div><div class="n" style="color:var(--bg-deep)">${stats.total}</div><div class="muted">带来商家</div></div>
        <div><div class="n" style="color:var(--bg-deep)">${stats.opened}</div><div class="muted">已开店</div></div>
        <div><div class="n" style="color:var(--bg-deep)">${stats.rate}%</div><div class="muted">开店率</div></div>
      </div>
      <div class="muted">专属定向招商链接（与 Eason 个人链接分开）</div>
      <div style="word-break:break-all;margin:6px 0 10px;color:var(--bg-mid)">${esc(p.exclusiveLink||'未设置')}</div>
      <div class="toolbar">
        <button class="btn ghost small" id="btnAssoc">手动关联商家</button>
        <button class="btn ghost small" id="btnCollab">记协同</button>
        <button class="btn ghost small" id="btnEvent">记招商会</button>
        <button class="btn ghost small" id="btnGmv">录入 GMV</button>
      </div>
    </section>
    <section class="card"><h2>名下商家</h2>
      ${merchants.map(m=>`<div class="list-item" data-mid="${m._id}"><div class="row"><strong>${esc(m.brand||m.company)}</strong><span class="tag">${esc(m.status)}</span></div></div>`).join('') || '<div class="empty">暂无</div>'}
    </section>
    <section class="card"><h2>协同记录</h2>
      ${collabs.map(c=>`<div class="list-item" style="cursor:default"><div class="muted">${esc(c.date)} · ${esc(c.type)}</div><div>${esc(c.content)}</div></div>`).join('') || '<div class="empty">暂无</div>'}
    </section>
    <section class="card"><h2>招商会</h2>
      ${events.map(e=>`<div class="list-item" data-eid="${e._id}"><div class="row"><div>${esc(e.location)} · ${e.scale} 人</div><span class="tag">${esc(e.status)}</span></div><div class="muted">${esc(e.date)}</div></div>`).join('') || '<div class="empty">暂无</div>'}
    </section>
    <section class="card"><h2>激励跟踪（90天 GMV）</h2>
      ${incentives.map(i=>`<div class="list-item" style="cursor:default" data-iid="${i._id}">
        <div class="row"><strong>${esc(i.merchantName)}</strong><span class="tag ${i.incentiveStatus==='未达标'?'warn':'ok'}">${esc(i.incentiveStatus)}</span></div>
        <div class="muted">开店 ${esc(i.openDate)} · 截止 ${esc(i.deadline90)} · 剩余 ${i.daysLeft} 天</div>
        <div>GMV $${esc(i.gmv)} · 档位 ${esc(i.tier)}</div>
        <button class="btn ghost small" style="margin-top:8px" data-edit-gmv="${i._id}">更新 GMV</button>
      </div>`).join('') || '<div class="empty">暂无激励跟踪</div>'}
    </section>`
  $('#content').querySelectorAll('[data-mid]').forEach((el) => el.onclick = () => go('merchant-detail', { merchantId: el.dataset.mid }))
  $('#content').querySelectorAll('[data-eid]').forEach((el) => el.onclick = () => openEventForm(p._id, getById('events', el.dataset.eid)))
  $('#content').querySelectorAll('[data-edit-gmv]').forEach((el) => {
    el.onclick = (e) => { e.stopPropagation(); openGmvForm(p._id, getById('incentives', el.dataset.editGmv)) }
  })
  $('#btnAssoc').onclick = () => {
    const candidates = getMerchants().filter((m) => m.partnerId !== p._id)
    if (!candidates.length) { toast('没有可关联商家'); return }
    const pick = prompt(candidates.map((m,i)=>`${i+1}. ${m.brand||m.company}`).join('\n'), '1')
    const idx = Number(pick) - 1
    if (!candidates[idx]) return
    saveMerchant({ ...candidates[idx], channel: '服务商', partnerId: p._id })
    toast('已关联')
    render()
  }
  $('#btnCollab').onclick = () => openCollabForm(p._id)
  $('#btnEvent').onclick = () => openEventForm(p._id)
  $('#btnGmv').onclick = () => openGmvForm(p._id)
}

function openPartnerForm(existing = null) {
  const p = existing || { name:'', contact:'', region:'美西', exclusiveLink:'', status:'洽谈中' }
  openModal(`
    <h3>${existing?'编辑服务商':'新增服务商'}</h3>
    <div class="form-grid">
      <div class="full"><label class="label">名称 *</label><input class="input" id="p_name" value="${esc(p.name)}" /></div>
      <div><label class="label">联系人</label><input class="input" id="p_contact" value="${esc(p.contact)}" /></div>
      <div><label class="label">地区</label><select class="select" id="p_region">${REGIONS.map(r=>`<option ${p.region===r?'selected':''}>${r}</option>`).join('')}</select></div>
      <div class="full"><label class="label">专属定向招商链接</label><input class="input" id="p_link" value="${esc(p.exclusiveLink)}" /></div>
      <div><label class="label">合作状态</label><select class="select" id="p_status">${PARTNER_STATUSES.map(r=>`<option ${p.status===r?'selected':''}>${r}</option>`).join('')}</select></div>
    </div>
    <div class="modal-actions"><button class="btn ghost" id="mCancel">取消</button><button class="btn primary" id="mSave">保存</button></div>`)
  $('#mCancel').onclick = closeModal
  $('#mSave').onclick = () => {
    const name = $('#p_name').value.trim()
    if (!name) { toast('请填写名称'); return }
    const doc = { name, contact: $('#p_contact').value.trim(), region: $('#p_region').value, exclusiveLink: $('#p_link').value.trim(), status: $('#p_status').value }
    let saved
    if (existing) saved = update('partners', existing._id, doc)
    else saved = add('partners', { ...doc, createdAt: todayStr() })
    closeModal(); toast('已保存'); go('partner-detail', { partnerId: saved._id })
  }
}

function openCollabForm(partnerId) {
  openModal(`
    <h3>记协同</h3>
    <div class="form-grid">
      <div><label class="label">日期</label><input class="input" type="date" id="c_date" value="${todayStr()}" /></div>
      <div><label class="label">类型</label><select class="select" id="c_type">${COLLAB_TYPES.map(x=>`<option>${x}</option>`).join('')}</select></div>
      <div class="full"><label class="label">内容 *</label><textarea class="textarea" id="c_content" placeholder="例如：服务商 A 推荐 5 家新商家，已发资料"></textarea></div>
    </div>
    <div class="modal-actions"><button class="btn ghost" id="mCancel">取消</button><button class="btn primary" id="mSave">保存</button></div>`)
  $('#mCancel').onclick = closeModal
  $('#mSave').onclick = () => {
    const content = $('#c_content').value.trim()
    if (!content) { toast('请填写内容'); return }
    add('collabs', { partnerId, date: $('#c_date').value, type: $('#c_type').value, content, createdAt: todayStr() })
    closeModal(); toast('已保存'); render()
  }
}

function openEventForm(partnerId, existing = null) {
  const e = existing || { date: todayStr(), location: '', scale: 50, status: '计划中', merchantCount: 0 }
  openModal(`
    <h3>${existing?'编辑招商会':'记招商会'}</h3>
    <div class="form-grid">
      <div><label class="label">时间</label><input class="input" type="date" id="e_date" value="${esc(e.date)}" /></div>
      <div><label class="label">地点 *</label><input class="input" id="e_loc" value="${esc(e.location)}" /></div>
      <div><label class="label">人数</label><input class="input" type="number" id="e_scale" value="${esc(e.scale)}" /></div>
      <div><label class="label">状态</label><select class="select" id="e_status">${EVENT_STATUSES.map(x=>`<option ${e.status===x?'selected':''}>${x}</option>`).join('')}</select></div>
      <div><label class="label">会后带来商家数</label><input class="input" type="number" id="e_count" value="${esc(e.merchantCount||0)}" /></div>
    </div>
    <div class="modal-actions"><button class="btn ghost" id="mCancel">取消</button><button class="btn primary" id="mSave">保存</button></div>`)
  $('#mCancel').onclick = closeModal
  $('#mSave').onclick = () => {
    const location = $('#e_loc').value.trim()
    if (!location) { toast('请填地点'); return }
    const doc = { partnerId, date: $('#e_date').value, location, scale: Number($('#e_scale').value)||0, status: $('#e_status').value, merchantCount: Number($('#e_count').value)||0 }
    if (existing) update('events', existing._id, doc)
    else add('events', { ...doc, createdAt: todayStr() })
    closeModal(); toast('已保存'); render()
  }
}

function openGmvForm(partnerId, existing = null) {
  const opened = getMerchants({ partnerId }).filter((m) => m.status === '已入驻')
  const first = existing ? getById('merchants', existing.merchantId) : opened[0]
  openModal(`
    <h3>激励 GMV</h3>
    <div class="form-grid">
      <div class="full"><label class="label">商家</label>
        ${existing ? `<div>${esc(first?.brand || '')}</div>` : `<select class="select" id="g_m">${opened.map(m=>`<option value="${m._id}">${esc(m.brand||m.company)}</option>`).join('')}</select>`}
      </div>
      <div><label class="label">开店日期</label><input class="input" type="date" id="g_open" value="${esc(existing?.openDate || first?.openDate || todayStr())}" /></div>
      <div><label class="label">累计 GMV（美元）</label><input class="input" type="number" id="g_gmv" value="${esc(existing?.gmv ?? 0)}" /></div>
      <div class="full"><label class="label">激励状态</label>
        <select class="select" id="g_status">
          <option ${(!existing || existing.incentiveStatus==='未达标')?'selected':''}>未达标</option>
          <option ${existing?.incentiveStatus==='已达某档'?'selected':''}>已达某档</option>
          <option ${existing?.incentiveStatus==='激励已发放'?'selected':''}>激励已发放</option>
        </select>
      </div>
    </div>
    <div class="modal-actions"><button class="btn ghost" id="mCancel">取消</button><button class="btn primary" id="mSave">保存</button></div>`)
  $('#mCancel').onclick = closeModal
  $('#mSave').onclick = () => {
    const merchantId = existing?.merchantId || $('#g_m')?.value
    if (!merchantId) { toast('请选择商家'); return }
    saveIncentive({
      _id: existing?._id,
      partnerId,
      merchantId,
      openDate: $('#g_open').value,
      gmv: Number($('#g_gmv').value) || 0,
      incentiveStatus: $('#g_status').value,
      gmvStages: [...(existing?.gmvStages || []), { date: todayStr(), amount: Number($('#g_gmv').value)||0, note: '手动录入' }]
    })
    closeModal(); toast('已保存'); render()
  }
}

function renderLeads() {
  const leads = list('leads')
  $('#topActions').innerHTML = `<button class="btn primary" id="btnAddL">＋ 新增线索</button>`
  $('#btnAddL').onclick = () => openLeadForm()
  $('#content').innerHTML = `
    <div class="list">
      ${leads.map((l) => `
        <div class="card">
          <div class="row"><div><strong>${esc(l.name)}</strong><div class="muted">${esc(l.type)} · ${esc(l.categoryOrService)} · ${esc(l.region)} · ${esc(l.source)}</div></div><span class="tag">${esc(l.status)}</span></div>
          <div class="toolbar" style="margin-top:12px">
            <button class="btn ghost small" data-edit="${l._id}">编辑</button>
            ${l.status!=='已转正式跟进' && l.status!=='不合适' ? `<button class="btn primary small" data-promote="${l._id}">转正式跟进</button>` : ''}
            ${l.status==='待筛选'||l.status==='已联系' ? `<button class="btn ghost small" data-bad="${l._id}">不合适</button>` : ''}
          </div>
        </div>`).join('') || '<div class="card empty">线索池为空</div>'}
    </div>`
  $('#content').querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => openLeadForm(getById('leads', b.dataset.edit)))
  $('#content').querySelectorAll('[data-bad]').forEach((b) => b.onclick = () => { update('leads', b.dataset.bad, { status: '不合适' }); render() })
  $('#content').querySelectorAll('[data-promote]').forEach((b) => b.onclick = () => {
    const lead = getById('leads', b.dataset.promote)
    update('leads', lead._id, { status: '已转正式跟进' })
    if (lead.type === '商家') {
      saveMerchant({ company: lead.name, brand: lead.name, category: lead.categoryOrService, region: lead.region, contact:'', email:'', phone:'', source: lead.source==='展会名片'?'展会':(lead.source==='转介绍'?'转介绍':'邮件触达'), channel:'直招', status:'待联系', remark:'由线索池转入' })
    } else {
      add('partners', { name: lead.name, contact:'', region: lead.region, exclusiveLink:'', status:'洽谈中', createdAt: todayStr() })
    }
    toast('已转入正式跟进'); render()
  })
}

function openLeadForm(existing = null) {
  const l = existing || { type:'商家', name:'', categoryOrService:'', region:'美东', source:'展会名片', status:'待筛选' }
  openModal(`
    <h3>${existing?'编辑线索':'新增线索'}</h3>
    <div class="form-grid">
      <div><label class="label">类型</label><select class="select" id="l_type"><option ${l.type==='商家'?'selected':''}>商家</option><option ${l.type==='服务商'?'selected':''}>服务商</option></select></div>
      <div><label class="label">名称 *</label><input class="input" id="l_name" value="${esc(l.name)}" /></div>
      <div><label class="label">品类/服务类型</label><input class="input" id="l_cat" value="${esc(l.categoryOrService)}" /></div>
      <div><label class="label">地区</label><select class="select" id="l_region">${REGIONS.map(r=>`<option ${l.region===r?'selected':''}>${r}</option>`).join('')}</select></div>
      <div><label class="label">来源</label><select class="select" id="l_source">${LEAD_SOURCES.map(r=>`<option ${l.source===r?'selected':''}>${r}</option>`).join('')}</select></div>
      <div><label class="label">状态</label><select class="select" id="l_status">${LEAD_STATUSES.map(r=>`<option ${l.status===r?'selected':''}>${r}</option>`).join('')}</select></div>
    </div>
    <div class="modal-actions"><button class="btn ghost" id="mCancel">取消</button><button class="btn primary" id="mSave">保存</button></div>`)
  $('#mCancel').onclick = closeModal
  $('#mSave').onclick = () => {
    const name = $('#l_name').value.trim()
    if (!name) { toast('请填名称'); return }
    const doc = { type: $('#l_type').value, name, categoryOrService: $('#l_cat').value.trim(), region: $('#l_region').value, source: $('#l_source').value, status: $('#l_status').value }
    if (existing) update('leads', existing._id, doc)
    else add('leads', { ...doc, createdAt: todayStr() })
    closeModal(); toast('已保存'); render()
  }
}

function renderOutreach() {
  const templates = list('templates')
  $('#content').innerHTML = `
    <section class="card">
      <div class="row" style="margin-bottom:12px"><h2 style="margin:0">邮件模板库</h2><button class="btn primary small" id="btnAddT">新增模板</button></div>
      <div class="list">
        ${templates.map((t) => `
          <div class="list-item" style="cursor:default">
            <div class="row"><div><strong>${esc(t.name)}</strong><div class="muted">${esc(t.lang)} · ${esc(t.purpose)}</div></div></div>
            <pre class="report-box" style="min-height:auto;margin:10px 0;font-family:inherit">${esc(t.content)}</pre>
            <button class="btn primary small" data-copy="${esc(t._id)}">复制全文</button>
          </div>`).join('') || '<div class="empty">暂无模板</div>'}
      </div>
    </section>
    <section class="card">
      <h2>说明</h2>
      <div class="muted">点复制后粘贴到邮箱即可发送。线索池是「待开发名单」——先收集筛选，再转正式跟进。</div>
      <button class="btn ghost" style="margin-top:12px" id="goLeads">去线索池</button>
    </section>`
  $('#btnAddT').onclick = () => openTemplateForm()
  $('#goLeads').onclick = () => go('leads')
  $('#content').querySelectorAll('[data-copy]').forEach((b) => {
    b.onclick = () => {
      const t = getById('templates', b.dataset.copy)
      if (t) copyText(t.content)
    }
  })
}

function openTemplateForm() {
  openModal(`
    <h3>新增模板</h3>
    <div class="form-grid">
      <div class="full"><label class="label">名称</label><input class="input" id="t_name" /></div>
      <div><label class="label">语言</label><select class="select" id="t_lang"><option>中文</option><option>英文</option></select></div>
      <div><label class="label">用途</label><input class="input" id="t_purpose" value="首次触达" /></div>
      <div class="full"><label class="label">正文</label><textarea class="textarea" id="t_content" style="min-height:200px"></textarea></div>
    </div>
    <div class="modal-actions"><button class="btn ghost" id="mCancel">取消</button><button class="btn primary" id="mSave">保存</button></div>`)
  $('#mCancel').onclick = closeModal
  $('#mSave').onclick = () => {
    const name = $('#t_name').value.trim()
    const content = $('#t_content').value.trim()
    if (!name || !content) { toast('请填完整'); return }
    add('templates', { name, lang: $('#t_lang').value, purpose: $('#t_purpose').value.trim(), content, createdAt: todayStr() })
    closeModal(); toast('已保存'); render()
  }
}

function renderReport() {
  if (!state.reportText) state.reportText = generateDailyReport()
  $('#topActions').innerHTML = `
    <button class="btn ghost" id="btnGen">重新生成</button>
    <button class="btn primary" id="btnCopy">复制</button>`
  $('#btnGen').onclick = () => { state.reportText = generateDailyReport(); renderReport(); toast('已生成') }
  $('#btnCopy').onclick = () => copyText(state.reportText)
  $('#content').innerHTML = `
    <section class="card">
      <div class="muted" style="margin-bottom:12px">点「重新生成」自动拼出文本，可手动改字，再复制到群里。</div>
      <textarea class="textarea report-box" id="reportArea" style="width:100%">${esc(state.reportText)}</textarea>
    </section>`
  $('#reportArea').oninput = (e) => { state.reportText = e.target.value }
}

function renderSettings() {
  const s = getSettings()
  $('#content').innerHTML = `
    <section class="card">
      <h2>本月招商目标</h2>
      <div class="toolbar">
        <input class="input" style="max-width:120px" type="number" id="s_target" value="${s.monthlyTarget}" />
        <span class="muted">家</span>
        <button class="btn primary" id="saveTarget">保存</button>
      </div>
      <div class="muted" style="margin-top:10px">改完后首页和日报第一段会同步</div>
    </section>
    <section class="card">
      <h2>Eason 个人招商链接</h2>
      <input class="input" id="s_link" value="${esc(s.easonPersonalLink||'')}" />
      <button class="btn ghost" style="margin-top:10px" id="saveLink">保存个人链接</button>
      <div class="muted" style="margin-top:8px">与服务商专属链接分开存储</div>
    </section>
    <section class="card">
      <h2>问题标签</h2>
      <div class="list" id="tagList">
        ${(s.issueTags||[]).map((t,i)=>`<div class="row list-item" style="cursor:default"><span>${esc(t)}</span><button class="btn danger small" data-del="${i}">删除</button></div>`).join('')}
      </div>
      <div class="toolbar" style="margin-top:12px">
        <input class="input" id="newTag" placeholder="新标签" style="max-width:240px" />
        <button class="btn primary" id="addTag">添加</button>
      </div>
    </section>
    <section class="card">
      <h2>数据</h2>
      <button class="btn ghost" id="resetSeed">恢复种子数据（清空本机改动）</button>
      <div class="muted" style="margin-top:10px">这是网页版，数据存在你浏览器的 localStorage，不必安装微信开发者工具。</div>
    </section>`
  $('#saveTarget').onclick = () => {
    const n = Number($('#s_target').value)
    if (!n || n < 1) { toast('目标至少为 1'); return }
    saveSettings({ monthlyTarget: n }); toast('目标已更新')
  }
  $('#saveLink').onclick = () => { saveSettings({ easonPersonalLink: $('#s_link').value.trim() }); toast('已保存') }
  $('#addTag').onclick = () => {
    const name = $('#newTag').value.trim()
    if (!name) return
    const issueTags = [...(getSettings().issueTags || [])]
    if (issueTags.includes(name)) { toast('已存在'); return }
    issueTags.push(name); saveSettings({ issueTags }); render()
  }
  $('#tagList').onclick = (e) => {
    const b = e.target.closest('[data-del]')
    if (!b) return
    const issueTags = [...(getSettings().issueTags || [])]
    issueTags.splice(Number(b.dataset.del), 1)
    saveSettings({ issueTags }); render()
  }
  $('#resetSeed').onclick = () => {
    if (confirm('恢复种子数据？本机改动会被清空。')) { resetSeed(); state.reportText = ''; toast('已恢复'); render() }
  }
}

$('#modalMask').addEventListener('click', (e) => { if (e.target === $('#modalMask')) closeModal() })
ensureDb()
render()
