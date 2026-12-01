export type Destination = {
  name: string;
  region: string;
  image: string;
  category: string;
  description: string;
  tags: string[];
  duration: string;
  bestTime: string;
  idealBudget: string;
};

export const destinations: Destination[] = [
  {
    name: 'Spiti Valley',
    region: 'Himachal Pradesh',
    image: '/images/spiti-valley.jpg',
    category: 'Mountains',
    description: 'High-altitude cliff monasteries, clear twilight valleys, and unhurried Himalayan passes.',
    tags: ['Mountains', 'Adventure', 'Photography'],
    duration: '5–7 days',
    bestTime: 'May – Oct',
    idealBudget: '₹24,000',
  },
  {
    name: 'Pondicherry',
    region: 'Puducherry Coast',
    image: '/images/pondicherry-coast.jpg',
    category: 'Coast',
    description: 'Ochre French-quarter courtyards, quiet sea promenades, and coastal courtyard cafes.',
    tags: ['Beaches', 'Culture', 'Food'],
    duration: '3–4 days',
    bestTime: 'Nov – Mar',
    idealBudget: '₹16,500',
  },
  {
    name: 'Hampi',
    region: 'Karnataka',
    image: '/images/hampi-boulders.jpg',
    category: 'Heritage',
    description: 'Granite boulder valleys, riverside temple ruins, and golden sunset coracle crossings.',
    tags: ['History', 'Culture', 'Photography'],
    duration: '3–4 days',
    bestTime: 'Oct – Feb',
    idealBudget: '₹14,000',
  },
  {
    name: 'Shillong',
    region: 'Meghalaya',
    image: '/images/meghalaya-mist.jpg',
    category: 'Mountains',
    description: 'Emerald Khasi pine ridges, misty canyon streams, and root-bridge forest trails.',
    tags: ['Nature', 'Adventure', 'Wellness'],
    duration: '4–5 days',
    bestTime: 'Oct – May',
    idealBudget: '₹21,000',
  },
  {
    name: 'Coorg',
    region: 'Karnataka',
    image: '/images/coorg-hills.jpg',
    category: 'Mountains',
    description: 'Coffee estate valleys, mist-draped Western Ghats ridges, and slow monsoon mornings.',
    tags: ['Nature', 'Food', 'Wellness'],
    duration: '3–4 days',
    bestTime: 'Sep – Mar',
    idealBudget: '₹17,500',
  },
  {
    name: 'Dharamshala',
    region: 'Himachal Pradesh',
    image: '/images/dharamshala.jpg',
    category: 'Mountains',
    description: 'Cedar walks above McLeod Ganj, monastery courtyards, and Kangra tea hills.',
    tags: ['Nature', 'Wellness', 'Culture'],
    duration: '3–5 days',
    bestTime: 'Mar – Jun',
    idealBudget: '₹15,500',
  },
  {
    name: 'Alleppey',
    region: 'Kerala',
    image: '/images/kerala.jpg',
    category: 'Coast',
    description: 'Palm-lined backwaters, village canals, and coastal spice kitchens.',
    tags: ['Nature', 'Food', 'Wellness'],
    duration: '3–4 days',
    bestTime: 'Nov – Feb',
    idealBudget: '₹18,000',
  },
  {
    name: 'Jaipur',
    region: 'Rajasthan',
    image: '/images/jaipur.jpg',
    category: 'Heritage',
    description: 'Hilltop forts, craft bazaars, and morning walks through pink sandstone lanes.',
    tags: ['History', 'Markets', 'Food'],
    duration: '3–4 days',
    bestTime: 'Oct – Mar',
    idealBudget: '₹14,000',
  },
  {
    name: 'Manali',
    region: 'Himachal Pradesh',
    image: '/images/mountains.jpg',
    category: 'Mountains',
    description: 'Pine valleys, crisp mountain air, and unhurried mornings in Old Manali.',
    tags: ['Nature', 'Adventure', 'Food'],
    duration: '4–6 days',
    bestTime: 'Mar – Jun',
    idealBudget: '₹18,000',
  },
  {
    name: 'Goa',
    region: 'Western Coast',
    image: '/images/goa.jpg',
    category: 'Coast',
    description: 'Quiet southern coves, Latin-quarter streets, and coastal seafood shacks.',
    tags: ['Beaches', 'Food', 'Culture'],
    duration: '3–5 days',
    bestTime: 'Nov – Mar',
    idealBudget: '₹22,000',
  },
];

export function photoFor(place: string) {
  const p = place.toLowerCase();
  if (p.includes('spiti') || p.includes('kaza') || p.includes('ladakh') || p.includes('leh')) return '/images/spiti-valley.jpg';
  if (p.includes('pondicherry') || p.includes('puducherry') || p.includes('auroville')) return '/images/pondicherry-coast.jpg';
  if (p.includes('hampi') || p.includes('badami')) return '/images/hampi-boulders.jpg';
  if (p.includes('shillong') || p.includes('meghalaya') || p.includes('cherrapunji')) return '/images/meghalaya-mist.jpg';
  if (p.includes('coorg') || p.includes('kodagu') || p.includes('chikmagalur')) return '/images/coorg-hills.jpg';
  if (p.includes('dharamshala') || p.includes('mcleod')) return '/images/dharamshala.jpg';
  if (p.includes('chandigarh')) return '/images/chandigarh.jpg';
  if (p.includes('amritsar')) return '/images/amritsar.jpg';
  if (p.includes('agra')) return '/images/agra.jpg';
  if (p.includes('mumbai')) return '/images/mumbai.jpg';
  if (['kerala', 'alleppey', 'kochi', 'munnar'].some((x) => p.includes(x))) return '/images/kerala.jpg';
  if (['rishikesh', 'haridwar', 'varanasi'].some((x) => p.includes(x))) return '/images/journey.jpg';
  return (
    destinations.find((d) => p.includes(d.name.toLowerCase()))?.image ||
    (p.includes('himachal') || p.includes('shimla') || p.includes('darjeeling')
      ? '/images/mountains.jpg'
      : p.includes('beach') || p.includes('gokarna') || p.includes('puri')
      ? '/images/pondicherry-coast.jpg'
      : '/images/hero-sanctuary.jpg')
  );
}
