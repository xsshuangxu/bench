/** GMV 档位与激励状态计算 */
const { DEFAULT_GMV_TIERS } = require('./constants')

/**
 * 根据累计 GMV 计算所处档位
 * @returns {{ tierName: string, tierIndex: number, statusLabel: string }}
 */
function calcTier(gmv, tiers = DEFAULT_GMV_TIERS) {
  const amount = Number(gmv) || 0
  const sorted = [...tiers].sort((a, b) => a.min - b.min)
  let tierIndex = -1
  let tierName = '未达标'
  sorted.forEach((t, i) => {
    if (amount >= t.min) {
      tierIndex = i
      tierName = t.name
    }
  })
  return {
    tierName,
    tierIndex,
    statusLabel: tierIndex < 0 ? '未达标' : `已达${tierName}`
  }
}

/**
 * 综合激励状态（若已发放则保留）
 */
function resolveIncentiveStatus(record, tiers = DEFAULT_GMV_TIERS) {
  if (record && record.incentiveStatus === '激励已发放') {
    return {
      tier: record.tier || calcTier(record.gmv, tiers).tierName,
      incentiveStatus: '激励已发放',
      ...calcTier(record.gmv, tiers)
    }
  }
  const info = calcTier(record ? record.gmv : 0, tiers)
  return {
    tier: info.tierName,
    incentiveStatus: info.tierIndex < 0 ? '未达标' : '已达某档',
    ...info
  }
}

module.exports = {
  calcTier,
  resolveIncentiveStatus
}
