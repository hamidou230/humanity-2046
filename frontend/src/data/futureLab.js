/**
 * Future Lab (EF-11): the fields of an invention and their length limits.
 * Same limits as the server (backend/src/routes/inventions.js), which checks
 * them again with the filter of inappropriate words (§5.2).
 */
export const LAB_FIELDS = [
  { id: 'problem', min: 10, max: 280, multiline: true },
  { id: 'name', min: 3, max: 60, multiline: false },
  { id: 'description', min: 10, max: 400, multiline: true },
  { id: 'howItWorks', min: 10, max: 500, multiline: true },
  { id: 'author', min: 0, max: 24, multiline: false, optional: true },
]

export const emptyInvention = () => Object.fromEntries(LAB_FIELDS.map((field) => [field.id, '']))

const clean = (value) => value.replace(/[ \t]+/g, ' ').trim()

/** Field ids whose length is not valid yet. */
export function invalidFields(invention) {
  return LAB_FIELDS.filter((field) => {
    // Same unit as the server (string length).
    const length = clean(invention[field.id] ?? '').length
    return length < field.min || length > field.max
  }).map((field) => field.id)
}

/** The invention as sent to the API (trimmed, empty nickname left out). */
export function toPayload(invention) {
  const payload = Object.fromEntries(LAB_FIELDS.map((field) => [field.id, clean(invention[field.id] ?? '')]))
  if (!payload.author) delete payload.author
  return payload
}
