const APP_URL = 'https://app.xrift.net'

export const worldUrl = (id: string) => `${APP_URL}/world/${encodeURIComponent(id)}`
export const instanceUrl = (id: string) => `${APP_URL}/instance/${encodeURIComponent(id)}`
export const userUrl = (id: string) => `${APP_URL}/user/${encodeURIComponent(id)}`
export const itemUrl = (id: string) => `${APP_URL}/marketplace/${encodeURIComponent(id)}`

/**
 * イベントの画面の URL。繰り返しの回の id（`<シリーズ id>::<ISO 日時>`）は
 * `/events/<シリーズ id>?at=20261217T211500Z` にする（xrift-frontend の src/utils/eventUrl.ts と同じ形）
 */
export function eventUrl(id: string): string {
  const separator = id.indexOf('::')
  if (separator === -1) return `${APP_URL}/events/${encodeURIComponent(id)}`

  const seriesId = encodeURIComponent(id.slice(0, separator))
  const date = new Date(id.slice(separator + 2))
  if (Number.isNaN(date.getTime())) return `${APP_URL}/events/${encodeURIComponent(id)}`

  const at = date.toISOString().replace(/[-:]/g, '').replace('.000Z', 'Z')
  return `${APP_URL}/events/${seriesId}?at=${at}`
}
