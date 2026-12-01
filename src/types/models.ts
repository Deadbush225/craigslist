export type CategoryName =
  | 'Services'
  | 'For Sale'
  | 'Housing'
  | 'Jobs'
  | 'Community'
  | 'Gigs'
  | 'Resumes'

export type ListingStatus = 'active' | 'paused' | 'draft' | 'archived'

export type Category = {
  name: CategoryName
  icon: string
  description: string
}

export type Listing = {
  id: number
  providerId?: number | null
  ownerId?: number | null
  title: string
  image: string
  gallery?: string[]
  price: string
  priceValue: number
  category: CategoryName
  subcategory: string
  location: string
  rating: number
  reviews: number
  description: string
  badge: string
  freeQuote: boolean
  credentials: string[]
  status: ListingStatus
  verified: boolean
  views: number
  createdAt: string
  updatedAt?: string
  specs?: Array<{ label: string; value: string }>
  reviewList?: Review[]
}

export type ListingDraft = {
  title: string
  category: CategoryName
  subcategory: string
  location: string
  priceValue: number | null
  priceUnit: 'flat' | '/h' | '/mo' | 'negotiable'
  description: string
  image: string
  freeQuote: boolean
  credentials: string[]
  savedAt: string | null
}

export type Provider = {
  id: number
  name: string
  role: string
  city: string
  rating: number
  reviews: number
  responseTime: string
  completedJobs: number
  price: string
  bio: string
  specialties: string[]
  image: string
  coverImage?: string
  verified: boolean
  memberSince: string
  reviewList?: Review[]
}

export type ReviewScope = 'service' | 'seller' | 'any'

export type ReviewCommentEntry = {
  rating: 1 | 2 | 3 | 4 | 5
  scope: ReviewScope
  text: string
}

export type Review = {
  id: number
  author: string
  city: string
  rating: 1 | 2 | 3 | 4 | 5
  dateLabel: string
  daysAgo: number
  context: string
  comment: string
  verifiedTransaction: boolean
  helpfulCount: number
}

export type ChatMessage = {
  id: number
  from: 'me' | 'them'
  senderId?: number
  text: string
  time: string
  automated?: boolean
}

export type Conversation = {
  id: number
  ownerId?: number
  name: string
  role: string
  image: string
  preview: string
  time: string
  unread: number
  category: CategoryName
  lastSenderId?: number
  contextTitle: string
  listingId?: number
  providerId?: number
  online: boolean
  blocked?: boolean
  thread: ChatMessage[]
}

export type UserAccount = {
  id: number
  name: string
  email: string
  password?: string
  phone: string
  city: string
  role: 'provider' | 'buyer'
  avatar: string
  coverImage?: string
  bio: string
  verified: boolean
  providerId?: number
  notifications: {
    messages: boolean
    listingAlerts: boolean
    safetyTips: boolean
  }
  privacy: {
    showPhone: boolean
    showApproximateLocation: boolean
  }
}

export type SafetyReport = {
  id: number
  targetType: 'listing' | 'conversation' | 'provider'
  targetId: number
  targetTitle: string
  reason: string
  details: string
  createdAt: string
}

export type SavedFilterPreset = {
  id: string
  label: string
  category: CategoryName | 'All'
  subcategory?: string
  location: string
  query?: string
  minPrice?: number | null
  maxPrice: number | null
  freeQuoteOnly: boolean
  verifiedOnly: boolean
  credentials?: string[]
  sortBy?: 'newest' | 'price-asc' | 'price-desc' | 'rating'
}

export type AccessibilityPreferences = {
  highContrast: boolean
  dyslexicFont: boolean
}

export type PersistedAppState = {
  version: number
  currentUserId: number | null
  users: UserAccount[]
  selectedCity: string
  accessibility: AccessibilityPreferences
  listings: Listing[]
  providers: Provider[]
  conversations: Conversation[]
  savedListingIds: number[]
  recentlyViewedIds: number[]
  recentSearches: string[]
  savedFilterPresets: SavedFilterPreset[]
  listingDraft: ListingDraft
  reports: SafetyReport[]
  lastSavedAt: string | null
}

export type ToastType = 'info' | 'success' | 'warning' | 'error'

export type ToastItem = {
  id: number
  message: string
  type: ToastType
  actionLabel?: string
  onAction?: () => void
}

export type ConfirmOptions = {
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  tone?: 'danger' | 'warning' | 'primary'
}