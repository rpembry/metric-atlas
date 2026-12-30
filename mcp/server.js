import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { parseArgs } from 'node:util'
import { createServer } from './tools.js'

const { values } = parseArgs({ options: { profile: { type: 'string' } } })
await createServer({ profile: values.profile }).connect(new StdioServerTransport())
