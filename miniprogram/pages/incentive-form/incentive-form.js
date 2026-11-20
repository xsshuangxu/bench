const api = require('../../utils/api')
const { calcDeadline90, todayStr } = require('../../utils/date')
const { resolveIncentiveStatus } = require('../../utils/gmv')
const { INCENTIVE_STATUSES } = require('../../utils/constants')

Page({
  data: {
    id: '',
    partnerId: '',
    merchants: [],
    merchantNames: [],
    merchantIndex: 0,
    merchantName: '',
    statuses: INCENTIVE_STATUSES,
    form: {
      merchantId: '',
      openDate: '',
      gmv: 0,
      incentiveStatus: '未达标'
    },
    deadline: '',
    preview: null
  },

  onLoad(query) {
    const partnerId = query.partnerId || ''
    const opened = api
      .getMerchants({ partnerId })
      .filter((m) => m.status === '已入驻')
    const merchantNames = opened.map((m) => m.brand || m.company)

    if (query.id) {
      const list = api.getIncentives(partnerId)
      const rec = list.find((x) => x._id === query.id)
      if (rec) {
        this.setData({
          id: query.id,
          partnerId,
          merchants: opened,
          merchantNames,
          merchantName: rec.merchantName,
          form: {
            merchantId: rec.merchantId,
            openDate: rec.openDate,
            gmv: rec.gmv,
            incentiveStatus: rec.incentiveStatus
          },
          deadline: rec.deadline90
        })
        this.updatePreview()
        return
      }
    }

    const first = opened[0]
    this.setData({
      partnerId,
      merchants: opened,
      merchantNames,
      form: {
        merchantId: first ? first._id : '',
        openDate: first ? first.openDate || todayStr() : todayStr(),
        gmv: 0,
        incentiveStatus: '未达标'
      },
      deadline: first && first.openDate ? calcDeadline90(first.openDate) : ''
    })
    this.updatePreview()
  },

  onMerchant(e) {
    const i = Number(e.detail.value)
    const m = this.data.merchants[i]
    const openDate = m.openDate || todayStr()
    this.setData({
      merchantIndex: i,
      form: {
        ...this.data.form,
        merchantId: m._id,
        openDate
      },
      deadline: calcDeadline90(openDate)
    })
    this.updatePreview()
  },

  onOpenDate(e) {
    const openDate = e.detail.value
    this.setData({
      'form.openDate': openDate,
      deadline: calcDeadline90(openDate)
    })
  },

  onGmv(e) {
    this.setData({ 'form.gmv': Number(e.detail.value) || 0 })
    this.updatePreview()
  },

  onStatus(e) {
    this.setData({ 'form.incentiveStatus': e.currentTarget.dataset.status })
    this.updatePreview()
  },

  updatePreview() {
    const settings = api.getSettings()
    const preview = resolveIncentiveStatus(
      {
        gmv: this.data.form.gmv,
        incentiveStatus: this.data.form.incentiveStatus
      },
      settings.gmvTiers
    )
    this.setData({ preview })
  },

  onSave() {
    const { form, id, partnerId } = this.data
    if (!form.merchantId) {
      wx.showToast({ title: '请选择商家', icon: 'none' })
      return
    }
    const existing = id
      ? null
      : api.getIncentives(partnerId).find((x) => x.merchantId === form.merchantId)

    api.saveIncentive({
      _id: id || (existing && existing._id) || undefined,
      partnerId,
      merchantId: form.merchantId,
      openDate: form.openDate,
      gmv: Number(form.gmv) || 0,
      incentiveStatus: form.incentiveStatus,
      gmvStages: [
        ...((existing && existing.gmvStages) || []),
        { date: todayStr(), amount: Number(form.gmv) || 0, note: '手动录入' }
      ]
    })
    wx.showToast({ title: '已保存', icon: 'success' })
    setTimeout(() => wx.navigateBack(), 400)
  }
})
