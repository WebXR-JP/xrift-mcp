import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import type { ApiClient } from '../apiClient.js'
import { formatInstance } from '../format.js'
import type { Instance } from '../types.js'
import { idInput, pageInput, READ_ONLY, toListResult, toResult } from './shared.js'

/** 画面の「公開範囲」と同じ 3 つを、API の項目に直す */
const VISIBILITY = {
  public: { isPublic: true, joinPolicy: 'anyone' },
  private: { isPublic: false, joinPolicy: 'anyone' },
  friends: { isPublic: false, joinPolicy: 'friends' },
} as const

export function registerInstanceTools(server: McpServer, api: ApiClient) {
  server.registerTool(
    'list_instances',
    {
      title: '開いているインスタンス',
      description:
        'いま開いている公開インスタンス（部屋）と人数を並べる。人数の順には並んでいないので、にぎわっている部屋を探すときは total まで読んで currentUsers を比べる。（スコープ: read:instances）',
      inputSchema: {
        worldId: idInput('このワールドの部屋だけに絞る').optional(),
        ...pageInput,
      },
      annotations: READ_ONLY,
    },
    async ({ worldId, limit, offset }) =>
      toListResult(await api.get<Instance[]>('/instances', { worldId, limit, offset }), formatInstance),
  )

  server.registerTool(
    'get_instance',
    {
      title: 'インスタンスの詳細',
      description:
        'インスタンス 1 件の人数や参加の条件を取る。全員が退出すると数分で消えるため、前に見た id が見つからないことがある。（スコープ: read:instances）',
      inputSchema: { instanceId: idInput('インスタンスの id') },
      annotations: READ_ONLY,
    },
    async ({ instanceId }) => {
      const { data } = await api.get<Instance>(`/instances/${encodeURIComponent(instanceId)}`)
      return toResult(formatInstance(data))
    },
  )

  server.registerTool(
    'create_instance',
    {
      title: 'インスタンスを作る',
      description:
        'API キーの持ち主をオーナーとして、ワールドの部屋を新しく作る。本人に頼まれたときだけ使い、公開範囲の指定が無ければ先に確かめる。誰も入らないまま数分たつと部屋は消えるので、作ったら url をすぐ伝える。（スコープ: write:instances）',
      inputSchema: {
        worldId: idInput('ワールドの id'),
        visibility: z
          .enum(['public', 'private', 'friends'])
          .describe(
            'public: 公開。XRift の全員の一覧に並ぶ / private: プライベート。一覧に出ず、URL を知っている人が入れる / friends: フレンドのみ',
          ),
        name: z.string().trim().min(1).max(50).optional().describe('部屋の名前。省略すると「#46923」のような番号'),
        maxCapacity: z.number().int().min(1).max(100).optional().describe('定員。省略すると 20'),
        allowGuests: z
          .boolean()
          .optional()
          .describe('ログインしていない人を入れるか。省略すると入れる。friends では常に入れない'),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async ({ worldId, visibility, name, maxCapacity, allowGuests }) => {
      const { data } = await api.post<Instance>('/instances', {
        worldId,
        name,
        maxCapacity,
        allowGuests,
        ...VISIBILITY[visibility],
      })
      return toResult(formatInstance(data))
    },
  )
}
