/** 业务常量与枚举 */

const MERCHANT_STATUSES = [
  '待联系',
  '已发邮件',
  '已回复',
  '资料审核',
  'API对接中',
  '已入驻',
  '拒绝',
  '搁置'
]

const TERMINAL_STATUSES = ['拒绝', '搁置']

const REGIONS = ['美东', '美西', '其他']

const MERCHANT_SOURCES = ['展会', '邮件触达', '推荐', '转介绍']

const CHANNELS = {
  DIRECT: '直招',
  PARTNER: '服务商'
}

const FOLLOW_METHODS = ['电话', '邮件', '钉钉']

const DEFAULT_ISSUE_TAGS = [
  '自发货需求',
  '自发货与官配差额补贴',
  '上品后如何推流',
  'MCF订单无法履约',
  '批量改库存',
  'API对接问题',
  'EDD审核问题'
]

const PARTNER_STATUSES = ['洽谈中', '合作中', '暂停']

const COLLAB_TYPES = ['推荐商家', '招商会计划', '会后跟进', '日常协同']

const EVENT_STATUSES = ['计划中', '已举办', '会后跟进中']

const LEAD_TYPES = ['商家', '服务商']

const LEAD_SOURCES = ['展会名片', '转介绍', '网上收集']

const LEAD_STATUSES = ['待筛选', '已联系', '不合适', '已转正式跟进']

const TEMPLATE_LANGS = ['中文', '英文']

const TEMPLATE_PURPOSES = ['首次触达', '跟进催促', '招商会邀请', '服务商合作邀请']

const INCENTIVE_STATUSES = ['未达标', '已达某档', '激励已发放']

/** 默认 GMV 激励档位（美元） */
const DEFAULT_GMV_TIERS = [
  { name: '一档', min: 10000 },
  { name: '二档', min: 50000 },
  { name: '三档', min: 100000 }
]

const COLLECTIONS = {
  merchants: 'merchants',
  follows: 'follows',
  partners: 'partners',
  collabs: 'collabs',
  events: 'events',
  incentives: 'incentives',
  leads: 'leads',
  templates: 'templates',
  settings: 'settings',
  outreaches: 'outreaches'
}

module.exports = {
  MERCHANT_STATUSES,
  TERMINAL_STATUSES,
  REGIONS,
  MERCHANT_SOURCES,
  CHANNELS,
  FOLLOW_METHODS,
  DEFAULT_ISSUE_TAGS,
  PARTNER_STATUSES,
  COLLAB_TYPES,
  EVENT_STATUSES,
  LEAD_TYPES,
  LEAD_SOURCES,
  LEAD_STATUSES,
  TEMPLATE_LANGS,
  TEMPLATE_PURPOSES,
  INCENTIVE_STATUSES,
  DEFAULT_GMV_TIERS,
  COLLECTIONS
}
