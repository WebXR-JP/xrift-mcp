import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import type { ApiClient } from '../apiClient.js'
import { formatOnlineFriend, formatUser } from '../format.js'
import type { OnlineFriend, User } from '../types.js'
import { pageInput, READ_ONLY, toListResult } from './shared.js'

export function registerPeopleTools(server: McpServer, api: ApiClient) {
  server.registerTool(
    'list_online_friends',
    {
      title: 'オンラインのフレンド',
      description:
        'API キーの持ち主のフレンドのうち、いまオンラインの人と居場所を並べる。location が null の人は、居場所を見せない設定か、どの部屋にも入っていない（どちらかは分からない）。（スコープ: read:friends）',
      annotations: READ_ONLY,
    },
    async () => toListResult(await api.get<OnlineFriend[]>('/friends/online'), formatOnlineFriend),
  )

  server.registerTool(
    'search_users',
    {
      title: 'ユーザーを検索',
      description:
        'ユーザーを表示名の一部で探す。イベントやアイテムを人で絞るときの id を調べるのにも使う。（スコープ: read:users）',
      inputSchema: { query: z.string().trim().min(1).describe('表示名の一部'), ...pageInput },
      annotations: READ_ONLY,
    },
    async ({ query, limit, offset }) =>
      toListResult(await api.get<User[]>('/users/search', { q: query, limit, offset }), formatUser),
  )
}
