import { subscribeRestriction } from '../../utils/http/account-restriction'
import { retryLogin } from '../../utils/http/http'

const notices = {
  cancelling: {
    title: '账号注销冷静期中',
    message: '账号正在注销中，如需继续使用，请登录问问星座 APP，在「账号注销进度」页点击「取消注销」。',
    action: '已取消注销，重新登录',
  },
  disabled: {
    title: '账号已禁用',
    message: '当前账号已被禁用，暂时无法登录。如有疑问，请联系问问星座客服。',
    action: '重新登录',
  },
  locked: {
    title: '账号已锁定',
    message: '当前账号已被锁定，请稍后重新登录。如需帮助，请联系问问星座客服。',
    action: '重新登录',
  },
}

const subscriptions = new WeakMap<object, () => void>()

Component({
  data: {
    restriction: '',
    notice: null as (typeof notices)[keyof typeof notices] | null,
    loading: false,
    feedback: '',
  },

  lifetimes: {
    attached() {
      subscriptions.set(this, subscribeRestriction(restriction => {
        this.setData({
          restriction: restriction || '',
          notice: restriction ? notices[restriction] : null,
          feedback: '',
        })
      }))
    },
    detached() {
      subscriptions.get(this)?.()
      subscriptions.delete(this)
    },
  },

  methods: {
    async retry() {
      if (this.data.loading) return
      this.setData({ loading: true, feedback: '' })
      try {
        await retryLogin()
        wx.reLaunch({ url: '/pages/index/index' })
      } catch {
        this.setData({ feedback: '暂时无法登录，请确认账号状态后重试。' })
      } finally {
        this.setData({ loading: false })
      }
    },

    exit() {
      wx.exitMiniProgram({
        fail: () => this.setData({ feedback: '请点击右上角关闭小程序。' }),
      })
    },
  },
})
