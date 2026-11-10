import { useEffect, useRef } from 'react'
import styles from './BattleStreams.module.css'

const streams = [
  { id: 'flame-landscape', x: 2, y: 23, width: 29, height: 48, dx: 56, dy: -118, scale: 82, duration: 7.6, seed: 4 },
  { id: 'plasma-landscape', x: 61, y: 21, width: 31, height: 46, dx: -79, dy: -118, scale: 88, duration: 8.8, seed: 9 },
  { id: 'flame-portrait', x: -15, y: 43, width: 49, height: 44, dx: -48, dy: -106, scale: 52, duration: 7.6, seed: 4 },
  { id: 'plasma-portrait', x: 65, y: 43, width: 50, height: 44, dx: 48, dy: -110, scale: 52, duration: 8.8, seed: 9 },
]

export function BattleStreams({ paused }: { paused: boolean }) {
  const definitions = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const svg = definitions.current
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    function syncMotion() {
      if (paused || preference.matches) svg?.pauseAnimations()
      else svg?.unpauseAnimations()
    }
    syncMotion()
    preference.addEventListener('change', syncMotion)
    return () => preference.removeEventListener('change', syncMotion)
  }, [paused])

  return (
    <>
      <svg className={styles.definitions} ref={definitions} width="0" height="0" aria-hidden="true">
        <defs>
          {streams.map(({ id, x, y, width, height, dx, dy, scale, duration, seed }) => (
            <filter key={id} id={id} x={x + '%'} y={y + '%'} width={width + '%'} height={height + '%'}
              colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency=".028 .035" numOctaves={2} seed={seed} result="texture" />
              {/* The two textures drift in the same direction. Each fades out before it wraps. */}
              {[0, 1].map((layer) => (
                <feOffset key={layer} in="texture" result={layer === 0 ? 'first' : 'second'}>
                  <animate attributeName="dx" from="0" to={dx} dur={duration + 's'}
                    begin={-duration * layer / 2 + 's'} repeatCount="indefinite" />
                  <animate attributeName="dy" from="0" to={dy} dur={duration + 's'}
                    begin={-duration * layer / 2 + 's'} repeatCount="indefinite" />
                </feOffset>
              ))}
              <feComposite in="first" in2="second" operator="arithmetic" k2={0} k3={1} result="flow">
                <animate attributeName="k2" values="0;1;0" dur={duration + 's'} repeatCount="indefinite"
                  calcMode="spline" keyTimes="0;.5;1" keySplines=".42 0 .58 1;.42 0 .58 1" />
                <animate attributeName="k3" values="1;0;1" dur={duration + 's'} repeatCount="indefinite"
                  calcMode="spline" keyTimes="0;.5;1" keySplines=".42 0 .58 1;.42 0 .58 1" />
              </feComposite>
              <feDisplacementMap in="SourceGraphic" in2="flow" scale={scale} xChannelSelector="R" yChannelSelector="G" />
            </filter>
          ))}
        </defs>
      </svg>
      <div className={styles.flame} />
      <div className={styles.plasma} />
    </>
  )
}
