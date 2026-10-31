export const AUDIENCE_PRESETS = [
  {
    id: "metro-women-25-34",
    label: "Metro women, 25-34",
    description:
      "Working women aged 25-34 in Mumbai, Delhi NCR, Bengaluru, Pune and Hyderabad. English and Hinglish speakers, shop online often, follow beauty, wellness and lifestyle creators on Instagram.",
  },
  {
    id: "tier2-men-18-24",
    label: "Tier-2 Hindi-first men, 18-24",
    description:
      "Young men aged 18-24 in tier-2 cities like Lucknow, Jaipur, Indore and Patna. Hindi-first, price-sensitive, heavy Instagram Reels and YouTube Shorts users, buy on COD.",
  },
  {
    id: "metro-men-25-40",
    label: "Metro men, 25-40",
    description:
      "Salaried men aged 25-40 in metro cities. English and Hinglish, interested in fitness, gadgets, grooming and finance content, value convenience and quality.",
  },
  {
    id: "young-parents",
    label: "Young parents, 26-38",
    description:
      "Parents aged 26-38 with young kids in metro and tier-2 cities. Mix of Hindi and English, careful about safety and ingredients, research before buying.",
  },
  {
    id: "gen-z-students",
    label: "Gen Z students, 18-22",
    description:
      "College students aged 18-22 across India. Short attention span, trend-driven, meme-literate, low budgets, respond to creators and humour.",
  },
] as const;

export function resolveAudience(audience: { preset?: string; description?: string } | null) {
  const preset = AUDIENCE_PRESETS.find((p) => p.id === audience?.preset);
  return [preset?.description, audience?.description].filter(Boolean).join(" ") ||
    AUDIENCE_PRESETS[0].description;
}
