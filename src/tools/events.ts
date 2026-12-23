import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import type { ApiClient } from '../apiClient.js'
import { formatEventDetail, formatEventSummary } from '../format.js'
import type { CalendarEvent } from '../types.js'
import { idInput, pageInput, READ_ONLY, toListResult, toResult } from './shared.js'

const DEFAULT_RANGE_MS = 14 * 24 * 60 * 60 * 1000

const dateInput = (description: string) =>
  z.iso.datetime({ offset: true }).optional().describe(description)

/** 省略された期間を補う。from は今から、to は from の 14 日後まで */
export function resolveEventRange(from: string | undefined, to: string | undefined, now: Date) {
  const start = from ? new Date(from) : now
  const end = to ? new Date(to) : new Date(start.getTime() + DEFAULT_RANGE_MS)
  return { from: start.toISOString(), to: end.toISOString() }
}

export function registerEventTools(server: McpServer, api: ApiClient) {
  server.registerTool(
    'list_events',
    {
      title: 'イベントの予定',
      description:
        '期間内のイベントを開始の早い順に並べる。繰り返しのイベントは 1 回ごとに分かれて出る。日時は UTC で返る。（スコープ: read:events）',
      inputSchema: {
        from: dateInput('期間の始まり。例: 2026-12-24T00:00:00+09:00。省略すると今'),
        to: dateInput('期間の終わり。from から 366 日以内。省略すると from の 14 日後'),
        status: z.enum(['upcoming', 'live', 'ended', 'cancelled']).optional().describe('状態で絞る'),
        worldId: idInput('会場のワールドで絞る').optional(),
        organizerId: idInput('主催者のユーザー id で絞る').optional(),
        ...pageInput,
      },
      annotations: READ_ONLY,
    },
    async ({ from, to, status, worldId, organizerId, limit, offset }) => {
      const range = resolveEventRange(from, to, new Date())
      const query = { ...range, status, worldId, ownerId: organizerId, limit, offset }
      return toListResult(await api.get<CalendarEvent[]>('/events', query), formatEventSummary)
    },
  )

  server.registerTool(
    'get_event',
    {
      title: 'イベントの詳細',
      description:
        'イベント 1 件の説明の全文を取る。繰り返しの回は、list_events が返した id（:: を含む）をそのまま渡す。（スコープ: read:events）',
      inputSchema: { eventId: idInput('イベントの id') },
      annotations: READ_ONLY,
    },
    async ({ eventId }) => {
      const { data } = await api.get<CalendarEvent>(`/events/${encodeURIComponent(eventId)}`)
      return toResult(formatEventDetail(data))
    },
  )
}
