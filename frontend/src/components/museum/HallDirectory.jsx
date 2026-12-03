import { motion } from 'framer-motion'
import { HALLS } from '../../data/halls'
import { listVariants } from '../../animations/tokens'
import { HallCard } from './HallCard'

/** Grid of the six halls: the "menu de secours" giving access without walking. */
export function HallDirectory({ className = '' }) {
  return (
    <motion.ul className={`grid gap-5 sm:grid-cols-2 lg:grid-cols-3 ${className}`} variants={listVariants} initial="initial" animate="animate">
      {HALLS.map((hall) => (
        <HallCard key={hall.id} hall={hall} />
      ))}
    </motion.ul>
  )
}
