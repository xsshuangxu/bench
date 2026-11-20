const api = require('../../utils/api')
const { LEAD_STATUSES } = require('../../utils/constants')

Page({
  data: {
    list: [],
    status: '',
    statuses: LEAD_STATUSES
  },

  onShow() {
    this.refresh()
  },

  refresh() {
    this.setData({
      list: api.getLeads({
        status: this.data.status || undefined
      })
    })
  },

  onStatus(e) {
    this.setData({ status: e.currentTarget.dataset.status }, () => this.refresh())
  },

  goAdd() {
    wx.navigateTo({ url: '/pages/lead-edit/lead-edit' })
  },

  goEdit(e) {
    wx.navigateTo({
      url: `/pages/lead-edit/lead-edit?id=${e.currentTarget.dataset.id}`
    })
  },

  onPromote(e) {
    const created = api.promoteLead(e.currentTarget.dataset.id)
    wx.showToast({ title: '已转入正式跟进', icon: 'success' })
    this.refresh()
    if (created && created.brand) {
      // 商家
    }
  },

  markBad(e) {
    const lead = api.getLeads().find((l) => l._id === e.currentTarget.dataset.id)
    if (!lead) return
    api.saveLead({ ...lead, status: '不合适' })
    this.refresh()
  }
})
