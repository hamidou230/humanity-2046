import { Component } from 'react'

/**
 * Catches rendering errors (e.g. a WebGL context that cannot be created) and
 * shows `fallback` instead, so a 3D failure never breaks the whole museum.
 */
export class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error) {
    console.error('[HUMANITY 2046] scene error, switching to fallback:', error)
    this.props.onError?.(error)
  }

  render() {
    return this.state.error ? this.props.fallback : this.props.children
  }
}
