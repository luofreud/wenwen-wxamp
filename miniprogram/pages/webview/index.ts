// pages/webview/index.ts
interface WebViewPageOptions {
  type?: string
}

const WEBVIEW_PAGES = {
  service: {
    title: '用户服务协议',
    url: 'https://m.wenwenxingzuo.com/user-service.html',
  },
  privacy: {
    title: '隐私政策',
    url: 'https://m.wenwenxingzuo.com/privacy_policy.html',
  },
  appDownload: {
    title: '下载问问星座',
    url: 'https://m.wenwenxingzuo.com/download.html',
  },
} as const

type WebViewPage = (typeof WEBVIEW_PAGES)[keyof typeof WEBVIEW_PAGES]

function resolveWebViewPage(type: string | undefined): WebViewPage {
  if (type === 'privacy') return WEBVIEW_PAGES.privacy
  if (type === 'app-download') return WEBVIEW_PAGES.appDownload
  return WEBVIEW_PAGES.service
}

Page({
  data: {
    url: WEBVIEW_PAGES.service.url as WebViewPage['url'],
  },

  onLoad(options: WebViewPageOptions) {
    const page = resolveWebViewPage(options.type)

    this.setData({ url: page.url })
    wx.setNavigationBarTitle({ title: page.title })
  },
})
