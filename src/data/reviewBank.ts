import type { Review, ReviewCommentEntry, ReviewScope } from '../types/models'

export const REVIEW_COMMENT_BANK: ReviewCommentEntry[] = [
  // 5-Star: Service (15)
  { rating: 5, scope: 'service', text: 'Arrived right on schedule, explained the scope clearly before starting, and matched the quoted rate in chat with no surprise add-ons.' },
  { rating: 5, scope: 'service', text: 'Very tidy work and responsive in messages. Brought proper tools and cleaned up completely after finishing.' },
  { rating: 5, scope: 'service', text: 'Easy condo work-permit coordination and clean finish. Would definitely book again for future upkeep.' },
  { rating: 5, scope: 'service', text: 'Diagnosed the root problem in minutes instead of pushing unnecessary replacement parts. Honest and thorough.' },
  { rating: 5, scope: 'service', text: 'Showed credentials upfront and gave an itemized breakdown before touching anything. Smooth experience from start to finish.' },
  { rating: 5, scope: 'service', text: 'Fast turnaround without cutting corners. Double-checked everything with me before packing up.' },
  { rating: 5, scope: 'service', text: 'Walked me through preventive care tips after completing the job. Worth every peso.' },
  { rating: 5, scope: 'service', text: 'Accommodated a weekend slot on short notice and delivered better results than expected.' },
  { rating: 5, scope: 'service', text: 'Clear communication from initial quote to final inspection. Zero hidden fees.' },
  { rating: 5, scope: 'service', text: 'Respectful of our home, wore shoe covers, and tested every fixture twice before leaving.' },
  { rating: 5, scope: 'service', text: 'Fixed a stubborn issue two previous technicians missed. Reliable and well-equipped.' },
  { rating: 5, scope: 'service', text: 'Sent progress photos while working since I was at the office. Super trustworthy.' },
  { rating: 5, scope: 'service', text: 'Pricing was transparent and fair for Metro Manila rates. Work still holds up great weeks later.' },
  { rating: 5, scope: 'service', text: 'Polite, punctual, and efficient. Finished ahead of the estimated window with zero mess left behind.' },
  { rating: 5, scope: 'service', text: 'Provided a written warranty note and answered my follow-up question right away in chat.' },

  // 5-Star: Seller (15)
  { rating: 5, scope: 'seller', text: 'Item matched the listing photos and description completely. Smooth mall meetup and very patient while I inspected everything.' },
  { rating: 5, scope: 'seller', text: 'Quick replies in chat and transparent about minor wear before we met. Hassle-free transaction.' },
  { rating: 5, scope: 'seller', text: 'Original receipt and accessories were all intact as promised. Tested everything on the spot without being rushed.' },
  { rating: 5, scope: 'seller', text: 'Item was cleaner in person than in the photos. Easy to coordinate pickup near the MRT.' },
  { rating: 5, scope: 'seller', text: 'Fairly priced and zero pressure during inspection. One of the smoothest local deals I have had.' },
  { rating: 5, scope: 'seller', text: 'Reserved the item for me until after work and met right on time at the café lobby.' },
  { rating: 5, scope: 'seller', text: 'Packed the unit neatly with bubble wrap and extra cables. Very thoughtful seller.' },
  { rating: 5, scope: 'seller', text: 'Answered all my spec questions accurately and sent extra close-up photos before we finalized.' },
  { rating: 5, scope: 'seller', text: 'Great value for the condition. Everything worked right out of the box when I got home.' },
  { rating: 5, scope: 'seller', text: 'Super accommodating with the meetup spot and allowed a full check before GCash transfer.' },
  { rating: 5, scope: 'seller', text: 'Straightforward negotiation and honest listing details. Would gladly transact again.' },
  { rating: 5, scope: 'seller', text: 'Listing specs were spot-on down to the battery health and serial check. Zero surprises.' },
  { rating: 5, scope: 'seller', text: 'Showed up early at the agreed mall entrance and threw in a spare case for free.' },
  { rating: 5, scope: 'seller', text: 'No fluff, no bait-and-switch pricing. Exactly what local classifieds should feel like.' },
  { rating: 5, scope: 'seller', text: 'Kept all terms documented in chat and honored the agreed price even when another buyer messaged.' },

  // 5-Star: Any (15)
  { rating: 5, scope: 'any', text: 'Fast replies, clear expectations, and zero friction from first message to completion.' },
  { rating: 5, scope: 'any', text: 'Very professional and easy to deal with. Highly recommended for anyone in NCR.' },
  { rating: 5, scope: 'any', text: 'Everything agreed upon in chat was honored to the letter. Five stars.' },
  { rating: 5, scope: 'any', text: 'Super courteous and punctual. Made the whole process stress-free.' },
  { rating: 5, scope: 'any', text: 'Reliable, transparent, and quick to respond. Would transact with them again without hesitation.' },
  { rating: 5, scope: 'any', text: 'Kept me updated on travel time and arrived exactly when promised.' },
  { rating: 5, scope: 'any', text: 'Refreshing to deal with someone who communicates clearly and respects your time.' },
  { rating: 5, scope: 'any', text: 'Accurate listing details and smooth coordination from start to finish.' },
  { rating: 5, scope: 'any', text: 'Trustworthy member of the community. No last-minute changes or hidden terms.' },
  { rating: 5, scope: 'any', text: 'Friendly, organized, and straightforward. Easily a 5/5 experience.' },
  { rating: 5, scope: 'any', text: 'Confirmed all details the night before so there were zero hiccups on the day itself.' },
  { rating: 5, scope: 'any', text: 'Honest pricing and great attitude throughout the entire conversation.' },
  { rating: 5, scope: 'any', text: 'Exceeded expectations in both responsiveness and follow-through.' },
  { rating: 5, scope: 'any', text: 'Smooth, safe, and transparent transaction. Glad I found this listing here.' },
  { rating: 5, scope: 'any', text: 'Professional from the very first inquiry to final wrap-up.' },

  // 4-Star: Service (8)
  { rating: 4, scope: 'service', text: 'Solid workmanship and fair pricing. Had to move our slot by 30 minutes due to traffic, but communicated early in chat.' },
  { rating: 4, scope: 'service', text: 'Good attention to detail and clean execution. Took slightly longer than quoted, though the final output was great.' },
  { rating: 4, scope: 'service', text: 'Did a reliable job and honored the original labor rate. Needed a quick follow-up trip for a spare fitting.' },
  { rating: 4, scope: 'service', text: 'Very capable and polite. Scheduling took a couple of messages to lock in, but work quality was strong.' },
  { rating: 4, scope: 'service', text: 'Happy with the repair overall. Would have loved a slightly earlier arrival window, otherwise smooth.' },
  { rating: 4, scope: 'service', text: 'Clear explanation of options and fair cost. Left a bit of dust near the corner, easy to wipe down.' },
  { rating: 4, scope: 'service', text: 'Skilled and patient with questions. Slightly pricey on materials, though labor was very reasonable.' },
  { rating: 4, scope: 'service', text: 'Solved the issue cleanly on the first visit. Reply times slowed down during midday, then picked right back up.' },

  // 4-Star: Seller (8)
  { rating: 4, scope: 'seller', text: 'Good communication and fair price. Pickup timing took a bit of back-and-forth, but everything went smoothly.' },
  { rating: 4, scope: 'seller', text: 'Item works great and matches the photos. One minor scuff was not mentioned, though the seller discounted it slightly.' },
  { rating: 4, scope: 'seller', text: 'Smooth meetup overall. Waited about 15 minutes at the mall lobby, but the item was in solid shape.' },
  { rating: 4, scope: 'seller', text: 'Accurate description and patient during testing. Box had a small tear, unit itself is spotless.' },
  { rating: 4, scope: 'seller', text: 'Fair deal and polite in person. Took a few hours to confirm the final meetup spot.' },
  { rating: 4, scope: 'seller', text: 'Everything functions properly and price was competitive. Needed to bring my own carry bag.' },
  { rating: 4, scope: 'seller', text: 'Honest about usage history and easy to negotiate with. Happy with the purchase.' },
  { rating: 4, scope: 'seller', text: 'Good condition for a secondhand find. Slightly firm on price, still reasonable.' },

  // 4-Star: Any (9)
  { rating: 4, scope: 'any', text: 'Positive experience overall. Minor delay in chat responses, but very reliable once scheduled.' },
  { rating: 4, scope: 'any', text: 'Pleasant to deal with and transparent about details. Would transact again.' },
  { rating: 4, scope: 'any', text: 'Smooth enough transaction with just a brief rescheduling due to rain.' },
  { rating: 4, scope: 'any', text: 'Everything turned out as expected. Communication could be a bit quicker during peak hours.' },
  { rating: 4, scope: 'any', text: 'Good value and respectful interaction. Minor timing hiccup, nothing major.' },
  { rating: 4, scope: 'any', text: 'Honest and straightforward. Took two days to finalize the schedule, then went without a hitch.' },
  { rating: 4, scope: 'any', text: 'Delivered on what was promised. Just needed one extra confirmation message before meeting.' },
  { rating: 4, scope: 'any', text: 'Dependable and polite throughout. Small delay on arrival, communicated beforehand.' },
  { rating: 4, scope: 'any', text: 'Solid overall experience and fair terms. Would recommend with minor timing buffer.' },

  // 3-Star: Service (5)
  { rating: 3, scope: 'service', text: 'Job was completed properly, though follow-up scheduling took a day longer than expected during a busy weekend.' },
  { rating: 3, scope: 'service', text: 'Decent work in the end, but arrived nearly an hour past the agreed time window.' },
  { rating: 3, scope: 'service', text: 'Fixed the main issue okay, though I had to remind them to test the secondary switch before leaving.' },
  { rating: 3, scope: 'service', text: 'Final bill was slightly higher than the chat estimate because of extra consumables not flagged earlier.' },
  { rating: 3, scope: 'service', text: 'Acceptable quality for the rate, though cleanup afterward could have been more thorough.' },

  // 3-Star: Seller (5)
  { rating: 3, scope: 'seller', text: 'Item works as described, though replies slowed down noticeably on the day of pickup.' },
  { rating: 3, scope: 'seller', text: 'Usable and fairly priced, but showed a bit more cosmetic wear than the listing photos suggested.' },
  { rating: 3, scope: 'seller', text: 'Transaction went through fine, though we had to change the meetup venue last minute.' },
  { rating: 3, scope: 'seller', text: 'Core item is working well, but a small accessory shown in the photo was no longer included.' },
  { rating: 3, scope: 'seller', text: 'Okay deal overall. Inspection felt a little rushed since they were in a hurry to leave.' },

  // 3-Star: Any (5)
  { rating: 3, scope: 'any', text: 'Average experience. Everything worked out eventually, though coordination required several follow-ups.' },
  { rating: 3, scope: 'any', text: 'Got what was agreed on, but timing and updates in chat could be much clearer.' },
  { rating: 3, scope: 'any', text: 'Polite in person, just a bit disorganized when confirming the exact schedule.' },
  { rating: 3, scope: 'any', text: 'Fair enough outcome, though expectations on inclusions should have been stated upfront.' },
  { rating: 3, scope: 'any', text: 'Mixed experience—smooth once we met, slow communication beforehand.' },

  // 2-Star: Service (4)
  { rating: 2, scope: 'service', text: 'Rescheduled twice on the day of service and left parts of the finish uneven until I pointed it out.' },
  { rating: 2, scope: 'service', text: 'Communication dropped off after the initial visit, and the issue came back a few days later.' },
  { rating: 2, scope: 'service', text: 'Arrived unprepared without a basic replacement part, turning a quick fix into an afternoon wait.' },
  { rating: 2, scope: 'service', text: 'Quoted one figure in chat then pushed for a much higher rate on site before starting.' },

  // 2-Star: Seller (3)
  { rating: 2, scope: 'seller', text: 'Listing omitted a noticeable defect that only showed up during inspection. Ended up walking away from half the bundle.' },
  { rating: 2, scope: 'seller', text: 'Kept me waiting over 45 minutes at the meetup point with very few updates in chat.' },
  { rating: 2, scope: 'seller', text: 'Photos looked much newer than the actual item brought to the meetup.' },

  // 2-Star: Any (3)
  { rating: 2, scope: 'any', text: 'Hard to coordinate with—confirmed a time slot then went quiet for hours.' },
  { rating: 2, scope: 'any', text: 'Details changed twice after we agreed in chat. Would be cautious next time.' },
  { rating: 2, scope: 'any', text: 'Below expectations on punctuality and clarity, though eventually resolved.' },

  // 1-Star: Service (2)
  { rating: 1, scope: 'service', text: 'No-showed for our confirmed morning appointment with no notice until late afternoon.' },
  { rating: 1, scope: 'service', text: 'Left the job unfinished and stopped replying to follow-up messages.' },

  // 1-Star: Seller (2)
  { rating: 1, scope: 'seller', text: 'Item failed testing on the spot despite being listed as mint condition. Wasted trip.' },
  { rating: 1, scope: 'seller', text: 'Sold the item to someone else while I was already on the way to the confirmed meetup.' },

  // 1-Star: Any (1)
  { rating: 1, scope: 'any', text: 'Cancelled last minute after confirming everything the night before and never followed up.' },
]

const REVIEWER_NAMES = [
  'Marco Villanueva',
  'Clarisse Mendoza',
  'Paolo Reyes',
  'Trisha Soriano',
  'Jerome Bautista',
  'Hannah Lim',
  'Kevin Santos',
  'Bea Navarro',
  'Miguel Cruz',
  'Denise Tan',
  'Rafael Aquino',
  'Camille Ocampo',
  'Adrian Ramos',
  'Bianca Tolentino',
  'Nico Pascual',
  'Patricia Sy',
  'Gelo Castillo',
  'Katrina Flores',
  'Vince Mercado',
  'Shaina Dizon',
  'Carlo Salazar',
  'Alyssa Manalo',
  'Jayson Rivera',
  'Mikaela Velasco',
  'Renz De Guzman',
  'Jillian Ong',
  'Dominic Sarmiento',
  'Rica Evangelista',
  'Francis Pangilinan',
  'Tessa Morales',
] as const

const REVIEWER_CITIES = [
  'Makati',
  'Quezon City',
  'Taguig / BGC',
  'Pasig',
  'Mandaluyong',
  'Manila',
  'San Juan',
  'Parañaque',
  'Pasay',
  'Marikina',
  'Valenzuela',
  'Muntinlupa',
] as const

function createSeededRng(seed: number) {
  let state = (seed ^ 0x6d2b79f5) >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function formatDaysAgo(daysAgo: number): string {
  if (daysAgo <= 1) return 'Yesterday'
  if (daysAgo < 7) return `${daysAgo} days ago`
  if (daysAgo < 14) return '1 week ago'
  if (daysAgo < 30) return `${Math.floor(daysAgo / 7)} weeks ago`
  if (daysAgo < 60) return '1 month ago'
  return `${Math.floor(daysAgo / 30)} months ago`
}

function buildMatchedRatings(
  count: number,
  targetRating: number,
  rng: () => number,
): Array<1 | 2 | 3 | 4 | 5> {
  const clampedAvg = Math.min(5, Math.max(1, targetRating))
  const targetSum = Math.min(count * 5, Math.max(count, Math.round(clampedAvg * count)))

  // Start with a natural spread around targetRating
  const ratings: number[] = Array.from({ length: count }, () => {
    const jitter = (rng() - rng()) * 1.15
    return Math.min(5, Math.max(1, Math.round(clampedAvg + jitter)))
  })

  // Nudge individual ratings until sum === targetSum so mean matches targetRating
  let currentSum = ratings.reduce((sum, val) => sum + val, 0)
  let guard = count * 10

  while (currentSum !== targetSum && guard > 0) {
    guard -= 1
    const idx = Math.floor(rng() * count)
    if (currentSum < targetSum && ratings[idx]! < 5) {
      ratings[idx]! += 1
      currentSum += 1
    } else if (currentSum > targetSum && ratings[idx]! > 1) {
      ratings[idx]! -= 1
      currentSum -= 1
    }
  }

  return ratings as Array<1 | 2 | 3 | 4 | 5>
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = copy[i]!
    copy[i] = copy[j]!
    copy[j] = tmp
  }
  return copy
}

export type SynthesizeReviewsOptions = {
  seedId: number
  targetRating: number | null
  totalReviews: number
  hasServiceListings: boolean
  primaryCity: string
  contexts: string[]
  maxCount?: number
}

export function synthesizeReviews(options: SynthesizeReviewsOptions): Review[] {
  const {
    seedId,
    targetRating,
    totalReviews,
    hasServiceListings,
    primaryCity,
    contexts,
    maxCount = 24,
  } = options

  if (totalReviews <= 0 || targetRating === null) return []

  const count = Math.min(totalReviews, maxCount)
  const rng = createSeededRng(seedId * 9973 + totalReviews * 31)
  const ratings = buildMatchedRatings(count, targetRating, rng)
  const preferredScope: ReviewScope = hasServiceListings ? 'service' : 'seller'

  // Group bank comments by star rating, prioritizing comments matching service vs seller scope
  const pools: Record<1 | 2 | 3 | 4 | 5, string[]> = { 1: [], 2: [], 3: [], 4: [], 5: [] }
  const poolCursor: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }

  for (const star of [1, 2, 3, 4, 5] as const) {
    const primary = shuffleWithRng(
      REVIEW_COMMENT_BANK.filter(
        (entry) => entry.rating === star && (entry.scope === preferredScope || entry.scope === 'any'),
      ).map((entry) => entry.text),
      rng,
    )
    const fallback = shuffleWithRng(
      REVIEW_COMMENT_BANK.filter(
        (entry) => entry.rating === star && entry.scope !== preferredScope && entry.scope !== 'any',
      ).map((entry) => entry.text),
      rng,
    )
    pools[star] = [...primary, ...fallback]
  }

  const shuffledNames = shuffleWithRng([...REVIEWER_NAMES], rng)
  const contextList = contexts.length > 0 ? contexts : [hasServiceListings ? 'Local Service' : 'Marketplace Listing']

  const reviews: Review[] = ratings.map((rating, index) => {
    const bucket = pools[rating]
    const cursor = poolCursor[rating]
    const comment = bucket[cursor % bucket.length]!
    poolCursor[rating] = cursor + 1

    const daysAgo = Math.max(1, Math.round(2 + index * (140 / count) + rng() * 6))
    const city =
      index % 3 === 0
        ? primaryCity
        : REVIEWER_CITIES[Math.floor(rng() * REVIEWER_CITIES.length)]!
    const verifiedTransaction = rating >= 4 ? rng() > 0.12 : rng() > 0.4
    const helpfulCount = Math.floor(rng() * (rating >= 4 ? 15 : 6)) + (rating === 5 ? 2 : 0)

    return {
      id: seedId * 1000 + index + 1,
      author: shuffledNames[index % shuffledNames.length]!,
      city,
      rating,
      daysAgo,
      dateLabel: formatDaysAgo(daysAgo),
      context: contextList[index % contextList.length]!,
      comment,
      verifiedTransaction,
      helpfulCount,
    }
  })

  return reviews
}