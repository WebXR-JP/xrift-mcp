const DEFAULT_API_URL = 'https://api.xrift.net'
const API_KEY_PREFIX = 'xrift_sk_'

export const SETTINGS_URL = 'https://app.xrift.net/settings'

export interface Config {
  apiKey: string
  apiUrl: string
}

/**
 * 環境変数から設定を読む。足りない・形が違うときは、直し方の分かるエラーを投げる
 *
 * CLI トークン（xrf_）は全権限で回数制限も無いため受け付けない
 */
export function readConfig(env: Record<string, string | undefined>): Config {
  const apiKey = env.XRIFT_API_KEY?.trim()
  if (!apiKey) {
    throw new Error(
      `環境変数 XRIFT_API_KEY がありません。${SETTINGS_URL} で API キーを発行して設定してください`,
    )
  }
  if (!apiKey.startsWith(API_KEY_PREFIX)) {
    throw new Error(
      `XRIFT_API_KEY は ${API_KEY_PREFIX} で始まる API キーを指定してください（CLI のトークンは使えません）`,
    )
  }
  return { apiKey, apiUrl: (env.XRIFT_API_URL?.trim() || DEFAULT_API_URL).replace(/\/+$/, '') }
}
