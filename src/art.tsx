/** The shag that dives with the learner. It lives on all three coasts. */
export function Bird({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 150 104" aria-hidden="true">
      <path d="M22 72 2 62l3 10-5 5 24 7Z" fill="var(--tail, #0a2630)" />
      <path d="M93 72c22-10 0-32 13-48" fill="none" stroke="var(--bird, #123c48)" strokeWidth="14" strokeLinecap="round" />
      <path d="M14 76c14-20 48-26 78-18 18 5 18 22 6 28-26 11-64 10-84-10Z" fill="var(--bird, #123c48)" />
      <path d="M24 74c18-15 40-16 60-8-8 12-32 18-60 8Z" fill="var(--wing, #1d6474)" />
      <path d="M38 71c12-6 24-6 36-2M44 76c9-3 17-4 25-4" fill="none" stroke="var(--bird, #123c48)" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="109" cy="21" rx="12" ry="9" fill="var(--bird, #123c48)" />
      <path d="M103 13c-2-6 1-10 6-12-1 4 1 7 3 11Z" fill="var(--bird, #123c48)" />
      <path d="M112 25c4 6 9 5 12 0l-2-5-10 1Z" fill="#f6c244" />
      <path d="m119 16 22 5c5 1 6 5 4 9l-5-4-21-1Z" fill="#cfd9d6" />
      <circle cx="112" cy="18.500" r="3" fill="#58e0b4" />
      <circle cx="112.500" cy="18.500" r="1.400" fill="#04161c" />
    </svg>
  )
}

const PATHS = {
  sound: 'M4 9v6h4l5 4V5L8 9H4Zm12-1a5 5 0 0 1 0 8m2-11a9 9 0 0 1 0 14',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'm5 12.500 4.500 4.500L19 7.500',
  flag: 'M6 21V4m0 1h11l-2.500 4L17 13H6',
  map: 'M3 7c3-3 6 3 9 0s6 3 9 0M3 13c3-3 6 3 9 0s6 3 9 0M3 19c3-3 6 3 9 0s6 3 9 0',
  review: 'M20 12a8 8 0 1 1-2.500-5.800M20 3v4.500h-4.500',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9c0-4 3.500-6.500 8-6.500s8 2.500 8 6.500',
  back: 'M14.500 5 8 12l6.500 7',
  talk: 'M4 5h16v11h-9l-4 4v-4H4Z',
}

export function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
