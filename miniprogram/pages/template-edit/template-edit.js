const api = require('../../utils/api')
const { TEMPLATE_PURPOSES } = require('../../utils/constants')

Page({
  data: {
    id: '',
    purposes: TEMPLATE_PURPOSES,
    purposeIndex: 0,
    form: {
      name: '',
      lang: '中文',
      purpose: '首次触达',
      content: ''
    }
  },

  onLoad(query) {
    if (query.id) {
      const t = api.getTemplates().find((x) => x._id === query.id)
      if (t) {
        this.setData({
          id: query.id,
          form: { ...t },
          purposeIndex: Math.max(0, TEMPLATE_PURPOSES.indexOf(t.purpose))
        })
      }
    }
  },

  onName(e) {
    this.setData({ 'form.name': e.detail.value })
  },

  onLang(e) {
    this.setData({ 'form.lang': e.currentTarget.dataset.lang })
  },

  onPurpose(e) {
    const i = Number(e.detail.value)
    this.setData({ purposeIndex: i, 'form.purpose': TEMPLATE_PURPOSES[i] })
  },

  onContent(e) {
    this.setData({ 'form.content': e.detail.value })
  },

  onSave() {
    const { form, id } = this.data
    if (!form.name.trim() || !form.content.trim()) {
      wx.showToast({ title: '请填写名称和正文', icon: 'none' })
      return
    }
    api.saveTemplate({ ...form, _id: id || undefined })
    wx.showToast({ title: '已保存', icon: 'success' })
    setTimeout(() => wx.navigateBack(), 400)
  },

  onDelete() {
    wx.showModal({
      title: '删除模板？',
      success: (res) => {
        if (res.confirm) {
          api.removeTemplate(this.data.id)
          wx.navigateBack()
        }
      }
    })
  }
})
