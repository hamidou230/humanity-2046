import { AttentionSculpture } from './AttentionSculpture'
import { BabelEarpiece } from './BabelEarpiece'
import { ChatHologram } from './ChatHologram'
import { GoBoard } from './GoBoard'

/**
 * 3D models of the exhibited objects, by key (see data/artifacts.js).
 * Every model is built in code (no external asset) and fits in a ~1.6 m box
 * centred on the origin, so it can sit on any pedestal or in the card viewer.
 */
export const MODELS = {
  goBoard: GoBoard,
  attention: AttentionSculpture,
  chat: ChatHologram,
  babel: BabelEarpiece,
}
