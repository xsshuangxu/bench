const api = require('../../utils/api')

Page({
  data: {
    today: '',
    target: 7,
    achieved: 0,
    remain: 0,
    directAchieved: 0,
    partnerAchieved: 0,
    dueList: [],
    recent: []
  },

  onShow() {
    this.refresh()
  },

  refresh() {
    const dash = api.getDashboard()
    this.setData(dash)
  },

  onDueTap(e) {
    const item = e.currentTarget.dataset.item
    if (!item) return
    if (item.type === 'gmv' && item.partnerId) {
      wx.navigateTo({
        url: `/pages/partner-detail/partner-detail?id=${item.partnerId}`
      })
      return
    }
    wx.navigateTo({
      url: `/pages/merchant-detail/merchant-detail?id=${item.id}`
    })
  },

  goLeads() {
    wx.navigateTo({ url: '/pages/leads/leads' })
  },

  goOutreach() {
    wx.navigateTo({ url: '/pages/outreach/outreach' })
  },

  goReport() {
    wx.switchTab({ url: '/pages/report/report' })
  }
})
