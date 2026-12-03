/**
 * Time Machine (EF-07): five stops, each with an event, an innovation, a
 * discovery and a transformation of society. Texts live in the i18n
 * dictionaries under `timeMachine.years.<year>`.
 * `type` follows the three content types of §9:
 *   - 2006 / 2016: 'historical' (documented, with a source);
 *   - 2026: 'verifiable' (today's world, with a source);
 *   - 2036 / 2046: 'fiction' ("Projection imaginée", never presented as real).
 * `artifact`: an object of the museum the card can open (its own fiche).
 * `scene`: palette of the 3D diorama for that year.
 */
export const KINDS = ['event', 'innovation', 'discovery', 'society']

const item = (type, source = null, artifact = null) => ({ type, source, artifact })
const src = (label, url) => ({ label, url })

export const YEARS = [
  {
    year: 2006,
    type: 'historical',
    accent: '#f5b26b',
    items: {
      event: item('historical', src('NASA Science — Pluto', 'https://science.nasa.gov/dwarf-planets/pluto/')),
      innovation: item(
        'historical',
        src('AWS — Announcing Amazon S3 (2006)', 'https://aws.amazon.com/about-aws/whats-new/2006/03/13/announcing-amazon-s3---simple-storage-service/'),
      ),
      discovery: item('historical', src('Nobel Prize — Medicine 2012 press release', 'https://www.nobelprize.org/prizes/medicine/2012/press-release/')),
      society: item('historical', src('Wikipédia — YouTube', 'https://fr.wikipedia.org/wiki/YouTube')),
    },
  },
  {
    year: 2016,
    type: 'historical',
    accent: '#7aa7ff',
    items: {
      event: item('historical', src('Nations unies — L’Accord de Paris', 'https://www.un.org/fr/climatechange/paris-agreement')),
      innovation: item('historical', src('Google — « AlphaGo’s ultimate challenge »', 'https://blog.google/technology/ai/alphagos-ultimate-challenge/'), 'alphago'),
      discovery: item('historical', src('LIGO Caltech — Gravitational waves detected (11 Feb 2016)', 'https://www.ligo.caltech.edu/news/ligo20160211')),
      society: item('historical', src('Wikipédia — Pokémon Go', 'https://fr.wikipedia.org/wiki/Pok%C3%A9mon_Go')),
    },
  },
  {
    year: 2026,
    type: 'verifiable',
    accent: '#2ee6ff',
    today: true,
    items: {
      event: item('verifiable', src('Commission européenne — Cadre réglementaire de l’IA', 'https://digital-strategy.ec.europa.eu/fr/policies/regulatory-framework-ai')),
      innovation: item('verifiable', src('Waymo — Fully driverless service opening in Phoenix', 'https://waymo.com/blog/2020/10/waymo-is-opening-its-fully-driverless-service-in-phoenix/'), 'waymo'),
      discovery: item('verifiable', src('Rubin Observatory — Legacy Survey of Space and Time', 'https://rubinobservatory.org/explore/how-rubin-works/lsst')),
      society: item('verifiable', src('UIT — Facts and Figures 2025 : Internet use', 'https://www.itu.int/itu-d/reports/statistics/2025/10/15/ff25-internet-use/')),
    },
  },
  {
    year: 2036,
    type: 'fiction',
    accent: '#5df2b0',
    items: {
      event: item('fiction'),
      innovation: item('fiction', null, 'asclepios'),
      discovery: item('fiction'),
      society: item('fiction'),
    },
  },
  {
    year: 2046,
    type: 'fiction',
    accent: '#b58cff',
    items: {
      event: item('fiction'),
      innovation: item('fiction', null, 'helios'),
      discovery: item('fiction'),
      society: item('fiction'),
    },
  },
]

export const findYear = (year) => YEARS.find((entry) => entry.year === year)
