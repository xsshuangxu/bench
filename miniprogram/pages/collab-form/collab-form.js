const api = require('../../utils/api')
const { COLLAB_TYPES } = require('../../utils/constants')

Page({
  data: {
    partnerId: '',
    types: COLLAB_TYPES,
    form: { date: '', type: '日常协同', content: '' }
  },

  onLoad(query) {
    this.setData({
      partnerId: query.partnerId || '',
      form: { date: api.todayStr(), type: '日常协同', content: '' }
    })
  },

  onDate(e) {
    this.setData({ 'form.date': e.detail.value })
  },

  onType(e) {
    this.setData({ 'form.type': e.currentTarget.dataset.type })
  },

  onContent(e) {
    this.setData({ 'form.content': e.detail.value })
  },

  onSave() {
    if (!this.data.form.content.trim()) {
      wx.showToast({ title: '请填写内容', icon: 'none' })
      return
    }
    api.addCollab({
      partnerId: this.data.partnerId,
      ...this.data.form,
      content: this.data.form.content.trim()
    })
    wx.showToast({ title: '已保存', icon: 'success' })
    setTimeout(() => wx.navigateBack(), 400)
  }
})
