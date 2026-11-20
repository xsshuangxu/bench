const store = require('../../utils/store')
const api = require('../../utils/api')

Page({
  data: {
    templates: [],
    outreaches: []
  },

  onShow() {
    this.setData({
      templates: api.getTemplates(),
      outreaches: store.list('outreaches').slice(0, 20)
    })
  },

  onCopy(e) {
    const content = e.currentTarget.dataset.content || ''
    wx.setClipboardData({
      data: content,
      success: () => wx.showToast({ title: '已复制，去邮箱粘贴发送', icon: 'none' })
    })
  },

  goAdd() {
    wx.navigateTo({ url: '/pages/template-edit/template-edit' })
  },

  goEdit(e) {
    wx.navigateTo({
      url: `/pages/template-edit/template-edit?id=${e.currentTarget.dataset.id}`
    })
  },

  goLeads() {
    wx.navigateTo({ url: '/pages/leads/leads' })
  }
})
