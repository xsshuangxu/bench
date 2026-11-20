const api = require('../../utils/api')
const {
  MERCHANT_STATUSES,
  REGIONS,
  MERCHANT_SOURCES,
  CHANNELS
} = require('../../utils/constants')

Page({
  data: {
    id: '',
    form: {
      company: '',
      brand: '',
      category: '',
      region: '美东',
      contact: '',
      email: '',
      phone: '',
      source: '邮件触达',
      channel: CHANNELS.DIRECT,
      partnerId: '',
      status: '待联系',
      remark: ''
    },
    regions: REGIONS,
    sources: MERCHANT_SOURCES,
    statuses: MERCHANT_STATUSES,
    regionIndex: 0,
    sourceIndex: 1,
    statusIndex: 0,
    partners: [],
    partnerNames: [],
    partnerIndex: 0
  },

  onLoad(query) {
    const partners = api.getPartners()
    const partnerNames = partners.map((p) => p.name)
    this.setData({ partners, partnerNames })
    if (query.id) {
      const m = api.getMerchant(query.id)
      if (m) {
        this.setData({
          id: query.id,
          form: { ...m },
          regionIndex: Math.max(0, REGIONS.indexOf(m.region)),
          sourceIndex: Math.max(0, MERCHANT_SOURCES.indexOf(m.source)),
          statusIndex: Math.max(0, MERCHANT_STATUSES.indexOf(m.status)),
          partnerIndex: Math.max(
            0,
            partners.findIndex((p) => p._id === m.partnerId)
          )
        })
      }
    }
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ [`form.${field}`]: e.detail.value })
  },

  onRegion(e) {
    const i = Number(e.detail.value)
    this.setData({ regionIndex: i, 'form.region': REGIONS[i] })
  },

  onSource(e) {
    const i = Number(e.detail.value)
    this.setData({ sourceIndex: i, 'form.source': MERCHANT_SOURCES[i] })
  },

  onStatus(e) {
    const i = Number(e.detail.value)
    this.setData({ statusIndex: i, 'form.status': MERCHANT_STATUSES[i] })
  },

  onChannel(e) {
    this.setData({ 'form.channel': e.currentTarget.dataset.channel })
  },

  onPartner(e) {
    const i = Number(e.detail.value)
    const p = this.data.partners[i]
    this.setData({
      partnerIndex: i,
      'form.partnerId': p ? p._id : ''
    })
  },

  onSave() {
    const form = this.data.form
    if (!form.company || !form.brand) {
      wx.showToast({ title: '请填写公司名和品牌', icon: 'none' })
      return
    }
    const saved = api.saveMerchant({
      ...form,
      _id: this.data.id || undefined
    })
    wx.showToast({ title: '已保存', icon: 'success' })
    setTimeout(() => {
      wx.redirectTo({
        url: `/pages/merchant-detail/merchant-detail?id=${saved._id}`
      })
    }, 400)
  }
})
