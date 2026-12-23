import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import type { ApiClient } from '../apiClient.js'
import { formatWorldDetail, formatWorldSummary } from '../format.js'
import type { World, WorldStats } from '../types.js'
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

  server.registerTool(
    'list_popular_worlds',
    {
      title: '人気のワールド',
      description:
        '期間内の訪問数が多い順に公開ワールドを並べる。結果の totalVisits は公開以来の累計で、期間内の訪問数ではない。（スコープ: read:worlds）',
      inputSchema: {
        period: z
          .enum(['week', 'month', 'all'])
          .default('week')
          .describe('week: 直近 7 日 / month: 直近 30 日 / all: 公開以来'),
        ...pageInput,
      },
      annotations: READ_ONLY,
    },
    async ({ period, limit, offset }) =>
      toListResult(await api.get<World[]>('/worlds/popular', { period, limit, offset }), formatWorldSummary),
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
