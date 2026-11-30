import type { Directive, DirectiveBinding } from 'vue'

type RevealOptions = {
  delay?: number
}

type RevealElement = HTMLElement & {
  __revealObserver?: IntersectionObserver
}

function getDelay(binding: DirectiveBinding<RevealOptions | number | undefined>): number {
  const rawDelay =
    typeof binding.value === 'number' ? binding.value : binding.value?.delay ?? 0
  return Math.min(150, Math.max(0, rawDelay))
}

const vReveal: Directive<RevealElement, RevealOptions | number | undefined> = {
  mounted(element, binding) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      element.setAttribute('data-revealed', '')
      return
    }

    // Never hide elements already visible in the initial viewport
    if (element.getBoundingClientRect().top < window.innerHeight * 0.92) {
      element.setAttribute('data-revealed', '')
      return
    }

    const delay = getDelay(binding)
    element.style.opacity = '0'

    element.__revealObserver = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return

        element.__revealObserver?.disconnect()
        delete element.__revealObserver

        element.style.opacity = ''
        element.setAttribute('data-revealed', '')

        element.animate(
          [
            { opacity: 0, transform: 'translateY(8px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          {
            duration: 220,
            delay,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'backwards',
          },
        )
      },
      { threshold: 0.02, rootMargin: '0px 0px -12px 0px' },
    )

    element.__revealObserver.observe(element)
  },
  unmounted(element) {
    element.__revealObserver?.disconnect()
    delete element.__revealObserver
  },
}

declare module 'vue' {
  interface GlobalDirectives {
    vReveal: typeof vReveal
  }
}

export default vReveal