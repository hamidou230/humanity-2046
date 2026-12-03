/**
 * Exhibited objects, per hall (EF-08, cahier des charges §9.3 / §9.4).
 * Texts live in the i18n dictionaries under `artifacts.<id>`:
 *   name, date, team, description, problem, impact, before, after
 * `type`: 'historical' (documented, with a source) or 'fiction'
 * ("Projection imaginée": never presented as real, no source).
 * `model`: key of the 3D model in scenes/artifacts/models.js.
 * Sources: the links listed in the cahier des charges §9.3.
 */
const historical = (id, year, model, label, url) => ({ id, type: 'historical', year, model, source: { label, url } })
const fiction = (id, year, model) => ({ id, type: 'fiction', year, model, source: null })

export const ARTIFACTS = {
  ai: [
    historical('alphago', 2016, 'goBoard', 'Google — « AlphaGo’s ultimate challenge »', 'https://blog.google/technology/ai/alphagos-ultimate-challenge/'),
    historical('transformer', 2017, 'attention', 'Vaswani et al., « Attention Is All You Need », arXiv:1706.03762', 'https://arxiv.org/abs/1706.03762'),
    historical('chatgpt', 2022, 'chat', 'TechCrunch — « ChatGPT launched three years ago today »', 'https://techcrunch.com/2025/11/30/chatgpt-launched-three-years-ago-today'),
    fiction('babel', 2038, 'babel'),
  ],
  space: [
    historical('curiosity', 2012, 'rover', 'NASA JPL — Mars Science Laboratory / Curiosity', 'https://www.jpl.nasa.gov/missions/mars-science-laboratory-curiosity-rover-msl/'),
    historical('blackhole', 2019, 'blackHole', 'ESO — eso1907, first image of a black hole', 'https://www.eso.org/public/news/eso1907/'),
    {
      ...historical('webb', 2021, 'webb', 'NASA — Webb launch (25/12/2021)', 'https://science.nasa.gov/missions/webb/nasas-webb-telescope-launches-to-see-first-galaxies-distant-worlds'),
      extraSource: { label: 'NASA — Webb’s first images (12/07/2022)', url: 'https://nasa.gov/news-release/nasa-reveals-webb-telescopes-first-images-of-unseen-universe' },
    },
    fiction('selene', 2042, 'selene'),
  ],
  green: [
    historical('oceancleanup', 2013, 'oceanCleanup', 'The Ocean Cleanup — About', 'https://www.theoceancleanup.com/about/'),
    historical('parisagreement', 2015, 'paris', 'CCNUCC — L’Accord de Paris', 'https://unfccc.int/fr/node/13935'),
    historical('hywind', 2017, 'hywind', 'Equinor — World’s first floating wind farm started production', 'https://www.equinor.com/news/archive/worlds-first-floating-wind-farm-started-production'),
    fiction('sylva', 2034, 'sylva'),
  ],
  medical: [
    historical('crispr', 2012, 'crispr', 'Nobel Prize — Chemistry 2020 press release', 'https://www.nobelprize.org/prizes/chemistry/2020/press-release/?stream=top'),
    historical('mrna', 2020, 'mrna', 'FDA — First COVID-19 vaccine Emergency Use Authorization', 'https://www.fda.gov/news-events/press-announcements/fda-takes-key-action-fight-against-covid-19-issuing-emergency-use-authorization-first-covid-19'),
    historical('rtss', 2021, 'malaria', 'WHO — WHO recommends groundbreaking malaria vaccine', 'https://www.who.int/news/item/06-10-2021-who-recommends-groundbreaking-malaria-vaccine-for-children-at-risk'),
    fiction('asclepios', 2036, 'asclepios'),
  ],
  robotics: [
    historical('kiva', 2012, 'kiva', 'IEEE Spectrum — Amazon acquires Kiva Systems for $775 million', 'https://spectrum.ieee.org/amazon-acquires-kiva-systems-for-775-million'),
    historical('atlas', 2013, 'atlas', 'DARPA — Atlas robot debut', 'https://darpa.mil/about/innovation-timeline/atlas-robot-debut'),
    historical('waymo', 2020, 'waymo', 'Waymo — Fully driverless service opening in Phoenix', 'https://waymo.com/blog/2020/10/waymo-is-opening-its-fully-driverless-service-in-phoenix/'),
    fiction('ruche', 2037, 'swarm'),
  ],
  civilization: [
    historical('iphone', 2007, 'phone', 'Apple Newsroom — Apple Reinvents the Phone with iPhone', 'https://apple.com/newsroom/2007/01/09Apple-Reinvents-the-Phone-with-iPhone/'),
    historical('fiveg', 2019, 'antenna', 'Ericsson — Commercial 5G in the US and South Korea', 'https://www.ericsson.com/en/news/2019/4/commercial-5g-in-us-and-south-korea'),
    historical('starlink', 2019, 'starlink', 'Spaceflight Now — SpaceX’s first 60 Starlink satellites deployed', 'https://spaceflightnow.com/2019/05/24/spacexs-first-60-starlink-broadband-satellites-deployed/'),
    fiction('helios', 2046, 'helios'),
  ],
}

export function artifactsOf(hallId) {
  return ARTIFACTS[hallId] ?? []
}

/** An artifact from any hall, with the hall it belongs to (used by the Time Machine). */
export function findArtifact(id) {
  for (const [hallId, list] of Object.entries(ARTIFACTS)) {
    const artifact = list.find((a) => a.id === id)
    if (artifact) return { artifact, hallId }
  }
  return null
}
