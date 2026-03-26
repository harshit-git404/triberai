export interface InterestGroupMeta {
  slug: string;
  name: string;
  emoji: string;
  description: string;
  /** Keywords that map a visit category / user interest key → this group */
  aliases: string[];
}

export const INTEREST_GROUPS: InterestGroupMeta[] = [
  {
    slug: 'tech',
    name: 'Tech',
    emoji: '💻',
    description: 'Technology, coding, startups & innovation',
    aliases: ['tech', 'technology', 'coding', 'programming', 'software', 'startup'],
  },
  {
    slug: 'music',
    name: 'Music',
    emoji: '🎵',
    description: 'Music lovers, musicians & concerts',
    aliases: ['music', 'concert', 'band', 'artist', 'singer'],
  },
  {
    slug: 'sports',
    name: 'Sports',
    emoji: '⚽',
    description: 'Sports, outdoor activities & athletics',
    aliases: ['sports', 'sport', 'cricket', 'football', 'soccer', 'basketball', 'tennis', 'gym', 'athletics'],
  },
  {
    slug: 'food',
    name: 'Food',
    emoji: '🍜',
    description: 'Foodies, culinary arts & restaurants',
    aliases: ['food', 'cafe', 'restaurant', 'bar', 'coffee', 'dining', 'culinary', 'cooking'],
  },
  {
    slug: 'art',
    name: 'Art',
    emoji: '🎨',
    description: 'Visual arts, design, photography & creativity',
    aliases: ['art', 'design', 'gallery', 'museum', 'photography', 'creative', 'painting'],
  },
  {
    slug: 'travel',
    name: 'Travel',
    emoji: '✈️',
    description: 'Travelers, explorers & adventures',
    aliases: ['travel', 'explore', 'adventure', 'backpacking', 'tourism'],
  },
  {
    slug: 'gaming',
    name: 'Gaming',
    emoji: '🎮',
    description: 'Video games, esports & board games',
    aliases: ['gaming', 'games', 'esports', 'videogames', 'boardgames'],
  },
  {
    slug: 'books',
    name: 'Books',
    emoji: '📚',
    description: 'Reading, literature & knowledge',
    aliases: ['books', 'reading', 'literature', 'library', 'writing'],
  },
  {
    slug: 'fitness',
    name: 'Fitness',
    emoji: '💪',
    description: 'Health, fitness, yoga & wellness',
    aliases: ['fitness', 'health', 'yoga', 'wellness', 'workout', 'running'],
  },
  {
    slug: 'film',
    name: 'Film',
    emoji: '🎬',
    description: 'Movies, TV, cinema & storytelling',
    aliases: ['film', 'movies', 'cinema', 'tv', 'television', 'series', 'streaming'],
  },
];

/** Free and premium tier limits */
export const TIER_LIMITS: Record<'free' | 'premium', { x: number; y: number }> = {
  free: { x: 2, y: 4 },
  premium: { x: 10, y: 20 },
};

/**
 * Given a raw interest key or category string, return the matching group slug or null.
 */
export function matchSlug(raw: string): string | null {
  const lower = raw.toLowerCase().trim();
  for (const group of INTEREST_GROUPS) {
    if (group.aliases.some((a) => lower.includes(a) || a.includes(lower))) {
      return group.slug;
    }
  }
  return null;
}
