// Read-only live smoke test from an unrelated working directory.
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
import { atlas } from '../src/comparison.js'
const client = new Client({ name: 'atlas-live-check', version: '1.0.0' })
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [fileURLToPath(new URL('../mcp/server.js', import.meta.url))],
  cwd: tmpdir(),
})
async function query(input) {
  const reply = await client.callTool({ name: 'compare_measurement', arguments: input })
  const result = reply.structuredContent
  assert(!reply.isError, reply.content[0].text)
  console.log(input.meaning, result?.status, result?.link || result?.suggestion?.name || result?.reason)
  return result
}
try {
  await client.connect(transport)
  const { tools } = await client.listTools()
  assert.ok(tools.some((t) => t.name === 'compare_measurement' && t.annotations.readOnlyHint))
  assert.ok(tools.some((t) => t.name === 'stage_reference' && !t.annotations.readOnlyHint))
  for (const [args, values] of [
    [
      { subject: 'robot arm', meaning: 'pivot-to-tool reach', value: 300, unit: 'mm', pose: 'extended' },
      [300],
    ],
    [{ subject_id: 'p1s', meaning: 'case on the bench' }, [389, 389, 458]],
    [{ subject_id: 'p1s', meaning: 'usable print space' }, [256, 256, 256]],
    [{ meaning: 'elapsed time', value: 16, unit: 'ms' }, [16]],
  ]) {
    const r = await query(args)
    assert.equal(r.status, 'match')
    assert.deepEqual(r.subject.values, values)
    assert.ok(r.link.startsWith(atlas + '#scale?'))
    assert.ok(r.reference.source.title)
    assert.equal(r.differences.length, values.length)
  }
  const span = await query({ subject: 'temporary span', meaning: 'length', value: 48, unit: 'm' })
  assert.ok(['no_match', 'match'].includes(span.status))
  if (span.status === 'no_match') assert.ok(span.suggestion?.source.url)
} finally {
  await client.close()
}
