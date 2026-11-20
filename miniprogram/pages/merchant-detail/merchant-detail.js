const api = require('../../utils/api')
const { MERCHANT_STATUSES } = require('../../utils/constants')

Page({
  data: {
    id: '',
    merchant: null,
    follows: [],
    partnerName: ''
  },

  onLoad(query) {
    this.setData({ id: query.id || '' })
  },

  onShow() {
    this.refresh()
  },

  refresh() {
    const merchant = api.getMerchant(this.data.id)
    if (!merchant) {
      wx.showToast({ title: '商家不存在', icon: 'none' })
      return
    }
    const follows = api.getFollowsByMerchant(merchant._id)
    let partnerName = ''
    if (merchant.partnerId) {
      const p = api.getPartner(merchant.partnerId)
      partnerName = p ? p.name : ''
    }
    this.setData({ merchant, follows, partnerName })
  },

  goEdit() {
    wx.navigateTo({
      url: `/pages/merchant-edit/merchant-edit?id=${this.data.id}`
    })
  },

  goFollow() {
    wx.navigateTo({
      url: `/pages/follow-form/follow-form?merchantId=${this.data.id}`
    })
  },

  onChangeStatus() {
    wx.showActionSheet({
      itemList: MERCHANT_STATUSES,
      success: (res) => {
        const status = MERCHANT_STATUSES[res.tapIndex]
        const merchant = { ...this.data.merchant, status }
        if (status === '已入驻' && !merchant.openDate) {
          merchant.openDate = api.todayStr()
        }
        api.saveMerchant(merchant)
        wx.showToast({ title: `已改为${status}`, icon: 'success' })
        this.refresh()
      }
    })
  },

  onLinkPartner() {
    const partners = api.getPartners()
    if (!partners.length) {
      wx.showToast({ title: '暂无服务商', icon: 'none' })
      return
    }
    const names = partners.map((p) => p.name)
    names.push('取消关联（改直招）')
    wx.showActionSheet({
      itemList: names,
      success: (res) => {
        if (res.tapIndex === names.length - 1) {
          api.saveMerchant({
            ...this.data.merchant,
            channel: '直招',
            partnerId: ''
          })
        } else {
          const p = partners[res.tapIndex]
          api.associateMerchantToPartner(this.data.id, p._id)
        }
        wx.showToast({ title: '已更新关联', icon: 'success' })
        this.refresh()
      }
    })
  }
})
