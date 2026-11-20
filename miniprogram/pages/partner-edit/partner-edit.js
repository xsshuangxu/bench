const api = require('../../utils/api')
const { REGIONS, PARTNER_STATUSES } = require('../../utils/constants')

Page({
  data: {
    id: '',
    form: {
      name: '',
      contact: '',
      region: '美西',
      exclusiveLink: '',
      status: '洽谈中'
    },
    regions: REGIONS,
    statuses: PARTNER_STATUSES,
    regionIndex: 1,
    easonLink: ''
  },

  onLoad(query) {
    const settings = api.getSettings()
    this.setData({ easonLink: settings.easonPersonalLink || '' })
    if (query.id) {
      const p = api.getPartner(query.id)
      if (p) {
        this.setData({
          id: query.id,
          form: { ...p },
          regionIndex: Math.max(0, REGIONS.indexOf(p.region))
        })
      }
    }
  },

  onInput(e) {
    this.setData({ [`form.${e.currentTarget.dataset.field}`]: e.detail.value })
  },

  onRegion(e) {
    const i = Number(e.detail.value)
    this.setData({ regionIndex: i, 'form.region': REGIONS[i] })
  },

  onStatus(e) {
    this.setData({ 'form.status': e.currentTarget.dataset.status })
  },

  onSave() {
    if (!this.data.form.name.trim()) {
      wx.showToast({ title: '请填写名称', icon: 'none' })
      return
    }
    const saved = api.savePartner({
      ...this.data.form,
      _id: this.data.id || undefined
    })
    wx.showToast({ title: '已保存', icon: 'success' })
    setTimeout(() => {
      wx.redirectTo({
        url: `/pages/partner-detail/partner-detail?id=${saved._id}`
      })
    }, 400)
  }
})
