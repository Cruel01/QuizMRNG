export interface AvatarPreset {
  id: string;
  label: string;
  voyageLabel: string;
  sailColor: string;
  trimColor: string;
  badgeBg: string;
  badgeBorder: string;
  textColor: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'garuda',
    label: 'Elang Emas',
    voyageLabel: 'Layar Emas',
    sailColor: '#fbbf24',
    trimColor: '#fef3c7',
    badgeBg: 'bg-amber-400/15',
    badgeBorder: 'border-amber-400/50',
    textColor: 'text-amber-300',
  },
  {
    id: 'samudra',
    label: 'Laksamana Biru',
    voyageLabel: 'Layar Samudra',
    sailColor: '#38bdf8',
    trimColor: '#e0f2fe',
    badgeBg: 'bg-sky-400/15',
    badgeBorder: 'border-sky-400/50',
    textColor: 'text-sky-300',
  },
  {
    id: 'zamrud',
    label: 'Penjelajah Zamrud',
    voyageLabel: 'Layar Zamrud',
    sailColor: '#34d399',
    trimColor: '#d1fae5',
    badgeBg: 'bg-emerald-400/15',
    badgeBorder: 'border-emerald-400/50',
    textColor: 'text-emerald-300',
  },
  {
    id: 'komodo',
    label: 'Ksatria Merah',
    voyageLabel: 'Layar Delima',
    sailColor: '#fb7185',
    trimColor: '#ffe4e6',
    badgeBg: 'bg-rose-400/15',
    badgeBorder: 'border-rose-400/50',
    textColor: 'text-rose-300',
  },
  {
    id: 'bintang',
    label: 'Navigasi Ungu',
    voyageLabel: 'Layar Bintang',
    sailColor: '#c084fc',
    trimColor: '#f3e8ff',
    badgeBg: 'bg-purple-400/15',
    badgeBorder: 'border-purple-400/50',
    textColor: 'text-purple-300',
  },
  {
    id: 'karang',
    label: 'Nakhoda Karang',
    voyageLabel: 'Layar Karang',
    sailColor: '#22d3ee',
    trimColor: '#cffafe',
    badgeBg: 'bg-cyan-400/15',
    badgeBorder: 'border-cyan-400/50',
    textColor: 'text-cyan-300',
  },
];

export const DEFAULT_AVATAR_ID = 'garuda';

export function getAvatarPreset(avatarId?: string): AvatarPreset {
  return (
    AVATAR_PRESETS.find((item) => item.id === avatarId) || AVATAR_PRESETS[0]
  );
}
