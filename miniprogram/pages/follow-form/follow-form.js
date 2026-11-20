const api = require('../../utils/api')
const { FOLLOW_METHODS } = require('../../utils/constants')

Page({
  data: {
    merchantId: '',
    merchantName: '',
    methods: FOLLOW_METHODS,
    tags: [],
    form: {
      date: '',
      method: '电话',
      content: '',
      nextFollowDate: ''
    }
  },

  onLoad(query) {
    const merchantId = query.merchantId || ''
    const m = api.getMerchant(merchantId)
    const settings = api.getSettings()
    const tags = (settings.issueTags || []).map((name) => ({ name, checked: false }))
    this.setData({
      merchantId,
      merchantName: m ? m.brand || m.company : '',
      tags,
      form: {
        date: api.todayStr(),
        method: '电话',
        content: '',
        nextFollowDate: ''
      }
    })
  },

  onDate(e) {
    this.setData({ 'form.date': e.detail.value })
  },

  onNext(e) {
    this.setData({ 'form.nextFollowDate': e.detail.value })
  },

  onMethod(e) {
    this.setData({ 'form.method': e.currentTarget.dataset.method })
  },

  onContent(e) {
    this.setData({ 'form.content': e.detail.value })
  },

  toggleTag(e) {
    const i = e.currentTarget.dataset.index
    const key = `tags[${i}].checked`
    this.setData({ [key]: !this.data.tags[i].checked })
  },

  onSave() {
    const { form, merchantId, tags } = this.data
    if (!form.content.trim()) {
      wx.showToast({ title: '请填写内容', icon: 'none' })
      return
    }
    api.addFollow({
      merchantId,
      date: form.date,
      method: form.method,
      content: form.content.trim(),
      nextFollowDate: form.nextFollowDate,
      issueTags: tags.filter((t) => t.checked).map((t) => t.name)
    })
    wx.showToast({ title: '已记录', icon: 'success' })
    setTimeout(() => wx.navigateBack(), 400)
  }
})
