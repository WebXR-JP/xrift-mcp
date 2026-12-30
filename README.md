# @xrift/mcp

Claude などの AI アシスタントから [XRift](https://xrift.net) の情報を調べるための MCP サーバーです。

- 「今週人気のワールドを 3 つ教えて」
- 「いま人がいる部屋はある？」
- 「年末までのイベントを一覧にして」
- 「フレンドで誰かオンライン？」
- 「このワールドにフレンドだけの部屋を作って」
- 「アバターを切り替えて」

## 準備

[XRift の設定画面](https://app.xrift.net/settings) で API キーを発行します。使いたい機能のスコープだけを付けてください。

| できること | ツール | スコープ |
|---|---|---|
| ワールドを探す | `search_worlds` / `list_popular_worlds` / `get_world` | `read:worlds` |
| 開いている部屋を見る | `list_instances` / `get_instance` | `read:instances` |
| 部屋を作る | `create_instance` | `write:instances` |
| イベントを見る | `list_events` / `get_event` | `read:events` |
| オンラインのフレンドを見る | `list_online_friends` | `read:friends` |
| ユーザーを探す | `search_users` | `read:users` |
| アイテムを探す | `search_items` | `read:marketplace` |
| 自分のアバターを見る | `list_my_avatars` | `read:avatars` |
| 自分のアバターを切り替える | `switch_avatar` | `write:avatars` |

内容を変えるツールは `create_instance` と `switch_avatar` だけです。部屋は 10 分に 10 個まで作れます。`read:friends` を付けると、フレンドの居場所が AI に渡ります。

## 設定

Node.js 20 以上が必要です。

### Claude Code

```bash
claude mcp add xrift --scope user --env XRIFT_API_KEY=xrift_sk_xxx -- npx -y @xrift/mcp
```

### Claude Desktop など

```json
{
  "mcpServers": {
    "xrift": {
      "command": "npx",
      "args": ["-y", "@xrift/mcp"],
      "env": { "XRIFT_API_KEY": "xrift_sk_xxx" }
    }
  }
}
```

API キーはパスワードと同じ扱いにして、リポジトリに入れないでください。

### 環境変数

| 名前 | 必須 | 説明 |
|---|---|---|
| `XRIFT_API_KEY` | ○ | `xrift_sk_` で始まる API キー |
| `XRIFT_API_URL` | - | API の URL（既定: `https://api.xrift.net`）。開発用 |

## 開発

```bash
npm install
npm run type-check
npm test
npm run build
```

XRift の [Public API v1](https://docs.xrift.net/public-api/v1) を呼んでいます。

## リリース（Changesets）

`package.json` の `version` は手で上げません。手元での `npm publish` もしません。
利用者に影響する変更を入れる PR には changeset を足します（`npx changeset`、または `.changeset/<任意の名前>.md` を直接書く）。

```md
---
"@xrift/mcp": minor
---

人気のワールドを期間で絞れるようにする
```

- 種類の目安（0.x の間）: 機能追加・破壊的変更は `minor`、バグ修正などは `patch`
- 本文は CHANGELOG とリリース PR にそのまま載るので、利用者向けに書く
- ドキュメントや CI だけの変更には changeset は不要
- 流れ: PR を main にマージ → `chore: release packages` PR が自動で作られる（更新される）→ それをマージすると、GitHub Actions が型チェック・テスト・ビルドを通してから npm に公開し、タグと GitHub Release を付ける
