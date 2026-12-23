import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ApiClient } from '../apiClient.js'
import { formatInstance } from '../format.js'
import type { Instance } from '../types.js'
import { idInput, pageInput, READ_ONLY, toListResult, toResult } from './shared.js'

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
}
