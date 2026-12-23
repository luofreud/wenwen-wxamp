export type AccountRestriction = 'cancelling' | 'disabled' | 'locked'
type Listener = (restriction: AccountRestriction | null) => void

let current: AccountRestriction | null = null
const listeners = new Set<Listener>()

// 登录接口的 409 也可能是微信身份冲突，401 也可能是 code 无效。
export function resolveRestriction(code: number | string, message: string): AccountRestriction | null {
  if (String(code) === '409' && /注销中|注销冷静期/.test(message)) return 'cancelling'
  if (String(code) === '401') {
    if (message.includes('禁用')) return 'disabled'
    if (message.includes('锁定')) return 'locked'
  }
  return null
}

export function setRestriction(restriction: AccountRestriction | null): void {
  if (current === restriction) return
  current = restriction
  listeners.forEach(listener => listener(current))
}

export function subscribeRestriction(listener: Listener): () => void {
  listeners.add(listener)
  listener(current)
  return () => listeners.delete(listener)
}
