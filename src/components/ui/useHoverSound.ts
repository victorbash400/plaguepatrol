import { useEffect } from 'react'
import tick from '../../../sounds/turning_pages-soft-ui-hover-tick-608625.mp3'

const controls = 'button, a[href], input:not([type="hidden"]), textarea, select, summary, [role="button"]'

export function useHoverSound(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return

    const player = new Audio(tick)
    player.preload = 'auto'
    player.volume = .35

    function hover(event: PointerEvent) {
      if (event.pointerType === 'touch' || !navigator.userActivation?.hasBeenActive) return
      if (!(event.target instanceof Element)) return

      const control = event.target.closest(controls)
      if (!control || control.closest(':disabled, [aria-disabled="true"], [inert]')) return
      if (event.relatedTarget instanceof Node && control.contains(event.relatedTarget)) return

      player.currentTime = 0
      void player.play().catch((error: unknown) => {
        if (error instanceof DOMException && (error.name === 'AbortError' || error.name === 'NotAllowedError')) return
        console.warn('Could not play the hover sound', error)
      })
    }

    document.addEventListener('pointerover', hover)
    return () => {
      document.removeEventListener('pointerover', hover)
      player.pause()
    }
  }, [enabled])
}
