/**
 * Exhibited objects, per hall (EF-08, cahier des charges §9.3 / §9.4).
 * Texts live in the i18n dictionaries under `artifacts.<id>`:
 *   name, date, team, description, problem, impact, before, after
 * `type`: 'historical' (documented, with a source) or 'fiction'
 * ("Projection imaginée": never presented as real, no source).
 * `model`: key of the 3D model in scenes/artifacts/models.js.
 */
export const ARTIFACTS = {
  ai: [
    {
      id: 'alphago',
      type: 'historical',
      year: 2016,
      model: 'goBoard',
      source: { label: 'Google DeepMind — AlphaGo', url: 'https://deepmind.google/research/breakthroughs/alphago/' },
    },
    {
      id: 'transformer',
      type: 'historical',
      year: 2017,
      model: 'attention',
      source: { label: 'Vaswani et al., « Attention Is All You Need », arXiv:1706.03762', url: 'https://arxiv.org/abs/1706.03762' },
    },
    {
      id: 'chatgpt',
      type: 'historical',
      year: 2022,
      model: 'chat',
      source: { label: 'OpenAI — Introducing ChatGPT (30/11/2022)', url: 'https://openai.com/index/chatgpt/' },
    },
    {
      id: 'babel',
      type: 'fiction',
      year: 2038,
      model: 'babel',
      source: null,
    },
  ],
}

export function artifactsOf(hallId) {
  return ARTIFACTS[hallId] ?? []
}
