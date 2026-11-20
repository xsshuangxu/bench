/**
 * 种子数据 — 上线预置，Eason 不用从头录
 * 日期按 America/Los_Angeles 相对「今天」计算
 */
const { todayStr, addDays, calcDeadline90 } = require('./date')
const { DEFAULT_ISSUE_TAGS, DEFAULT_GMV_TIERS, CHANNELS } = require('./constants')

function buildSeed() {
  const today = todayStr()
  // 开店 84 天前 → 90 天截止日还剩 6 天，方便首页直接看到临期提醒（验收 #7）
  const openDate = addDays(today, -84)
  const deadline = calcDeadline90(openDate)
  const eventDate = addDays(today, 3) // 本周六附近

  const partnerId = 'partner_seed_1'
  const merchantDirect1 = 'merchant_direct_1'
  const merchantDirect2 = 'merchant_direct_2'
  const merchantPartner1 = 'merchant_partner_1'
  const merchantPartner2 = 'merchant_partner_2'

  const partners = [
    {
      _id: partnerId,
      name: '西海岸跨境服务商 A',
      contact: 'Mike Chen',
      region: '美西',
      exclusiveLink: 'https://sell.aliexpress.com/us/?partner=eason-partner-A',
      status: '合作中',
      createdAt: addDays(today, -60)
    }
  ]

  const merchants = [
    {
      _id: merchantDirect1,
      company: 'Pacific Home Goods LLC',
      brand: 'PacificHome',
      category: '家居',
      region: '美西',
      contact: 'Sarah Lee',
      email: 'sarah@pacifichome.example',
      phone: '+1-415-555-0101',
      source: '展会',
      channel: CHANNELS.DIRECT,
      partnerId: '',
      status: '已回复',
      openDate: '',
      remark: '展会认识，待电话答疑自发货补贴',
      createdAt: addDays(today, -10)
    },
    {
      _id: merchantDirect2,
      company: 'EastPeak Outdoor Inc',
      brand: 'EastPeak',
      category: '户外',
      region: '美东',
      contact: 'James Wong',
      email: 'james@eastpeak.example',
      phone: '+1-212-555-0188',
      source: '邮件触达',
      channel: CHANNELS.DIRECT,
      partnerId: '',
      status: '资料审核',
      openDate: '',
      remark: '协助完成金融侧 EDD 审核',
      createdAt: addDays(today, -20)
    },
    {
      _id: merchantPartner1,
      company: 'LA Beauty Collective',
      brand: 'LuminaBeauty',
      category: '美妆',
      region: '美西',
      contact: 'Amy Park',
      email: 'amy@luminabeauty.example',
      phone: '+1-310-555-0144',
      source: '推荐',
      channel: CHANNELS.PARTNER,
      partnerId,
      status: '已入驻',
      openDate,
      remark: '服务商 A 带来，GMV 跟踪中',
      createdAt: addDays(today, -35)
    },
    {
      _id: merchantPartner2,
      company: 'Summit Gadgets Co',
      brand: 'SummitG',
      category: '消费电子',
      region: '美西',
      contact: 'David Kim',
      email: 'david@summitg.example',
      phone: '+1-408-555-0199',
      source: '推荐',
      channel: CHANNELS.PARTNER,
      partnerId,
      status: '已回复',
      openDate: '',
      remark: '服务商推荐，资料已发',
      createdAt: addDays(today, -5)
    }
  ]

  const follows = [
    {
      _id: 'follow_1',
      merchantId: merchantDirect1,
      date: addDays(today, -2),
      method: '邮件',
      content: '展会后首次跟进，发送开店资料包',
      nextFollowDate: today,
      issueTags: ['自发货需求'],
      createdAt: addDays(today, -2)
    },
    {
      _id: 'follow_2',
      merchantId: merchantDirect2,
      date: today,
      method: '钉钉',
      content: '协助触发 EDD 的商家完成金融侧审核',
      nextFollowDate: addDays(today, 2),
      issueTags: ['EDD审核问题'],
      createdAt: today
    },
    {
      _id: 'follow_3',
      merchantId: merchantPartner2,
      date: addDays(today, -1),
      method: '邮件',
      content: '服务商推荐后已发资料，等待回复',
      nextFollowDate: addDays(today, 1),
      issueTags: [],
      createdAt: addDays(today, -1)
    }
  ]

  const collabs = [
    {
      _id: 'collab_1',
      partnerId,
      date: today,
      type: '推荐商家',
      content: '服务商 A 推荐 5 家新商家，已发资料',
      createdAt: today
    }
  ]

  const events = [
    {
      _id: 'event_1',
      partnerId,
      date: eventDate,
      location: '洛杉矶',
      scale: 80,
      status: '计划中',
      merchantCount: 0,
      merchantIds: [],
      createdAt: addDays(today, -7)
    }
  ]

  const incentives = [
    {
      _id: 'incentive_1',
      merchantId: merchantPartner1,
      partnerId,
      openDate,
      deadline90: deadline,
      gmv: 12500,
      gmvStages: [{ date: addDays(today, -5), amount: 12500, note: '首月录入' }],
      tier: '一档',
      incentiveStatus: '已达某档',
      createdAt: openDate
    }
  ]

  const leads = [
    {
      _id: 'lead_1',
      type: '商家',
      name: 'Nova Kitchenware',
      categoryOrService: '厨具',
      region: '美东',
      source: '展会名片',
      status: '待筛选',
      createdAt: addDays(today, -1)
    },
    {
      _id: 'lead_2',
      type: '服务商',
      name: '东岸跨境孵化中心',
      categoryOrService: '入驻代运营',
      region: '美东',
      source: '转介绍',
      status: '待筛选',
      createdAt: addDays(today, -3)
    }
  ]

  const templates = [
    {
      _id: 'tpl_1',
      name: '首次触达（英文）',
      lang: '英文',
      purpose: '首次触达',
      content:
        'Hi {{contact}},\n\nI\'m Eason from the AliExpress US Marketplace Business Development team. I came across {{brand}} and believe there\'s a strong fit for our US marketplace.\n\nWe help brands open a store quickly and scale with local fulfillment options. Would you be open to a 20-minute intro call this week?\n\nBest regards,\nEason',
      createdAt: today
    },
    {
      _id: 'tpl_2',
      name: '跟进催促（中文）',
      lang: '中文',
      purpose: '跟进催促',
      content:
        '{{contact}} 您好，\n\n我是 AliExpress 美国 marketplace 招商的 Eason。上次沟通后想再跟进一下 {{brand}} 的开店进展——资料是否齐全？是否还有自发货 / EDD 等卡点需要我协助？\n\n方便的话本周约个短会，我帮您把下一步路径理清。\n\n谢谢！\nEason',
      createdAt: today
    }
  ]

  const settings = {
    _id: 'settings_1',
    monthlyTarget: 7,
    issueTags: [...DEFAULT_ISSUE_TAGS],
    gmvTiers: DEFAULT_GMV_TIERS.map((t) => ({ ...t })),
    easonPersonalLink: 'https://sell.aliexpress.com/us/?ref=eason-personal',
    seeded: true,
    updatedAt: today
  }

  const outreaches = []

  return {
    merchants,
    follows,
    partners,
    collabs,
    events,
    incentives,
    leads,
    templates,
    settings,
    outreaches
  }
}

module.exports = { buildSeed }
