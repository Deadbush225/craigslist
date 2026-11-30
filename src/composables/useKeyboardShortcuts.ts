import { onBeforeUnmount, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore } from '../stores/useAppStore'

declare global {
  interface Window {
    __craigslistKeyboardShortcutsInstalled?: boolean
  }
}

function isTypingTarget(element: Element | null): boolean {
  return (
    element instanceof HTMLElement &&
    (['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName) ||
      element.isContentEditable ||
      element.getAttribute('contenteditable') === 'true')
  )
}

export function useKeyboardShortcuts(onToggleSidebar: () => void) {
  const route = useRoute()
  const router = useRouter()
  const store = useAppStore()

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      if (store.confirmState.open) store.resolveConfirm(false)
      window.dispatchEvent(new CustomEvent('app:escape'))
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur()
      }
      return
    }

    if (event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(document.activeElement)) {
      return
    }

    switch (event.key) {
      case '/': {
        event.preventDefault()
        document.querySelector<HTMLElement>('[data-shortcut-search]')?.focus()
        break
      }
      case '?':
        event.preventDefault()
        void router.push('/help#keyboard-shortcuts')
        break
      case '[':
        event.preventDefault()
        onToggleSidebar()
        break
      case 'n':
      case 'N':
        event.preventDefault()
        void router.push('/new-listing')
        break
      case 's':
      case 'S':
        if (route.name === 'listing-details') {
          event.preventDefault()
          window.dispatchEvent(new CustomEvent('app:listing-save'))
        }
        break
      case 'r':
      case 'R':
        if (route.name === 'services') {
          event.preventDefault()
          window.dispatchEvent(new CustomEvent('app:reset-filters'))
        }
        break
      case 'ArrowLeft':
      case 'ArrowRight':
        if (route.name === 'listing-details') {
          event.preventDefault()
          window.dispatchEvent(
            new CustomEvent('app:gallery-step', {
              detail: { step: event.key === 'ArrowLeft' ? -1 : 1 },
            }),
          )
        }
        break
    }
  }

  onMounted(() => {
    if (window.__craigslistKeyboardShortcutsInstalled) return
    window.__craigslistKeyboardShortcutsInstalled = true
    window.addEventListener('keydown', handleKeydown)
  })

  onBeforeUnmount(() => {
    if (!window.__craigslistKeyboardShortcutsInstalled) return
    window.removeEventListener('keydown', handleKeydown)
    window.__craigslistKeyboardShortcutsInstalled = false
  })
}
