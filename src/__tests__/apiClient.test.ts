import { describe, expect, it, vi } from 'vitest'
import { createApiClient } from '../apiClient.js'

const CONFIG = { apiKey: 'xrift_sk_abc', apiUrl: 'https://api.example.test' }

function clientReturning(response: Response) {
  const fetchMock = vi.fn<typeof fetch>(async () => response)
  return { api: createApiClient(CONFIG, fetchMock), fetchMock }
}

describe('createApiClient', () => {
  it('キーをヘッダーで送り、undefined の条件は URL に載せない', async () => {
    const { api, fetchMock } = clientReturning(Response.json({ data: [] }))
    await api.get('/instances', { worldId: undefined, limit: 10, offset: 0 })

    const [url, init] = fetchMock.mock.calls[0]!
    expect(String(url)).toBe('https://api.example.test/api/public/v1/instances?limit=10&offset=0')
    expect(init).toMatchObject({
      method: 'GET',
      redirect: 'error',
      headers: { Authorization: 'Bearer xrift_sk_abc' },
    })
  })

  it('POST は JSON で送る', async () => {
    const { api, fetchMock } = clientReturning(Response.json({ data: {} }, { status: 201 }))
    await api.post('/instances', { worldId: 'w1', name: undefined })
    expect(fetchMock.mock.calls[0]![1]).toMatchObject({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"worldId":"w1"}',
    })
  })

  it('スコープ不足は、足りないスコープと直し方を伝える', async () => {
    const { api } = clientReturning(
      Response.json({ error: 'Insufficient scope. Required: read:friends' }, { status: 403 }),
    )
    await expect(api.get('/friends/online')).rejects.toThrow(/read:friends.*キーを発行/)
  })

  it('BAN などスコープ以外の 403 はそのまま伝える', async () => {
    const { api } = clientReturning(Response.json({ error: 'Account is banned' }, { status: 403 }))
    await expect(api.get('/worlds')).rejects.toThrow('XRift API のエラー（403）: Account is banned')
  })

  it('1 時間の上限は、明ける時刻を伝える', async () => {
    const { api } = clientReturning(
      Response.json(
        { error: 'Rate limit exceeded' },
        { status: 429, headers: { 'X-RateLimit-Reset': '1798081200' } },
      ),
    )
    await expect(api.get('/worlds')).rejects.toThrow(new Date(1798081200 * 1000).toISOString())
  })

  it('アバターの連続切り替えは、待つ秒数を優先して伝える', async () => {
    const { api } = clientReturning(
      Response.json(
        { error: 'Too many avatar changes.' },
        { status: 429, headers: { 'Retry-After': '10', 'X-RateLimit-Reset': '1798081200' } },
      ),
    )
    await expect(api.patch('/avatars/a/activate')).rejects.toThrow('10 秒待って')
  })

  it('JSON でないエラーでも落ちない', async () => {
    const { api } = clientReturning(
      new Response('<html>', { status: 502, statusText: 'Bad Gateway' }),
    )
    await expect(api.get('/worlds')).rejects.toThrow('XRift API のエラー（502）: Bad Gateway')
  })

  it('つながらないときは理由を伝える', async () => {
    const api = createApiClient(CONFIG, async () => {
      throw new TypeError('fetch failed')
    })
    await expect(api.get('/worlds')).rejects.toThrow('つながりませんでした（fetch failed）')
  })
})
