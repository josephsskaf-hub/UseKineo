// tier: qualitative RPM band. rpm: ESTIMATED typical Shorts RPM range per 1,000
// monetized Shorts views. slug: the REAL Kineo niche page at /free-ai-shorts/<slug>.
export const NICHES: {
  label: string
  slug: string
  tier: 'Top' | 'High' | 'Upper-mid' | 'Mid' | 'Lower'
  rpm: string
  why: string
  /** O primeiro Short do nicho: uma ideia inteira, sem promessa de ganho. */
  idea: string
}[] = [
  { label: 'Finance & make money', slug: 'money', tier: 'Top', rpm: '$0.15–$0.40+', why: 'Brokers, fintech apps and credit cards bid hardest for these viewers.', idea: 'The small bank fee most people never notice.' },
  { label: 'Business & entrepreneurship', slug: 'business', tier: 'Top', rpm: '$0.12–$0.30', why: 'B2B software and courses chase high-intent, high-income audiences.', idea: 'How a third price makes the middle one look like a deal.' },
  { label: 'Crypto & investing', slug: 'crypto', tier: 'High', rpm: '$0.10–$0.25', why: 'Exchanges and trading apps pay a premium when they can advertise.', idea: 'What happens to a coin when its password is lost forever.' },
  { label: 'Luxury & wealth', slug: 'luxury', tier: 'High', rpm: '$0.08–$0.20', why: 'Aspirational buyers attract high-ticket brand advertisers.', idea: 'Why some brands would rather destroy a bag than discount it.' },
  { label: 'Health & wellness', slug: 'health', tier: 'High', rpm: '$0.08–$0.18', why: 'Supplements, telehealth and insurance keep demand steady.', idea: 'What one bad night of sleep does to your next day.' },
  { label: 'Fitness', slug: 'fitness', tier: 'Upper-mid', rpm: '$0.06–$0.15', why: 'Apps, gear and coaching advertise, but competition is heavy.', idea: 'Why your muscles hurt the day after the gym, not right away.' },
  { label: 'Cars & automotive', slug: 'cars', tier: 'Upper-mid', rpm: '$0.05–$0.12', why: 'Dealers, insurance and parts brands lift automotive RPM.', idea: 'Where the new car smell really comes from.' },
  { label: 'Psychology & self-improvement', slug: 'psychology', tier: 'Upper-mid', rpm: '$0.05–$0.12', why: 'Courses and coaching advertise to an engaged, curious audience.', idea: 'Why you remember one insult and forget ten compliments.' },
  { label: 'Relationships & dating', slug: 'relationships', tier: 'Upper-mid', rpm: '$0.05–$0.11', why: 'Dating apps and coaching keep demand reasonable.', idea: 'Why couples start to sound like each other.' },
  { label: 'Science & education', slug: 'science', tier: 'Mid', rpm: '$0.04–$0.10', why: 'Broad, safe and family-friendly, but lower purchase intent.', idea: 'Why the sky turns red when the sun goes down.' },
  { label: 'Travel', slug: 'travel', tier: 'Mid', rpm: '$0.04–$0.10', why: 'Booking sites and airlines advertise seasonally.', idea: 'The town where the sun does not set for weeks.' },
  { label: 'Facts & curiosities', slug: 'facts', tier: 'Mid', rpm: '$0.04–$0.09', why: 'Huge reach and cheap to make, but generic advertiser demand.', idea: 'Why honey almost never goes bad.' },
  { label: 'Food & recipes', slug: 'food', tier: 'Mid', rpm: '$0.03–$0.08', why: 'Grocery and delivery brands buy, but CPMs stay moderate.', idea: 'Why cutting an onion makes you cry.' },
  { label: 'Space', slug: 'space', tier: 'Mid', rpm: '$0.03–$0.08', why: 'Evergreen and clean, with mostly general advertisers.', idea: 'The planet where one day is longer than a year.' },
  { label: 'Motivation', slug: 'motivation', tier: 'Mid', rpm: '$0.03–$0.08', why: 'Saturated; brand demand is broad rather than premium.', idea: 'What to do on the day you feel like quitting.' },
  { label: 'Geography & countries', slug: 'geography', tier: 'Mid', rpm: '$0.03–$0.07', why: 'Wide, watchable reach but low direct purchase intent.', idea: 'A country that sits entirely inside another country.' },
  { label: 'History & empires', slug: 'history', tier: 'Mid', rpm: '$0.03–$0.07', why: 'Evergreen storytelling; general advertiser pool.', idea: 'The empire that kept its records in knotted strings.' },
  { label: 'Stoicism & philosophy', slug: 'stoicism', tier: 'Mid', rpm: '$0.03–$0.07', why: 'Overlaps self-improvement but with thinner ad demand.', idea: 'The emperor who wrote a private book of advice to himself.' },
  { label: 'True crime', slug: 'truecrime', tier: 'Mid', rpm: '$0.03–$0.07', why: 'Strong retention, though some advertisers avoid the topic.', idea: 'How a thief walked out of the Louvre with the Mona Lisa.' },
  { label: 'Mystery', slug: 'mystery', tier: 'Mid', rpm: '$0.03–$0.06', why: 'Great watch time, but broad and cautious advertiser mix.', idea: 'The ship found sailing with no one on board.' },
  { label: 'Conspiracy', slug: 'conspiracy', tier: 'Lower', rpm: '$0.02–$0.06', why: 'Some advertisers exclude the category, softening RPM.', idea: 'Why so many people believe the moon landing was staged.' },
  { label: 'Sports', slug: 'sports', tier: 'Lower', rpm: '$0.02–$0.06', why: 'Big reach, but rights-heavy and price-competitive ads.', idea: 'Why a penalty kick is harder than it looks.' },
  { label: 'Celebrity & pop culture', slug: 'celebrity', tier: 'Lower', rpm: '$0.02–$0.06', why: 'High volume, low intent — RPM stays down.', idea: 'Why fans feel they know someone they have never met.' },
  { label: 'Horror', slug: 'horror', tier: 'Lower', rpm: '$0.02–$0.05', why: 'Brand-safety caution keeps advertiser demand thin.', idea: 'The house where the lights turn on one room at a time.' },
  { label: 'Movies & TV', slug: 'movies', tier: 'Lower', rpm: '$0.02–$0.05', why: 'Entertainment audiences convert poorly for advertisers.', idea: 'Why people in movies almost never say goodbye on the phone.' },
  { label: 'Animals & nature', slug: 'animals', tier: 'Lower', rpm: '$0.02–$0.05', why: 'Massive, universal reach but very low purchase intent.', idea: 'Why an octopus has three hearts.' },
  { label: 'Gaming', slug: 'gaming', tier: 'Lower', rpm: '$0.02–$0.05', why: 'Young audience and price-sensitive advertisers cap RPM.', idea: 'How a good first level teaches you without a word.' },
]

// Send only the label and public example to the client, never the full RPM table.
export const nicheIdeas = NICHES.map(({ label, idea }) => ({ label, idea }))
