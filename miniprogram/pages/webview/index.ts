// pages/webview/index.ts
interface WebViewPageOptions {
  type?: string
}

const AGREEMENT_PAGES = {
  service: {
    title: '用户服务协议',
    url: 'https://m.wenwenxingzuo.com/user-service.html',
  },
  privacy: {
    title: '隐私政策',
    url: 'https://m.wenwenxingzuo.com/privacy_policy.html',
  },
} as const

Page({
  data: {
    url: AGREEMENT_PAGES.service.url,
  },

  onLoad(options: WebViewPageOptions) {
    const page = options.type === 'privacy'
      ? AGREEMENT_PAGES.privacy
      : AGREEMENT_PAGES.service

    this.setData({ url: page.url })
    wx.setNavigationBarTitle({ title: page.title })
  },
})
