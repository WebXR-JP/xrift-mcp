import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import type { ApiClient } from '../apiClient.js'
import { formatItem } from '../format.js'
import type { Item } from '../types.js'
import { idInput, pageInput, READ_ONLY, toListResult } from './shared.js'

export function registerItemTools(server: McpServer, api: ApiClient) {
  server.registerTool(
    'search_items',
    {
      title: 'アイテムを探す',
      description:
        'マーケットプレイスのアイテムを探す。query を省くと全体を並べる。（スコープ: read:marketplace）',
      inputSchema: {
        query: z.string().trim().min(1).optional().describe('名前・説明文・作者名の一部'),
        sort: z
          .enum(['popular', 'newest', 'trending'])
          .default('popular')
          .describe('popular: 入手数の多い順 / newest: 新しい順 / trending: 最近の勢い順'),
        authorId: idInput('作者のユーザー id で絞る').optional(),
        ...pageInput,
      },
      annotations: READ_ONLY,
    },
    async ({ query, sort, authorId, limit, offset }) => {
      const path = query ? '/marketplace/items/search' : '/marketplace/items'
      const params = { q: query, sort, ownerId: authorId, limit, offset }
      return toListResult(await api.get<Item[]>(path, params), formatItem)
    },
  )
}
