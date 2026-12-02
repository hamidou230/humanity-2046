import { Link } from 'react-router-dom'

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-full font-tech tracking-[0.18em] uppercase ' +
  'transition-[box-shadow,background-color,color,transform] duration-200 ease-out ' +
  'active:scale-[0.97] disabled:opacity-40 disabled:pointer-events-none'

const VARIANTS = {
  // Main call to action: electric cyan with a glow on hover.
  primary:
    'bg-neon/10 text-neon border border-neon/60 hover:bg-neon/20 ' +
    'hover:shadow-[0_0_28px_rgb(46_230_255/0.45)] text-glow',
  // Secondary actions: quiet until hovered.
  ghost: 'text-ink-dim border border-ink/15 hover:text-ink hover:border-neon/50 hover:bg-ink/5',
  // Icon-only buttons in the top bar.
  icon: 'text-ink-dim hover:text-neon hover:bg-neon/10 rounded-full',
}

const SIZES = {
  sm: 'text-[0.65rem] px-4 py-2',
  md: 'text-xs px-6 py-3',
  lg: 'text-sm px-9 py-4',
  icon: 'p-2.5',
}

/**
 * The museum's button. Renders a router <Link> when `to` is given,
 * otherwise a <button>. Icon-only buttons MUST receive an aria-label.
 */
export function Button({ to, variant = 'primary', size = 'md', className = '', children, ...props }) {
  const classes = `${BASE} ${VARIANTS[variant]} ${SIZES[variant === 'icon' ? 'icon' : size]} ${className}`
  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    )
  }
  return (
    <button type="button" className={classes} {...props}>
      {children}
    </button>
  )
}
