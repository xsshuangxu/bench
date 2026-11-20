const api = require('../../utils/api')

Page({
  data: {
    text: ''
  },

  onShow() {
    // 进入页面时若为空则自动生成一次，方便验收
    if (!this.data.text) {
      this.onGenerate()
    }
  },

  onGenerate() {
    const text = api.buildReportText()
    this.setData({ text })
    wx.showToast({ title: '已生成', icon: 'success' })
  },

  onEdit(e) {
    this.setData({ text: e.detail.value })
  },

  onCopy() {
    const text = this.data.text || ''
    if (!text) {
      wx.showToast({ title: '请先生成', icon: 'none' })
      return
    }
    wx.setClipboardData({
      data: text,
      success: () => wx.showToast({ title: '已复制', icon: 'success' })
    })
  }
})
