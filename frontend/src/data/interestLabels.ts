/** Presentation labels only; available interest IDs come from the API. */
const labels: Record<string, string> = {
  music: 'Music',
  sport: 'Sports',
  gaming: 'Gaming',
  arts: 'Arts',
  food: 'Food',
  socialising: 'Socialising',
  first_year: 'First year',
  international: 'International',
};

/** Formats known and newly introduced interest identifiers. */
export function interestLabel(id: string): string {
  if (Object.hasOwn(labels, id)) return labels[id];
  const words = id.replace(/[_-]+/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}
