import { readFile } from 'node:fs/promises'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { createApi } from './api.mjs'

const api = createApi(process.env)
const server = new McpServer({ name: 'blockboard', version: '1.0.0' })
const result = (data) => ({ content: [{ type: 'text', text: JSON.stringify(data) }] })

server.registerTool('list_buildings', {
  description: 'Izpiše stavbe in vloge prijavljenega računa MCP. Uporabi ID stavbe za seznam obvestil.',
  inputSchema: z.strictObject({}),
  annotations: { readOnlyHint: true },
}, async () => {
  const me = await api('/api/me')
  return result(me.memberships.map(({ building, role }) => ({ ...building, role })))
})

server.registerTool('list_announcements', {
  description: 'Prebere obvestila v izbrani stavbi. API uporabi pravice računa MCP. Najemnik lahko izbere samo neprebrana.',
  inputSchema: z.strictObject({
    buildingId: z.int().positive().describe('ID stavbe iz list_buildings.'),
    unreadOnly: z.boolean().optional().describe('Če je true, vrne samo obvestila z read_at = null.'),
  }),
  annotations: { readOnlyHint: true },
}, async ({ buildingId, unreadOnly }) => {
  const announcements = await api(`/api/buildings/${buildingId}/announcements`)
  return result(unreadOnly ? announcements.filter(({ read_at }) => read_at === null) : announcements)
})

server.registerTool('confirm_announcement_read', {
  description: 'Na zahtevo uporabnika potrdi branje izbranega obvestila za račun MCP z vlogo najemnika. Vrne obvestilo s časom potrditve.',
  inputSchema: z.strictObject({
    announcementId: z.int().positive().describe('ID obvestila iz list_announcements.'),
  }),
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
}, async ({ announcementId }) => result(await api(`/api/announcements/${announcementId}/read`, 'POST')))

server.registerResource('announcement-model', 'blockboard://models/announcements', {
  description: 'Podatkovni model obvestil, pravila vidnosti in pomen polja read_at.',
  mimeType: 'text/markdown',
}, async (uri) => ({
  contents: [{
    uri: uri.href,
    mimeType: 'text/markdown',
    text: await readFile(new URL('./announcement-model.md', import.meta.url), 'utf8'),
  }],
}))

await server.connect(new StdioServerTransport())
