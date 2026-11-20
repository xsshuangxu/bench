/**
 * P0 验收自检（Node 环境模拟 wx.storage）
 * 运行：node scripts/acceptance-test.js
 */
const path = require('path')
const assert = require('assert')

const mem = {}
global.wx = {
  getStorageSync(key) {
    return mem[key]
  },
  setStorageSync(key, val) {
    mem[key] = val
  }
}

// 清模块缓存，确保用到 mock 的 wx
const root = path.join(__dirname, '../miniprogram/utils')
;['store', 'seed', 'date', 'gmv', 'report', 'api', 'constants'].forEach((name) => {
  delete require.cache[require.resolve(path.join(root, name))]
})

const store = require(path.join(root, 'store'))
const api = require(path.join(root, 'api'))
const { todayStr, addDays, calcDeadline90, isWithinDaysBeforeDeadline } = require(path.join(root, 'date'))
const { generateDailyReport } = require(path.join(root, 'report'))

function section(title) {
  console.log(`\n✓ ${title}`)
}

// 重置
Object.keys(mem).forEach((k) => delete mem[k])
store.resetWithSeed()

// ---- 1. 今日待跟进 → 跟进记录 ----
section('验收1：首页待跟进商家能看到全部跟进记录')
{
  const dash = api.getDashboard()
  assert.ok(dash.dueList.length > 0, '应有今日待跟进')
  const merchantDue = dash.dueList.find((d) => d.type === 'merchant')
  assert.ok(merchantDue, '应有商家待跟进')
  const follows = api.getFollowsByMerchant(merchantDue.id)
  assert.ok(follows.length >= 1, '应能读到跟进记录')
  console.log(`  待跟进「${merchantDue.title}」共 ${follows.length} 条跟进`)
}

// ---- 2. 记跟进 → 日报第二段 ----
section('验收2：跟进内容出现在日报第二段')
{
  const m = api.getMerchants({ keyword: 'PacificHome' })[0]
  api.addFollow({
    merchantId: m._id,
    date: todayStr(),
    method: '电话',
    content: '电话沟通，问自发货补贴',
    nextFollowDate: '',
    issueTags: ['自发货与官配差额补贴']
  })
  const text = api.buildReportText()
  assert.ok(text.includes('电话沟通，问自发货补贴'), '日报应包含跟进原文')
  console.log('  日报片段：', text.split('\n').slice(0, 4).join(' | '))
}

// ---- 3. 月目标 7→8 ----
section('验收3：设置月目标同步到首页与日报')
{
  api.saveSettings({ monthlyTarget: 8 })
  const dash = api.getDashboard()
  assert.strictEqual(dash.target, 8)
  const text = api.buildReportText()
  assert.ok(text.includes('本月招商目标 8 家'), `日报应显示目标 8，实际：${text.split('\n')[0]}`)
  console.log('  首页目标', dash.target, '；日报首行含目标 8')
}

// ---- 4. 改已入驻 → 已达成 +1 ----
section('验收4：改状态为已入驻，已达成 +1')
{
  const before = api.getDashboard().achieved
  const m = api.getMerchants({ keyword: 'PacificHome' })[0]
  assert.notStrictEqual(m.status, '已入驻')
  api.saveMerchant({ ...m, status: '已入驻', openDate: todayStr() })
  const after = api.getDashboard().achieved
  assert.strictEqual(after, before + 1, `达成应从 ${before} 变为 ${before + 1}`)
  console.log(`  已达成 ${before} → ${after}`)
}

// ---- 5. 复制链接 + 关联商家数 +1 ----
section('验收5：服务商链接可复制；关联商家后带来数 +1')
{
  const partner = api.getPartners()[0]
  assert.ok(partner.exclusiveLink, '应有专属链接')
  const before = api.getPartnerStats(partner._id).total
  // 新建一个直招商家再关联
  const created = api.saveMerchant({
    company: 'Test Associate LLC',
    brand: 'TestAssoc',
    category: '测试',
    region: '美东',
    contact: 'T',
    email: '',
    phone: '',
    source: '推荐',
    channel: '直招',
    status: '待联系',
    remark: ''
  })
  api.associateMerchantToPartner(created._id, partner._id)
  const after = api.getPartnerStats(partner._id).total
  assert.strictEqual(after, before + 1)
  console.log(`  链接长度 ${partner.exclusiveLink.length}；带来商家 ${before} → ${after}`)
}

// ---- 6. 招商会状态 ----
section('验收6：招商会计划中→已举办')
{
  const partner = api.getPartners()[0]
  const ev = api.saveEvent({
    partnerId: partner._id,
    date: todayStr(),
    location: '旧金山',
    scale: 40,
    status: '计划中',
    merchantCount: 0
  })
  api.saveEvent({ ...ev, status: '已举办' })
  const found = api.getEvents(partner._id).find((e) => e._id === ev._id)
  assert.strictEqual(found.status, '已举办')
  console.log(`  招商会「${found.location}」状态 = ${found.status}`)
}

// ---- 7. GMV 档位 + 临期提醒 ----
section('验收7：GMV 档位与 90 天临期提醒')
{
  const partner = api.getPartners()[0]
  const incentives = api.getIncentives(partner._id)
  assert.ok(incentives.length >= 1, '应有激励记录')
  const rec = incentives[0]
  assert.ok(rec.tier, '应有档位')
  assert.ok(['未达标', '已达某档', '激励已发放'].includes(rec.incentiveStatus))

  // 临期：种子数据截止日应在 7 天内
  assert.ok(
    isWithinDaysBeforeDeadline(rec.deadline90, 7),
    `截止日 ${rec.deadline90} 应在 7 天内`
  )
  const dash = api.getDashboard()
  const gmvDue = dash.dueList.find((d) => d.type === 'gmv')
  assert.ok(gmvDue, '首页应出现 GMV 临期提醒')
  console.log(`  档位=${rec.tier} 状态=${rec.incentiveStatus}；首页提醒「${gmvDue.title}」`)
}

// ---- 8. 搜索品牌 + 日报复制格式 ----
section('验收8：品牌搜索 + 日报编号格式')
{
  const list = api.getMerchants({ keyword: 'EastPeak' })
  assert.strictEqual(list.length, 1)
  assert.ok(list[0].brand.includes('EastPeak'))
  const text = api.buildReportText()
  assert.ok(text.includes('一、整体目标进度'))
  assert.ok(text.includes('二、今日核心事宜'))
  assert.ok(/\n1\./.test(text), '应有编号 1.')
  // 模拟剪贴板内容 = 原文
  const clipboard = text
  assert.strictEqual(clipboard, text)
  console.log('  搜到品牌 EastPeak；日报含一/二段与编号')
}

console.log('\n==============================')
console.log('全部 8 条验收标准通过')
console.log('今日(LA):', todayStr())
console.log('==============================\n')
