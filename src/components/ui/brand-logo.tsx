interface BrandLogoProps {
  size?: number
  className?: string
  decorative?: boolean
}

export function BrandLogo({
  size = 32,
  className,
  decorative = false,
}: BrandLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : 'Sổ Chung'}
      aria-hidden={decorative ? true : undefined}
    >
      <rect width="64" height="64" rx="16" fill="#059669" />
      <path
        d="M17 30L32 17L47 30"
        stroke="#FFFFFF"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="20" y="36" width="10" height="11" rx="3" fill="#FFFFFF" />
      <rect x="34" y="36" width="10" height="11" rx="3" fill="#A7F3D0" />
    </svg>
  )
}
