const api = require('../../utils/api')
const { EVENT_STATUSES } = require('../../utils/constants')

Page({
  data: {
    id: '',
    partnerId: '',
    statuses: EVENT_STATUSES,
    form: {
      date: '',
      location: '',
      scale: 50,
      status: '计划中',
      merchantCount: 0
    }
  },

  onLoad(query) {
    const partnerId = query.partnerId || ''
    if (query.id) {
      const events = api.getEvents(partnerId)
      const ev = events.find((e) => e._id === query.id)
      if (ev) {
        this.setData({
          id: query.id,
          partnerId,
          form: {
            date: ev.date,
            location: ev.location,
            scale: ev.scale,
            status: ev.status,
            merchantCount: ev.merchantCount || 0
          }
        })
        return
      }
    }
    this.setData({
      partnerId,
      form: {
        date: api.todayStr(),
        location: '',
        scale: 50,
        status: '计划中',
        merchantCount: 0
      }
    })
  },

  onDate(e) {
    this.setData({ 'form.date': e.detail.value })
  },

  onLocation(e) {
    this.setData({ 'form.location': e.detail.value })
  },

  onScale(e) {
    this.setData({ 'form.scale': Number(e.detail.value) || 0 })
  },

  onCount(e) {
    this.setData({ 'form.merchantCount': Number(e.detail.value) || 0 })
  },

  onStatus(e) {
    this.setData({ 'form.status': e.currentTarget.dataset.status })
  },

  onSave() {
    if (!this.data.form.location.trim()) {
      wx.showToast({ title: '请填写地点', icon: 'none' })
      return
    }
    api.saveEvent({
      _id: this.data.id || undefined,
      partnerId: this.data.partnerId,
      ...this.data.form,
      location: this.data.form.location.trim()
    })
    wx.showToast({ title: '已保存', icon: 'success' })
    setTimeout(() => wx.navigateBack(), 400)
  }
})
