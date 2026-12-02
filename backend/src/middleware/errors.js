import { HttpError } from '../utils/HttpError.js'

/**
 * Centralised error handling (§8.4.5). Every error leaves the API in the same
 * JSON shape:  { "error": { "code": "...", "message": "...", "details"?: [...] } }
 * Unexpected errors are logged with their stack but the client only gets a
 * generic message — internals are never exposed.
 */

export function notFound(req, _res, next) {
  next(new HttpError(404, 'NOT_FOUND', `No route for ${req.method} ${req.path}`))
}

// Express recognises error handlers by their 4 arguments.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  // Body parser errors (invalid JSON, body too large) carry a status already.
  if (err.type === 'entity.parse.failed') err = new HttpError(400, 'INVALID_JSON', 'Malformed JSON body')
  if (err.type === 'entity.too.large') err = new HttpError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large')

  if (err instanceof HttpError) {
    if (err.status >= 500) req.log?.error({ err }, err.message)
    return res.status(err.status).json({
      error: { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) },
    })
  }

  req.log?.error({ err }, 'Unhandled error')
  return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' } })
}
