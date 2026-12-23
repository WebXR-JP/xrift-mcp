#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { createApiClient } from './apiClient.js'
import { readConfig } from './config.js'
import { createServer } from './server.js'

const { version } = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
) as { version: string }

try {
  const api = createApiClient(readConfig(process.env))
  await createServer(api, version).connect(new StdioServerTransport())
} catch (error) {
  // 標準出力は MCP の通信に使うので、案内は標準エラーに出す
  console.error(`[xrift-mcp] ${error instanceof Error ? error.message : String(error)}`)
  process.exit(1)
}
