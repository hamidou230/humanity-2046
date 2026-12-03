import { useEffect, useState } from 'react'

const MASK_URL = '/textures/earth-land-mask.png' // Natural Earth 1:110m land, public domain

/**
 * Builds the point cloud of a dotted holographic Earth: points evenly spread
 * on a sphere (Fibonacci lattice), kept where the land mask is white.
 * Returns { positions: Float32Array, seeds: Float32Array } or null while loading.
 */
export function useLandPoints(count, radius) {
  const [points, setPoints] = useState(null)

  useEffect(() => {
    let cancelled = false
    const image = new Image()
    image.src = MASK_URL
    image
      .decode()
      .then(() => {
        if (cancelled) return
        const canvas = document.createElement('canvas')
        canvas.width = image.width
        canvas.height = image.height
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        ctx.drawImage(image, 0, 0)
        const { data, width, height } = ctx.getImageData(0, 0, image.width, image.height)

        const positions = []
        const seeds = []
        const golden = Math.PI * (3 - Math.sqrt(5))
        for (let i = 0; i < count; i += 1) {
          const y = 1 - (i / (count - 1)) * 2
          const ring = Math.sqrt(1 - y * y)
          const theta = golden * i
          const x = Math.cos(theta) * ring
          const z = Math.sin(theta) * ring

          // Sphere point → longitude/latitude → mask pixel.
          const lon = Math.atan2(x, z) // −π..π
          const lat = Math.asin(y) // −π/2..π/2
          const px = Math.floor(((lon + Math.PI) / (2 * Math.PI)) * (width - 1))
          const py = Math.floor(((Math.PI / 2 - lat) / Math.PI) * (height - 1))
          if (data[(py * width + px) * 4] > 127) {
            positions.push(x * radius, y * radius, z * radius)
            seeds.push(Math.random())
          }
        }
        setPoints({ positions: new Float32Array(positions), seeds: new Float32Array(seeds) })
      })
      .catch(() => {
        // Mask unavailable: the globe still shows its atmosphere and grid.
        if (!cancelled) setPoints({ positions: new Float32Array(0), seeds: new Float32Array(0) })
      })
    return () => {
      cancelled = true
    }
  }, [count, radius])

  return points
}
