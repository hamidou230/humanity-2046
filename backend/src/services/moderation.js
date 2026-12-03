/**
 * Moderation of visitor texts (cahier des charges §5.2): length limits are
 * checked by the validation schemas; this module is the simple filter of
 * inappropriate words, in French, English and Arabic. It is deliberately
 * basic (a word list): the « Signaler » button and the automatic hiding after
 * 3 reports complete it. Words that also have an ordinary meaning are left
 * out on purpose (« retard » = delay, « bite » in English, « كلب » = dog…),
 * so that real inventions are never refused.
 */
const WORDS = [
  // French
  'connard', 'connasse', 'conne', 'salope', 'salaud', 'pute', 'putain', 'encule', 'enculer', 'merde', 'batard', 'couille', 'nique', 'niquer', 'ntm', 'pd', 'tapette', 'negro', 'bougnoule', 'youpin',
  // English
  'fuck', 'fucking', 'fucker', 'shit', 'bitch', 'asshole', 'bastard', 'cunt', 'whore', 'slut', 'nigger', 'nigga', 'faggot',
  // Arabic
  'شرموطة', 'شرموط', 'قحبة', 'عاهرة', 'زبي', 'كس', 'منيوك', 'خول',
]

// Lower case, no accents, common letter swaps (0→o, 1→i, 3→e, 4→a, 5→s, @→a, $→s).
export function normalize(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[0134@5$]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', '@': 'a', 5: 's', $: 's' })[c])
}

// Whole words only, with the plural forms (-s, -es, -x): « connards » is caught, « constitution » is not.
const PATTERN = new RegExp(`(^|[^\\p{L}])(${WORDS.map(normalize).join('|')})(?:e?s|x)?(?=$|[^\\p{L}])`, 'u')

/** True if the text contains a word of the list (as a whole word, singular or plural). */
export function hasInappropriateWords(text) {
  return PATTERN.test(normalize(text))
}
