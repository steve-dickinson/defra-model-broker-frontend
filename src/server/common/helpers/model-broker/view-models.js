const CONTROL_PROFILE_DETAILS = {
  EXPERIMENTAL: {
    value: 'EXPERIMENTAL',
    text: 'Experimental',
    hint: {
      text: 'Development-only routes using synthetic or approved test data.'
    }
  },
  ENTERPRISE_EXTERNAL: {
    value: 'ENTERPRISE_EXTERNAL',
    text: 'Enterprise external',
    hint: { text: 'Approved enterprise APIs with contractual controls.' }
  },
  MANAGED_CLOUD: {
    value: 'MANAGED_CLOUD',
    text: 'Managed cloud',
    hint: {
      text: 'Approved cloud deployments with defined technical controls.'
    }
  },
  DEFRA_CONTROLLED: {
    value: 'DEFRA_CONTROLLED',
    text: 'Defra controlled',
    hint: {
      text: 'Assured Defra-operated runtime and controlled model artefacts.'
    }
  }
}

export const controlProfiles = Object.values(CONTROL_PROFILE_DETAILS)

export const dataClassifications = [
  {
    value: 'OFFICIAL',
    text: 'OFFICIAL',
    hint: { text: 'Use only information approved for this prototype.' }
  },
  {
    value: 'OFFICIAL-SENSITIVE',
    text: 'OFFICIAL-SENSITIVE (synthetic policy test only)',
    hint: {
      text: 'Do not enter real OFFICIAL-SENSITIVE data. Only explicitly eligible deployments can be selected.'
    }
  }
]

export function controlProfileLabel(value) {
  return CONTROL_PROFILE_DETAILS[value]?.text ?? value
}

export function decorateModels(models = []) {
  return models.map((model) => ({
    ...model,
    anchor: model.id.replaceAll('/', '-'),
    capabilityText:
      model.capabilities?.length > 0
        ? model.capabilities.join(', ')
        : 'Not specified',
    controlProfileLabels: (model.control_profiles ?? []).map(
      controlProfileLabel
    )
  }))
}

export function formatUsage(usage = {}) {
  const allocated = Number(usage.allocated_gbp ?? 0)
  const spent = Number(usage.spent_gbp ?? 0)
  const reserved = Number(usage.reserved_gbp ?? 0)
  const remaining = Number(usage.remaining_gbp ?? 0)

  return {
    ...usage,
    allocated,
    spent,
    reserved,
    remaining,
    percentageUsed:
      allocated > 0 ? Math.min(100, Math.round((spent / allocated) * 100)) : 0,
    byModel: (usage.by_model ?? []).map((row) => ({
      ...row,
      cost: Number(row.cost_gbp ?? 0),
      inputTokens: Number(row.input_tokens ?? 0),
      outputTokens: Number(row.output_tokens ?? 0),
      requests: Number(row.requests ?? 0),
      requestsText: Number(row.requests ?? 0).toLocaleString('en-GB'),
      inputTokensText: Number(row.input_tokens ?? 0).toLocaleString('en-GB'),
      outputTokensText: Number(row.output_tokens ?? 0).toLocaleString('en-GB')
    }))
  }
}
