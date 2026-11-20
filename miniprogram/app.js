const store = require('./utils/store')

App({
  onLaunch() {
    // 尝试初始化云开发；失败则走本地存储（开发/游客模式仍可用）
    this.globalData.cloudReady = false
    if (wx.cloud) {
      try {
        wx.cloud.init({
          // 开通云开发后，把环境 ID 填到这里，或在设置页配置
          traceUser: true
        })
        this.globalData.cloudReady = true
      } catch (e) {
        console.warn('云开发未开通，使用本地存储模式', e)
      }
    }
    // 确保种子数据就绪
    store.ensureDb()
  },
  globalData: {
    cloudReady: false
  }
})
