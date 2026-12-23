import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js'
import { z } from 'zod'
import type { ApiResponse } from '../apiClient.js'

export const READ_ONLY = { readOnlyHint: true, openWorldHint: true } as const

export const pageInput = {
  limit: z.number().int().min(1).max(50).default(10).describe('取得する件数（1〜50）'),
  offset: z.number().int().min(0).default(0).describe('読み飛ばす件数。続きを読むときに使う'),
}

/** 空文字の id で一覧のパスを叩いてしまわないようにする */
export const idInput = (description: string) => z.string().trim().min(1).describe(description)

export function toResult(value: unknown): CallToolResult {
  return { content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] }
}

export function toListResult<T>(response: ApiResponse<T[]>, format: (value: T) => unknown) {
  return toResult({
    total: response.pagination?.total ?? response.data.length,
    offset: response.pagination?.offset ?? 0,
    results: response.data.map(format),
  })
}
