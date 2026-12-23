import { describe, expect, it } from 'vitest'
import { readConfig } from '../config.js'

describe('readConfig', () => {
  it('API キーだけあれば本番の API を使う', () => {
    expect(readConfig({ XRIFT_API_KEY: ' xrift_sk_abc ' })).toEqual({
      apiKey: 'xrift_sk_abc',
      apiUrl: 'https://api.xrift.net',
    })
  })

  it('API の URL を差し替えられる（末尾の / は落とす）', () => {
    const config = readConfig({ XRIFT_API_KEY: 'xrift_sk_abc', XRIFT_API_URL: 'https://localhost:3001/' })
    expect(config.apiUrl).toBe('https://localhost:3001')
  })

  it('キーが無い・空なら発行場所を案内する', () => {
    expect(() => readConfig({})).toThrow('https://app.xrift.net/settings')
    expect(() => readConfig({ XRIFT_API_KEY: ' ' })).toThrow('XRIFT_API_KEY がありません')
  })

  it('CLI のトークンは受け付けず、エラーに値を出さない', () => {
    expect(() => readConfig({ XRIFT_API_KEY: 'xrf_secret' })).toThrow('CLI のトークンは使えません')
    expect(() => readConfig({ XRIFT_API_KEY: 'xrf_secret' })).not.toThrow('xrf_secret')
  })
})
