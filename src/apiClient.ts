import { type Config, SETTINGS_URL } from './config.js'

const API_PATH = '/api/public/v1'
const TIMEOUT_MS = 30_000

export type QueryValue = string | number | undefined

export interface Pagination {
  total: number
  limit: number
  offset: number
}

export interface ApiResponse<T> {
  data: T
  pagination?: Pagination
}

interface RequestOptions {
  query?: Record<string, QueryValue> | undefined
  body?: Record<string, unknown>
}

export interface ApiClient {
  get<T>(path: string, query?: Record<string, QueryValue>): Promise<ApiResponse<T>>
  post<T>(path: string, body: Record<string, unknown>): Promise<ApiResponse<T>>
  patch<T>(path: string): Promise<ApiResponse<T>>
}

/** 利用者（と AI）が次に何をすればよいか分かる文にする */
export function describeApiError(
  status: number,
  message: string,
  headers: Pick<Headers, 'get'>,
): string {
  if (status === 401) {
    return `API キーが使えません（${message}）。${SETTINGS_URL} でキーを確かめてください`
  }
  if (status === 403 && message.includes('scope')) {
    return `API キーの権限が足りません（${message}）。${SETTINGS_URL} で、このスコープを付けたキーを発行してください`
  }
  if (status === 429) {
    // 1 時間の上限は X-RateLimit-Reset、アバターの切り替えと部屋の作成の連続は Retry-After で待ち時間が返る
    const retryAfter = headers.get('Retry-After')
    if (retryAfter) return `操作が続きすぎています。${retryAfter} 秒待ってからやり直してください`
    const reset = Number(headers.get('X-RateLimit-Reset'))
    const until = reset ? `${new Date(reset * 1000).toISOString()} まで` : 'しばらく'
    return `API の利用回数の上限に達しました。${until}待ってください`
  }
  return `XRift API のエラー（${status}）: ${message}`
}

function parseBody(text: string): Record<string, unknown> | undefined {
  try {
    const body: unknown = JSON.parse(text)
    return typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : undefined
  } catch {
    return undefined
  }
}

export function createApiClient(config: Config, fetchImpl: typeof fetch = fetch): ApiClient {
  async function request<T>(
    method: 'GET' | 'POST' | 'PATCH',
    path: string,
    { query = {}, body: requestBody }: RequestOptions = {},
  ): Promise<ApiResponse<T>> {
    const url = new URL(`${config.apiUrl}${API_PATH}${path}`)
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(key, String(value))
    }

    let response: Response
    let text: string
    try {
      response = await fetchImpl(url, {
        method,
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          ...(requestBody && { 'Content-Type': 'application/json' }),
        },
        ...(requestBody && { body: JSON.stringify(requestBody) }),
        // 転送先にキーを渡さない
        redirect: 'error',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      text = await response.text()
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      throw new Error(`XRift API につながりませんでした（${reason}）`)
    }

    const body = parseBody(text)
    if (!response.ok) {
      const message = typeof body?.error === 'string' ? body.error : response.statusText
      throw new Error(describeApiError(response.status, message, response.headers))
    }
    if (!body || !('data' in body)) {
      throw new Error('XRift API から想定外の形の応答が返りました')
    }
    return body as unknown as ApiResponse<T>
  }

  return {
    get: (path, query) => request('GET', path, { query }),
    post: (path, body) => request('POST', path, { body }),
    patch: (path) => request('PATCH', path),
  }
}
