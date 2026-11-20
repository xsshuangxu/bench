const api = require('../../utils/api')
const { MERCHANT_STATUSES } = require('../../utils/constants')

Page({
  data: {
    list: [],
    keyword: '',
    channel: '',
    status: '',
    statuses: MERCHANT_STATUSES
  },

  onShow() {
    this.refresh()
  },

  refresh() {
    const list = api.getMerchants({
      keyword: this.data.keyword,
      channel: this.data.channel || undefined,
      status: this.data.status || undefined
    })
    this.setData({ list })
  },

  onSearch(e) {
    this.setData({ keyword: e.detail.value }, () => this.refresh())
  },

  onChannel(e) {
    this.setData({ channel: e.currentTarget.dataset.channel }, () => this.refresh())
  },

  onStatus(e) {
    this.setData({ status: e.currentTarget.dataset.status }, () => this.refresh())
  },

  goDetail(e) {
    wx.navigateTo({
      url: `/pages/merchant-detail/merchant-detail?id=${e.currentTarget.dataset.id}`
    })
  },

  goAdd() {
    wx.navigateTo({ url: '/pages/merchant-edit/merchant-edit' })
  }
})
