/**
 * 云函数：向云数据库写入种子数据（开通云开发后上传部署）
 * 调用方式：小程序端 wx.cloud.callFunction({ name: 'seedData' })
 *
 * 注意：P0 默认使用小程序本地存储即可完整体验；
 * 迁云时把 miniprogram/utils/store.js 换成云数据库读写即可，集合名不变。
 */
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

// 与 miniprogram/utils/seed.js 保持字段一致；云函数内再算一次相对日期
function pad(n) {
  return n < 10 ? `0${n}` : `${n}`
}

function todayLA() {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
  // en-CA → YYYY-MM-DD
  return fmt.format(new Date())
}

function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const utc = Date.UTC(y, m - 1, d, 12, 0, 0)
  const next = new Date(utc + days * 86400000)
  return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`
}

exports.main = async () => {
  const today = todayLA()
  const openDate = addDays(today, -30)
  const deadline = addDays(openDate, 90)

  const collections = [
    'merchants',
    'follows',
    'partners',
    'collabs',
    'events',
    'incentives',
    'leads',
    'templates',
    'settings',
    'outreaches'
  ]

  // 简单清空后写入（仅用于初始化）
  for (const name of collections) {
    try {
      const { data } = await db.collection(name).limit(100).get()
      for (const doc of data) {
        await db.collection(name).doc(doc._id).remove()
      }
    } catch (e) {
      // 集合不存在时需在控制台手动创建
      console.warn('collection prepare', name, e.message)
    }
  }

  const partnerId = 'partner_seed_1'

  await db.collection('partners').add({
    data: {
      _id: partnerId,
      name: '西海岸跨境服务商 A',
      contact: 'Mike Chen',
      region: '美西',
      exclusiveLink: 'https://sell.aliexpress.com/us/?partner=eason-partner-A',
      status: '合作中',
      createdAt: addDays(today, -60)
    }
  })

  await db.collection('settings').add({
    data: {
      _id: 'settings_1',
      monthlyTarget: 7,
      issueTags: [
        '自发货需求',
        '自发货与官配差额补贴',
        '上品后如何推流',
        'MCF订单无法履约',
        '批量改库存',
        'API对接问题',
        'EDD审核问题'
      ],
      gmvTiers: [
        { name: '一档', min: 10000 },
        { name: '二档', min: 50000 },
        { name: '三档', min: 100000 }
      ],
      easonPersonalLink: 'https://sell.aliexpress.com/us/?ref=eason-personal',
      seeded: true,
      updatedAt: today
    }
  })

  return { ok: true, today, openDate, deadline, tip: '完整种子请优先用小程序本地 store.resetWithSeed；本云函数为迁云骨架' }
}
