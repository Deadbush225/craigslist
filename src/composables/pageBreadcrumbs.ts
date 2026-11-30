import {
  inject,
  onBeforeUnmount,
  provide,
  ref,
  toValue,
  watch,
  type InjectionKey,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue'
import type { BreadcrumbItem } from '../components/Breadcrumbs.vue'

type PageBreadcrumbsContext = {
  items: Ref<BreadcrumbItem[]>
  owner: Ref<symbol | null>
}

export const pageBreadcrumbsKey: InjectionKey<PageBreadcrumbsContext> = Symbol('pageBreadcrumbs')

export function providePageBreadcrumbs() {
  const context: PageBreadcrumbsContext = {
    items: ref<BreadcrumbItem[]>([]),
    owner: ref<symbol | null>(null),
  }
  provide(pageBreadcrumbsKey, context)
}

export function usePageBreadcrumbs(items: MaybeRefOrGetter<BreadcrumbItem[]>) {
  const context = inject(pageBreadcrumbsKey)
  if (!context) {
    throw new Error('Page breadcrumbs require a provider.')
  }

  const owner = Symbol('pageBreadcrumbsOwner')
  watch(
    () => toValue(items),
    (value) => {
      context.items.value = value
      context.owner.value = owner
    },
    { immediate: true },
  )

  onBeforeUnmount(() => {
    window.requestAnimationFrame(() => {
      if (context.owner.value === owner) {
        context.items.value = []
        context.owner.value = null
      }
    })
  })
}