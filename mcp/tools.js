import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { fileURLToPath } from 'node:url'
import { atlas, catalogURL } from '../src/comparison.js'
import { loadCatalog } from './catalog.js'
import { compare } from './select.js'
import { additions, stageReference } from './additions.js'

const context = z.string().trim().min(1).max(250)
const inputSchema = z.strictObject({
  meaning: context.describe(
    'What is measured, including the axis or use, e.g. pivot-to-tool reach, case footprint, nominal build space, mass or elapsed time.',
  ),
  subject: context
    .optional()
    .describe('Generic object class to exclude as its own reference. Omit project identifiers.'),
  subject_id: context
    .optional()
    .describe(
      'Optional public Atlas SUBJECT id. Use p1s or creator-5-pro with meaning to resolve case vs build axes directly.',
    ),
  value: z
    .number()
    .optional()
    .describe(
      'Single measured quantity. Give this OR dimensions, or omit both for an identified Atlas subject.',
    ),
  dimensions: z
    .array(z.number().positive())
    .min(2)
    .max(3)
    .optional()
    .describe('Physical width, depth and optional height in that order, as posed. Reach is one value.'),
  unit: context
    .optional()
    .describe(
      'Metric unit, required with numbers. Examples include mm, cm, m, g, kg, mL, L, ms, °, °C and N.',
    ),
  audience: context
    .optional()
    .describe('Who needs the explanation, e.g. children, athletes, electronics engineers.'),
  familiar_items: z
    .array(context)
    .max(20)
    .optional()
    .describe('Optional recognizable everyday objects. Ownership alone does not imply familiarity.'),
  orientation: context
    .optional()
    .describe('How it sits, e.g. upright or flat. Supply the dimensions in that orientation.'),
  pose: context.optional().describe('Pose for the measurement, e.g. extended or folded.'),
  personal: z.boolean().optional().describe('Set false to omit the operator-configured public profile.'),
  private: z
    .boolean()
    .optional()
    .describe(
      'Set true for sensitive measurements. The returned link omits subject numbers and lets the reader enter them locally.',
    ),
})
function response(result, isError = false) {
  return { isError, structuredContent: result, content: [{ type: 'text', text: JSON.stringify(result) }] }
}
export function createServer({
  profile,
  request,
  root = fileURLToPath(new URL('../', import.meta.url)),
} = {}) {
  const server = new McpServer(
    { name: 'metric-atlas', version: '1.0.0', websiteUrl: atlas },
    {
      instructions:
        'Use compare_measurement for scale questions. Derive the subject measurement from the project. Return the selected comparison, alignment and Atlas link. Never publish a subject as a reference.',
    },
  )
  const live = (fn) => async (args) => {
    let snapshot
    try {
      snapshot = await loadCatalog(request)
    } catch {
      return response(
        {
          status: 'lookup_failed',
          catalog: catalogURL,
          reason:
            'The live Atlas could not be read or validated. Retry the lookup before claiming a catalog gap. No changes made.',
        },
        true,
      )
    }
    try {
      const result = fn(args, snapshot)
      return response(
        result,
        ['lookup_failed', 'staging_failed', 'unknown_reference', 'authorization_required'].includes(
          result.status,
        ),
      )
    } catch {
      return response(
        {
          status: 'comparison_failed',
          reason:
            'Unable to interpret these measurements. Check the input and installed Atlas version. Do not infer a missing reference.',
        },
        true,
      )
    }
  }
  server.registerTool(
    'compare_measurement',
    {
      title: 'Compare a measurement with a familiar object in Metric Atlas',
      description:
        'Use for "How big is it?", how far, heavy, long, hot or fast. Read-only. Supply the subject, meaning and measured quantity with its unit or ordered dimensions. For example, use {"subject":"robot arm","meaning":"pivot-to-tool reach","value":300,"unit":"mm","pose":"extended"}. I search the live Atlas and any configured public profile, exclude subject variants, select a recognizable axis or quantity, and return reference.id, name, source, measurement, reason, signed differences (subject minus reference), ratios, alignment and a temporary same-scale link. No reference choice needed. For printers specify case on bench vs nominal build space. Never send private names, set private for sensitive values. Report lookup_failed separately from no_match. For a verified suggestion, offer stage_reference only with explicit permission. After publication rerun this call.',
      inputSchema,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    live((args, data) => compare(args, data, profile)),
  )
  server.registerTool(
    'stage_reference',
    {
      title: 'Prepare an approved, verified reference in the local Atlas checkout',
      description:
        'Separate write step only after explicit user approval of the suggested public reference. Recheck the live and local catalogs for duplicates. Only a preverified candidate ID is accepted. Edits local src/catalog.json without committing or publishing. Review and test, publish within authorization, then rerun compare_measurement after deployment. Never pass the subject or private project details.',
      inputSchema: z.strictObject({
        id: z.enum(additions.map((i) => i.id)),
        authorized: z.boolean().describe('True only after explicit permission for this candidate.'),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    live(({ id, authorized }, data) => stageReference(id, data.catalog, authorized, root)),
  )
  return server
}
