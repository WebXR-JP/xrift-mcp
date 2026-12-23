import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import type { ApiClient } from '../apiClient.js'
import { formatAvatar } from '../format.js'
import type { Avatar } from '../types.js'
import { READ_ONLY, toListResult, toResult } from './shared.js'

const DEFAULT_AVATAR = 'default'

export function registerAvatarTools(server: McpServer, api: ApiClient) {
  server.registerTool(
    'list_my_avatars',
    {
      title: '自分のアバター',
      description:
        'API キーの持ち主のアバターを並べる。isActive がいま使っているもの。どれも isActive でなければ標準のアバターを使っている。（スコープ: read:avatars）',
      annotations: READ_ONLY,
    },
    async () => toListResult(await api.get<Avatar[]>('/avatars'), formatAvatar),
  )

  server.registerTool(
    'switch_avatar',
    {
      title: 'アバターを切り替える',
      description:
        'API キーの持ち主のアバターを切り替える。インスタンスに居る間は、同じ部屋の全員にすぐ見た目が変わって見えるので、本人に頼まれたときだけ使う。（スコープ: write:avatars）',
      inputSchema: {
        avatarId: z
          .string()
          .trim()
          .min(1)
          .describe(`list_my_avatars が返した id。標準のアバターに戻すときは "${DEFAULT_AVATAR}"`),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ avatarId }) => {
      if (avatarId === DEFAULT_AVATAR) {
        await api.patch<null>('/avatars/activate-default')
        return toResult({ switchedTo: '標準のアバター' })
      }
      const { data } = await api.patch<Avatar>(`/avatars/${encodeURIComponent(avatarId)}/activate`)
      return toResult({ switchedTo: formatAvatar(data) })
    },
  )
}
