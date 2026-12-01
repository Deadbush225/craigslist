import { useAppStore } from '../stores/useAppStore'
import type { Listing, Review } from '../types/models'
import { synthesizeReviews } from '../data/reviewBank'

export type PublicProfile = {
  id: number
  userId?: number
  providerId?: number
  name: string
  avatar: string
  coverImage: string
  roleLabel: string
  city: string
  bio: string
  memberSince: string
  verified: boolean
  rating: number | null
  reviews: number
  completedJobs: number | null
  responseTime: string
  specialties: string[]
  credentials: string[]
  listings: Listing[]
  hasServiceListings: boolean
  coverageAreas: string[]
  phone: string | null
  showApproximateLocation: boolean
  reviewList: Review[]
}

export function usePublicProfile() {
  const store = useAppStore()

  function resolveProfileById(rawId?: number): PublicProfile | undefined {
    const id = rawId && !Number.isNaN(rawId) ? rawId : store.state.providers[0]?.id
    if (!id) return undefined

    const userById = store.state.users.find((u) => u.id === id)
    const provider = userById?.providerId
      ? store.getProviderById(userById.providerId)
      : store.getProviderById(id)
    const user =
      userById ??
      (provider ? store.state.users.find((u) => u.providerId === provider.id) : undefined)

    if (!user && !provider) return undefined

    const listings = store.activeListings.value.filter(
      (item) =>
        (provider !== undefined && item.providerId === provider.id) ||
        (user !== undefined && item.ownerId === user.id),
    )

    const profileId = provider?.id ?? user!.id

    const listingCover =
      listings.find((item) => item.gallery?.length)?.gallery?.[0] ??
      listings[0]?.image ??
      ''

    const fallbackPool = store.state.listings.map((item) => item.image).filter(Boolean)
    const mockFallbackCover = fallbackPool.length
      ? fallbackPool[profileId % fallbackPool.length]!
      : ''

    const coverImage =
      user?.coverImage || provider?.coverImage || listingCover || mockFallbackCover

    const hasServiceListings = listings.some(
      (item) => item.category === 'Services' || item.category === 'Gigs',
    )

    const listingCredentials = [...new Set(listings.flatMap((item) => item.credentials))]
    const credentials =
      listingCredentials.length > 0
        ? listingCredentials.slice(0, 6)
        : provider?.verified
          ? ['Identity Verified', 'Background Checked']
          : []

    const listingSubcategories = [...new Set(listings.map((item) => item.subcategory))]
    const specialties =
      provider?.specialties?.length
        ? provider.specialties
        : listingSubcategories.slice(0, 6)

    const ratedListings = listings.filter((item) => item.reviews > 0)
    const derivedReviews = ratedListings.reduce((sum, item) => sum + item.reviews, 0)
    const derivedRating =
      derivedReviews > 0
        ? ratedListings.reduce((sum, item) => sum + item.rating * item.reviews, 0) /
          derivedReviews
        : null

    const city = user?.city || provider?.city || listings[0]?.location || 'Metro Manila'
    const coverageAreas = hasServiceListings
      ? [...new Set([city, ...listings.map((item) => item.location)])].slice(0, 6)
      : []

    const roleLabel =
      provider?.role ||
      (hasServiceListings
        ? 'Service Provider'
        : listings.length > 0
          ? 'Community Seller'
          : user?.role === 'provider'
            ? 'Provider'
            : 'Member')

    const resolvedRating = provider ? provider.rating : derivedRating
    const resolvedReviewCount = provider ? provider.reviews : derivedReviews
    const contexts = listings.map((item) => item.title)

    const reviewList =
      provider?.reviewList?.length
        ? provider.reviewList
        : synthesizeReviews({
            seedId: provider?.id ?? user!.id,
            targetRating: resolvedRating,
            totalReviews: resolvedReviewCount,
            hasServiceListings,
            primaryCity: city,
            contexts: contexts.length > 0 ? contexts : [roleLabel],
          })

    return {
      id: provider?.id ?? user!.id,
      userId: user?.id,
      providerId: provider?.id,
      coverImage,
      name: user?.name || provider!.name,
      avatar: user?.avatar || provider?.image || '',
      roleLabel,
      city,
      bio:
        user?.bio ||
        provider?.bio ||
        'Active Metro Manila community member. Reach out via in-app chat for questions or meetup details.',
      memberSince: provider?.memberSince ?? '2025',
      verified: Boolean(provider?.verified || listings.some((item) => item.verified)),
      rating: provider ? provider.rating : derivedRating,
      reviews: provider ? provider.reviews : derivedReviews,
      completedJobs: provider ? provider.completedJobs : null,
      responseTime: provider?.responseTime ?? 'Usually replies within a few hours',
      specialties,
      credentials,
      listings,
      hasServiceListings,
      coverageAreas,
      phone: user?.privacy.showPhone && user.phone ? user.phone : null,
      showApproximateLocation: user?.privacy.showApproximateLocation ?? true,
      reviewList,
    }
  }

  function resolveProfileForListing(listing?: Listing): PublicProfile | undefined {
    if (!listing) return undefined
    const targetId = listing.providerId ?? listing.ownerId
    return targetId ? resolveProfileById(targetId) : undefined
  }

  return {
    resolveProfileById,
    resolveProfileForListing,
  }
}