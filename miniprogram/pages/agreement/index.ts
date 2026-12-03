// pages/agreement/index.ts
interface AgreementTapEvent {
  currentTarget: {
    dataset: {
      type?: string
    }
  }
}

const AGREEMENT_ACCEPTED_STORAGE_KEY = 'agreementAccepted'

Page({
  data: {
    agreed: false,
    loggingIn: false,
  },

  toggleAgreement() {
    this.setData({ agreed: !this.data.agreed })
  },

  openAgreement(event: AgreementTapEvent) {
    const type = event.currentTarget.dataset.type === 'privacy'
      ? 'privacy'
      : 'service'
    wx.navigateTo({
      url: `/pages/webview/index?type=${type}`,
    })
  },

  handleLogin() {
    if (!this.data.agreed || this.data.loggingIn) {
      wx.showToast({
        title: '请先阅读并同意相关协议',
        icon: 'none',
      })
      return
    }

    this.setData({ loggingIn: true })
    wx.setStorage({
      key: AGREEMENT_ACCEPTED_STORAGE_KEY,
      data: true,
      success: () => {
        this.navigateAfterLogin()
      },
      fail: (error) => {
        console.error('保存协议同意状态失败', error)
        this.setData({ loggingIn: false })
        wx.showToast({
          title: '登录状态保存失败，请重试',
          icon: 'none',
        })
      },
    })
  },

  handleDecline() {
    if (this.data.loggingIn) return
    this.navigateAfterDecline()
  },

  navigateAfterLogin() {
    if (getCurrentPages().length > 1) {
      wx.navigateBack({
        delta: 1,
        fail: () => {
          wx.switchTab({ url: '/pages/index/index' })
        },
      })
      return
    }

    wx.switchTab({ url: '/pages/index/index' })
  },

  navigateAfterDecline() {
    if (getCurrentPages().length > 2) {
      wx.navigateBack({
        delta: 2,
        fail: () => {
          wx.switchTab({ url: '/pages/index/index' })
        },
      })
      return
    }

    wx.switchTab({ url: '/pages/index/index' })
  },
})
