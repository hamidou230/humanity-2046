/**
 * Temporary exhibition « Inventions nées du hasard » (cahier des charges §6.1):
 * outside the six halls, lighter in tone, about accidental discoveries and
 * passionate inventors, within the museum's period (2006–2046).
 * Same model as the artifacts (EF-08). Texts live in the i18n dictionaries
 * under `exhibition.items.<id>`: name, date, team, accident, story, impact.
 * `type`: 'historical' / 'verifiable' (with a source) or 'fiction'
 * ("Projection imaginée": never presented as real, no source).
 * `art`: key of the animated illustration (components/exhibition/ExhibitArt.jsx).
 */
const exhibit = (id, year, type, accent, art, source = null) => ({ id, year, type, accent, art, source })
const src = (label, url) => ({ label, url })

export const EXHIBITS = [
  exhibit('twitter', 2006, 'historical', '#4cc9ff', 'message', src('Computer History Museum — This Day in History: March 21 (2006)', 'https://www.computerhistory.org/tdih/march/21/')),
  exhibit('voorwerp', 2007, 'historical', '#5df2b0', 'galaxy', src('NASA — Hubble Zooms in on a Space Oddity (Hanny’s Voorwerp)', 'https://science.nasa.gov/missions/hubble/hubble-zooms-in-on-a-space-oddity')),
  exhibit('frb', 2007, 'historical', '#b58cff', 'radio', src('Lorimer et al., « A bright millisecond radio burst of extragalactic origin », arXiv:0709.4301', 'https://arxiv.org/abs/0709.4301')),
  exhibit('instagram', 2010, 'historical', '#ff7eb6', 'photo', src('TechCrunch — « Instagram » (20 September 2010)', 'https://techcrunch.com/2010/09/20/instagram/')),
  exhibit('slack', 2013, 'historical', '#f5b26b', 'game', src('TechCrunch — « The Slack origin story » (2019)', 'https://techcrunch.com/2019/05/30/the-slack-origin-story')),
  exhibit('petase', 2018, 'historical', '#2ee6ff', 'enzyme', src('EurekAlert! — Engineering a plastic-eating enzyme (University of Portsmouth / NREL, 2018)', 'https://www.eurekalert.org/news-releases/795864')),
  exhibit('lepine', 1901, 'verifiable', '#e9b949', 'medal', src('Wikipédia — Concours Lépine', 'https://fr.wikipedia.org/wiki/Concours_L%C3%A9pine')),
  exhibit('moonalgae', 2036, 'fiction', '#7dffb3', 'moon'),
  exhibit('whales', 2046, 'fiction', '#7aa7ff', 'whale'),
]

export const findExhibit = (id) => EXHIBITS.find((item) => item.id === id) ?? null
