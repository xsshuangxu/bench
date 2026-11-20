const api = require('../../utils/api')
const { REGIONS, LEAD_SOURCES, LEAD_STATUSES } = require('../../utils/constants')

Page({
  data: {
    id: '',
    form: {
      type: '商家',
      name: '',
      categoryOrService: '',
      region: '美东',
      source: '展会名片',
      status: '待筛选'
    },
    regions: REGIONS,
    sources: LEAD_SOURCES,
    statuses: LEAD_STATUSES,
    regionIndex: 0,
    sourceIndex: 0,
    statusIndex: 0
  },

  onLoad(query) {
    if (query.id) {
      const lead = api.getLeads().find((l) => l._id === query.id)
      if (lead) {
        this.setData({
          id: query.id,
          form: { ...lead },
          regionIndex: Math.max(0, REGIONS.indexOf(lead.region)),
          sourceIndex: Math.max(0, LEAD_SOURCES.indexOf(lead.source)),
          statusIndex: Math.max(0, LEAD_STATUSES.indexOf(lead.status))
        })
      }
    }
  },

  onType(e) {
    this.setData({ 'form.type': e.currentTarget.dataset.type })
  },

  onName(e) {
    this.setData({ 'form.name': e.detail.value })
  },

  onCat(e) {
    this.setData({ 'form.categoryOrService': e.detail.value })
  },

  onRegion(e) {
    const i = Number(e.detail.value)
    this.setData({ regionIndex: i, 'form.region': REGIONS[i] })
  },

  onSource(e) {
    const i = Number(e.detail.value)
    this.setData({ sourceIndex: i, 'form.source': LEAD_SOURCES[i] })
  },

  onStatus(e) {
    const i = Number(e.detail.value)
    this.setData({ statusIndex: i, 'form.status': LEAD_STATUSES[i] })
  },

  onSave() {
    if (!this.data.form.name.trim()) {
      wx.showToast({ title: '请填写名称', icon: 'none' })
      return
    }
    api.saveLead({
      ...this.data.form,
      _id: this.data.id || undefined,
      name: this.data.form.name.trim()
    })
    wx.showToast({ title: '已保存', icon: 'success' })
    setTimeout(() => wx.navigateBack(), 400)
  }
})
