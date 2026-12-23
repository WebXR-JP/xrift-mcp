import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import type { ApiClient } from '../apiClient.js'
import { formatPopularWorld, formatWorldDetail, formatWorldSummary } from '../format.js'
import type { PopularWorld, World, WorldStats } from '../types.js'
import { idInput, pageInput, READ_ONLY, toListResult, toResult } from './shared.js'

export function registerWorldTools(server: McpServer, api: ApiClient) {
  server.registerTool(
    'search_worlds',
    {
      title: 'ワールドを検索',
      description: 'XRift の公開ワールドをキーワードで探す。（スコープ: read:worlds）',
      inputSchema: { query: z.string().trim().min(1).describe('検索キーワード'), ...pageInput },
      annotations: READ_ONLY,
    },
    async ({ query, limit, offset }) =>
      toListResult(await api.get<World[]>('/worlds/search', { q: query, limit, offset }), formatWorldSummary),
  )

  // このパスは backend で認証不要のルート（LP 用）が先に応答する。period を渡しても無視されて
  // 常に全期間になり、件数は 20 件まで、項目も PopularWorld の 4 つだけになる
  server.registerTool(
    'list_popular_worlds',
    {
      title: '人気のワールド',
      description:
        '公開以来の訪問数の多い順に公開ワールドを並べる。週や月ごとの順位は取れない。作者や訪問数は get_world で調べる。',
      inputSchema: {
        limit: z.number().int().min(1).max(20).default(10).describe('取得する件数（1〜20）'),
        offset: pageInput.offset,
      },
      annotations: READ_ONLY,
    },
    async ({ limit, offset }) =>
      toListResult(await api.get<PopularWorld[]>('/worlds/popular', { limit, offset }), formatPopularWorld),
  )

  server.registerTool(
    'get_world',
    {
      title: 'ワールドの詳細',
      description:
        'ワールド 1 件の説明の全文と訪問数を取る。開いているインスタンスは list_instances に worldId を渡して調べる。（スコープ: read:worlds）',
      inputSchema: { worldId: idInput('ワールドの id') },
      annotations: READ_ONLY,
    },
    async ({ worldId }) => {
      const path = `/worlds/${encodeURIComponent(worldId)}`
      const [world, stats] = await Promise.all([
        api.get<World>(path),
        api.get<WorldStats>(`${path}/stats`),
      ])
      return toResult({
        ...formatWorldDetail(world.data),
        visitsLast7Days: stats.data.visitsLast7Days,
        visitsLast30Days: stats.data.visitsLast30Days,
      })
    },
  )
}
