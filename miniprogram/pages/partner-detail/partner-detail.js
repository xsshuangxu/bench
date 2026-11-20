const api = require('../../utils/api')

Page({
  data: {
    id: '',
    partner: null,
    stats: { total: 0, opened: 0, rate: 0 },
    merchants: [],
    collabs: [],
    events: [],
    incentives: [],
    showQr: false,
    qrUrl: ''
  },

  onLoad(query) {
    this.setData({ id: query.id || '' })
  },

  onShow() {
    this.refresh()
  },

  refresh() {
    const partner = api.getPartner(this.data.id)
    if (!partner) {
      wx.showToast({ title: '服务商不存在', icon: 'none' })
      return
    }
    this.setData({
      partner,
      stats: api.getPartnerStats(partner._id),
      merchants: api.getMerchants({ partnerId: partner._id }),
      collabs: api.getCollabs(partner._id),
      events: api.getEvents(partner._id),
      incentives: api.getIncentives(partner._id),
      qrUrl: partner.exclusiveLink
        ? `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(partner.exclusiveLink)}`
        : ''
    })
  },

  copyLink() {
    const link = this.data.partner.exclusiveLink
    if (!link) {
      wx.showToast({ title: '暂无链接', icon: 'none' })
      return
    }
    wx.setClipboardData({
      data: link,
      success: () => wx.showToast({ title: '已复制链接', icon: 'success' })
    })
  },

  showQr() {
    if (!this.data.partner.exclusiveLink) {
      wx.showToast({ title: '暂无链接', icon: 'none' })
      return
    }
    this.setData({ showQr: true })
  },

  hideQr() {
    this.setData({ showQr: false })
  },

  noop() {},

  goEdit() {
    wx.navigateTo({
      url: `/pages/partner-edit/partner-edit?id=${this.data.id}`
    })
  },

  goMerchant(e) {
    wx.navigateTo({
      url: `/pages/merchant-detail/merchant-detail?id=${e.currentTarget.dataset.id}`
    })
  },

  goCollab() {
    wx.navigateTo({
      url: `/pages/collab-form/collab-form?partnerId=${this.data.id}`
    })
  },

  goEvent() {
    wx.navigateTo({
      url: `/pages/event-form/event-form?partnerId=${this.data.id}`
    })
  },

  editEvent(e) {
    wx.navigateTo({
      url: `/pages/event-form/event-form?partnerId=${this.data.id}&id=${e.currentTarget.dataset.id}`
    })
  },

  goIncentive() {
    wx.navigateTo({
      url: `/pages/incentive-form/incentive-form?partnerId=${this.data.id}`
    })
  },

  editIncentive(e) {
    wx.navigateTo({
      url: `/pages/incentive-form/incentive-form?partnerId=${this.data.id}&id=${e.currentTarget.dataset.id}`
    })
  },

  onAssociate() {
    // 可选：未归属服务商的商家
    const candidates = api
      .getMerchants()
      .filter((m) => m.partnerId !== this.data.id)
    if (!candidates.length) {
      wx.showToast({ title: '没有可关联商家', icon: 'none' })
      return
    }
    const names = candidates.map((m) => m.brand || m.company)
    wx.showActionSheet({
      itemList: names.slice(0, 6),
      success: (res) => {
        const m = candidates[res.tapIndex]
        api.associateMerchantToPartner(m._id, this.data.id)
        wx.showToast({ title: '已关联', icon: 'success' })
        this.refresh()
      }
    })
  }
})
