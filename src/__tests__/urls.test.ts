import { describe, expect, it } from 'vitest'
import { eventUrl } from '../urls.js'

describe('eventUrl', () => {
  it('単発のイベントは id をそのまま使う', () => {
    expect(eventUrl('ev1')).toBe('https://app.xrift.net/events/ev1')
  })

  it('繰り返しの回は ?at= に分ける', () => {
    expect(eventUrl('ev1::2026-12-17T21:15:00.000Z')).toBe(
      'https://app.xrift.net/events/ev1?at=20261217T211500Z',
    )
  })

  it('日時が読めなければ全体を id として扱う', () => {
    expect(eventUrl('ev1::x')).toBe('https://app.xrift.net/events/ev1%3A%3Ax')
  })
})
