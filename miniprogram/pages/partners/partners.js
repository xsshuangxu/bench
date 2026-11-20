const api = require('../../utils/api')

Page({
  data: { list: [] },

  onShow() {
    const partners = api.getPartners()
    const list = partners.map((p) => ({
      ...p,
      stats: api.getPartnerStats(p._id)
    }))
    this.setData({ list })
  },

  goDetail(e) {
    wx.navigateTo({
      url: `/pages/partner-detail/partner-detail?id=${e.currentTarget.dataset.id}`
    })
  },

  goAdd() {
    wx.navigateTo({ url: '/pages/partner-edit/partner-edit' })
  }
})
