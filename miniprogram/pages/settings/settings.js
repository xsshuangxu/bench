const api = require('../../utils/api')

Page({
  data: {
    monthlyTarget: 7,
    easonPersonalLink: '',
    issueTags: [],
    gmvTiers: [],
    newTag: ''
  },

  onShow() {
    this.refresh()
  },

  refresh() {
    const s = api.getSettings()
    this.setData({
      monthlyTarget: s.monthlyTarget,
      easonPersonalLink: s.easonPersonalLink || '',
      issueTags: s.issueTags || [],
      gmvTiers: s.gmvTiers || []
    })
  },

  onTarget(e) {
    this.setData({ monthlyTarget: Number(e.detail.value) || 0 })
  },

  saveTarget() {
    const n = Number(this.data.monthlyTarget)
    if (!n || n < 1) {
      wx.showToast({ title: '目标至少为 1', icon: 'none' })
      return
    }
    api.saveSettings({ monthlyTarget: n })
    wx.showToast({ title: '目标已更新', icon: 'success' })
  },

  onEasonLink(e) {
    this.setData({ easonPersonalLink: e.detail.value })
  },

  saveEasonLink() {
    api.saveSettings({ easonPersonalLink: this.data.easonPersonalLink })
    wx.showToast({ title: '已保存', icon: 'success' })
  },

  onNewTag(e) {
    this.setData({ newTag: e.detail.value })
  },

  addTag() {
    const name = (this.data.newTag || '').trim()
    if (!name) return
    const issueTags = [...this.data.issueTags]
    if (issueTags.includes(name)) {
      wx.showToast({ title: '已存在', icon: 'none' })
      return
    }
    issueTags.push(name)
    api.saveSettings({ issueTags })
    this.setData({ issueTags, newTag: '' })
  },

  removeTag(e) {
    const issueTags = [...this.data.issueTags]
    issueTags.splice(e.currentTarget.dataset.index, 1)
    api.saveSettings({ issueTags })
    this.setData({ issueTags })
  },

  onReset() {
    wx.showModal({
      title: '恢复种子数据？',
      content: '本地改动会被清空，回到预置示例数据。',
      success: (res) => {
        if (res.confirm) {
          api.resetSeed()
          this.refresh()
          wx.showToast({ title: '已恢复', icon: 'success' })
        }
      }
    })
  },

  goLeads() {
    wx.navigateTo({ url: '/pages/leads/leads' })
  },

  goOutreach() {
    wx.navigateTo({ url: '/pages/outreach/outreach' })
  }
})
