import { Antenna5G } from './Antenna5G'
import { AsclepiosAssistant } from './AsclepiosAssistant'
import { AtlasRobot } from './AtlasRobot'
import { AttentionSculpture } from './AttentionSculpture'
import { BabelEarpiece } from './BabelEarpiece'
import { BlackHole } from './BlackHole'
import { ChatHologram } from './ChatHologram'
import { CrisprScissors } from './CrisprScissors'
import { DroneSwarm } from './DroneSwarm'
import { FloatingTurbine } from './FloatingTurbine'
import { GoBoard } from './GoBoard'
import { HeliosCity } from './HeliosCity'
import { KivaRobot } from './KivaRobot'
import { MalariaVaccine } from './MalariaVaccine'
import { MrnaVaccine } from './MrnaVaccine'
import { OceanBarrier } from './OceanBarrier'
import { ParisAccord } from './ParisAccord'
import { Rover } from './Rover'
import { SeleneHabitat } from './SeleneHabitat'
import { SmartPhone } from './SmartPhone'
import { StarlinkSatellite } from './StarlinkSatellite'
import { SylvaRobot } from './SylvaRobot'
import { WaymoCar } from './WaymoCar'
import { WebbTelescope } from './WebbTelescope'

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
  // Hall 02 — Space
  rover: Rover,
  blackHole: BlackHole,
  webb: WebbTelescope,
  selene: SeleneHabitat,
  // Hall 03 — Green Planet
  oceanCleanup: OceanBarrier,
  paris: ParisAccord,
  hywind: FloatingTurbine,
  sylva: SylvaRobot,
  // Hall 04 — Medical
  crispr: CrisprScissors,
  mrna: MrnaVaccine,
  malaria: MalariaVaccine,
  asclepios: AsclepiosAssistant,
  // Hall 05 — Robotics
  kiva: KivaRobot,
  atlas: AtlasRobot,
  waymo: WaymoCar,
  swarm: DroneSwarm,
  // Hall 06 — Future Civilization
  phone: SmartPhone,
  antenna: Antenna5G,
  starlink: StarlinkSatellite,
  helios: HeliosCity,
}
