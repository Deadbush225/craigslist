import {
  computed,
  inject,
  provide,
  ref,
  watch,
  type ComputedRef,
  type InjectionKey,
  type Ref,
} from 'vue'
import { useRoute, useRouter, type RouteLocationNormalizedLoaded } from 'vue-router'

export type StackEntry = {
  key: string
  fullPath: string
  label: string
}

export type NavigationStackContext = {
  stack: Ref<StackEntry[]>
  canGoBack: ComputedRef<boolean>
  previousEntry: ComputedRef<StackEntry | null>
  goBack: () => void
  setEntryFullPath: (key: string, fullPath: string) => void
}

export const navigationStackKey: InjectionKey<NavigationStackContext> = Symbol('navigationStack')

const ROOT_PATHS = new Set(['/', '/services', '/dashboard', '/settings', '/help', '/login'])

function isRootRoute(route: RouteLocationNormalizedLoaded): boolean {
  if (ROOT_PATHS.has(route.path)) return true
  if (route.path === '/messaging' && !route.query.listing && !route.query.provider) {
    return true
  }
  return false
}

function labelForRoute(route: RouteLocationNormalizedLoaded): string {
  switch (route.name) {
    case 'home':
      return 'Home'
    case 'services':
      return 'Browse'
    case 'listing-details':
      return 'Listing'
    case 'provider':
      return 'Profile'
    case 'dashboard':
      return 'Dashboard'
    case 'messaging':
      return 'Messages'
    case 'new-listing':
      return 'Post an Ad'
    case 'edit-listing':
      return 'Edit Listing'
    case 'settings':
      return 'Settings'
    case 'help':
      return 'Help & Safety'
    default:
      return typeof route.meta.title === 'string' ? route.meta.title : 'Back'
  }
}

export function provideNavigationStack() {
  const route = useRoute()
  const router = useRouter()

  const stack = ref<StackEntry[]>([])
  let poppingTargetIndex: number | null = null
  let lastServicesFullPath = '/services'

  function setEntryFullPath(key: string, fullPath: string) {
    if (key === '/services') {
      lastServicesFullPath = fullPath
    }
    const idx = stack.value.findIndex((item) => item.key === key)
    if (idx >= 0) {
      stack.value[idx] = { ...stack.value[idx]!, fullPath }
    }
  }

  watch(
    () => route.fullPath,
    () => {
      const key = route.path
      if (key === '/services') {
        lastServicesFullPath = route.fullPath
      }

      const entry: StackEntry = {
        key,
        fullPath: route.fullPath,
        label: labelForRoute(route),
      }

      if (poppingTargetIndex !== null) {
        const targetIdx = poppingTargetIndex
        poppingTargetIndex = null
        stack.value = stack.value.slice(0, targetIdx + 1)
        if (stack.value[targetIdx]) {
          stack.value[targetIdx] = entry
        }
        return
      }

      const top = stack.value[stack.value.length - 1]
      if (top && top.key === key) {
        stack.value[stack.value.length - 1] = entry
        return
      }

      if (isRootRoute(route)) {
        stack.value = [entry]
        return
      }

      if (stack.value.length === 0) {
        stack.value = [{ key: '/services', fullPath: lastServicesFullPath, label: 'Browse' }, entry]
        return
      }

      const existingIndex = stack.value.findIndex((item) => item.key === key)
      if (existingIndex >= 0) {
        stack.value = [...stack.value.slice(0, existingIndex), entry]
        return
      }

      stack.value = [...stack.value, entry]
    },
    { immediate: true },
  )

  const canGoBack = computed(() => stack.value.length > 1)

  const previousEntry = computed<StackEntry | null>(() =>
    stack.value.length > 1 ? stack.value[stack.value.length - 2]! : null,
  )

  function goBack() {
    const target = previousEntry.value
    if (!target) {
      router.push(lastServicesFullPath)
      return
    }
    poppingTargetIndex = stack.value.length - 2
    router.push(target.fullPath)
  }

  const context: NavigationStackContext = {
    stack,
    canGoBack,
    previousEntry,
    goBack,
    setEntryFullPath,
  }

  provide(navigationStackKey, context)
  return context
}

export function useNavigationStack() {
  const context = inject(navigationStackKey)
  if (!context) {
    throw new Error('useNavigationStack requires provideNavigationStack() in an ancestor.')
  }
  return context
}