# Les salles 3D de HUMANITY 2046 — fonctionnement et intégration

Ce document explique comment sont construites les salles 3D du musée HUMANITY 2046 (le hall d'accueil et les six salles d'exposition), et comment reprendre ce système dans un autre projet React.

Il s'adresse à un développeur qui connaît React. Il n'est pas nécessaire de connaître Three.js à l'avance : les notions utiles sont expliquées au fil du texte.

> **Droits d'utilisation.** Le dépôt `hamidou230/humanity-2046` est public mais **n'a pas de licence** : par défaut, le code reste la propriété de l'équipe VIKINGS. Avant de réutiliser ce code, demandez l'accord de l'équipe et citez la source (« d'après HUMANITY 2046, équipe VIKINGS, Nuit de l'Info 2026 »).

---

## 1. Ce que fait le système

- Le visiteur **se déplace à la première personne** dans une salle ronde, comme dans un jeu vidéo :
  - au clavier : flèches ou ZQSD (WASD sur un clavier QWERTY), Maj pour courir ;
  - à la souris ou au doigt : faire glisser pour regarder autour de soi ;
  - sur téléphone : un **joystick tactile**, toujours en bas à droite.
- Au centre de chaque salle se trouve une **pièce maîtresse interactive** (cerveau neuronal, système solaire, planète…) avec des **points cliquables** (hotspots).
- Autour d'elle, **quatre objets exposés** reposent sur des socles lumineux. Un clic, ou la touche E quand on est proche, ouvre leur **fiche**.
- Un **portail de sortie** ramène au hall : il suffit d'y entrer ou de cliquer dessus.
- Une **transition animée** propre à chaque salle se joue à l'entrée.
- **Tout est dessiné dans le code** : aucun modèle 3D (`.glb`, `.obj`) ni aucune texture n'est téléchargé. Le site reste léger, et il n'y a aucun droit d'auteur sur des fichiers externes à vérifier.
- Si la 3D n'est pas possible (vieux navigateur, carte graphique saturée), la salle s'affiche **en 2D** avec le même contenu.

## 2. Technologies

| Bibliothèque | Version utilisée | Rôle |
|---|---|---|
| `react`, `react-dom` | 19 | Interface |
| `three` | 0.187 | Moteur 3D (WebGL) |
| `@react-three/fiber` | 9 | Écrire la scène Three.js en composants React (`<mesh>`, `<group>`…) |
| `@react-three/drei` | 10 | Aides prêtes à l'emploi : `Sparkles`, `Billboard`, `OrbitControls` |
| `@react-three/postprocessing` | 3 | Effets d'image : halo lumineux (Bloom) et vignette |
| `framer-motion` | 14 | Animations des panneaux HTML par-dessus la 3D |

Installation dans un autre projet :

```bash
npm install three @react-three/fiber @react-three/drei @react-three/postprocessing
```

`@react-three/fiber` 9 demande React 19. Avec React 18, il faut utiliser `@react-three/fiber` 8 et `@react-three/drei` 9.

## 3. Vue d'ensemble

```
HallPage (route /hall/:hallId)
├── la 3D n'est pas possible ou est refusée ─▶ Hall2D (liste des objets + fiches)
└── la 3D est possible ─▶ HallExperience (chargée à la demande, avec Three.js)
        ├── HallScene  ← le <Canvas> 3D
        │     ├── <Room>          décor + pièce maîtresse (propre à chaque salle)
        │     ├── <Exhibit> ×4    socles + objets 3D + étiquettes
        │     ├── <ExitPortal>    retour au hall
        │     ├── <FirstPersonRig> caméra, déplacement, collisions
        │     └── <SceneEffects>  Bloom + vignette
        └── interface HTML par-dessus le canvas
              titre, bouton Liste, bouton Sortir, panneau de l'objet proche,
              panneau du point cliqué, joystick tactile, fiche de l'objet
```

**Le principe le plus important : la 3D et l'interface sont séparées.**

- Le `<Canvas>` ne contient **que** de la 3D.
- Les textes, boutons et panneaux sont du **HTML normal** posé au-dessus, en `position: absolute`. Ils restent accessibles (lecteurs d'écran, clavier), traduisibles et faciles à styliser.
- Les deux mondes communiquent par des **fonctions de rappel**, sur le modèle React habituel. La 3D signale par exemple quel objet est proche (`onNearChange`), et le HTML affiche le panneau correspondant.

## 4. Où se trouve chaque partie

Tous les chemins partent de `frontend/src/`.

### Le cœur, réutilisable tel quel : `scenes/core/`

| Fichier | Rôle |
|---|---|
| `input.js` | État des commandes : touches, joystick, glissement. C'est un objet JavaScript simple, sans état React (voir §6). |
| `useInputListeners.js` | Branche le clavier et le glisser-pour-regarder sur cet état. Appelle `onAction` quand on appuie sur E. |
| `movement.js` | Calculs purs, sans React : direction, collisions, point le plus proche. Testé dans `test/movement.test.js`. |
| `FirstPersonRig.jsx` | La caméra à la première personne : inertie, collisions, arrivée en glissade, plongée dans une porte, zoom. |
| `SceneEffects.jsx` | Effets d'image partagés : Bloom et vignette. |
| `neon.js` | `neon(couleur, intensité)` : une couleur assez forte pour briller grâce au Bloom. |
| `CanvasLabel.jsx` | Texte en 3D dessiné avec les polices du site. Gère l'arabe (lettres liées, droite à gauche). |
| `fonts.js` | Les polices des étiquettes 3D. |

### Les salles : `scenes/halls/`

| Fichier | Rôle |
|---|---|
| `createHallLayout.js` | Plan commun des salles : rayon, position des 4 objets, sortie, zones de collision, point de départ. |
| `HallScene.jsx` | Le `<Canvas>` d'une salle : lumières, brouillard, décor, objets, sortie, caméra, effets. |
| `registry.js` | La « carte d'identité » 3D de chaque salle : décor, plan, couleurs, brouillard, lumière, intensité du Bloom. |
| `Exhibit.jsx` | Un objet exposé : socle, objet qui tourne, nom, année, mention « Projection imaginée ». |
| `Hotspot.jsx` | Un point cliquable sur la pièce maîtresse. |
| `ExitPortal.jsx` | L'arche dorée de sortie. |
| `shared.js` | Petits outils : hasard reproductible (`seeded`), `isClick`, `useFaceVisitor`, `useShaderTime`. |
| `ai/`, `space/`, `green/`, `medical/`, `robotics/`, `civilization/` | Un dossier par salle : `layout.js` (plan) et `XxxHallRoom.jsx` (décor + pièce maîtresse). |

### Les objets 3D : `scenes/artifacts/`

- Un fichier par objet (`GoBoard.jsx`, `Rover.jsx`, `WebbTelescope.jsx`…).
- `models.js` les regroupe sous une clé (`goBoard`, `rover`…).

### Les données : `data/`

- `halls.js` : les 6 salles, avec leur couleur, leur type de transition, leurs hotspots et leurs modes.
- `artifacts.js` : les objets de chaque salle, avec leur type (historique ou fiction), leur année, leur modèle 3D et leur source.
- Les **textes** (noms, descriptions) sont dans `data/i18n/fr.json`, `en.json` et `ar.json`, sous `halls.*`, `artifacts.*`, `hotspots.*` et `centerpiece.*`.

### L'interface autour de la 3D : `components/museum/`

| Fichier | Rôle |
|---|---|
| `HallExperience.jsx` | Assemble la scène et l'interface HTML, et gère qui est proche, survolé ou ouvert. |
| `HallTransition.jsx` | Les 6 transitions d'entrée, dessinées en canvas 2D par-dessus la scène. |
| `ArtifactCard.jsx` | La fiche d'un objet. |
| `ArtifactViewer.jsx` | Le visualiseur 3D de la fiche : on tourne autour de l'objet avec `OrbitControls`. |
| `components/interactive/TouchJoystick.jsx` | Le joystick tactile. |

## 5. Le plan d'une salle

Toutes les salles suivent le même plan, calculé par `createHallLayout(hallId, options)` :

```
                 (sortie, derrière le visiteur au départ)
                           ▲ z = rayon − 0,7
       objet 4 (60°)       │        objet 1 (300°)
                    ╲      │      ╱
                     ╲  (départ)╱      le visiteur entre en z = 8
                       ●  centre  ●    et regarde vers le centre
                     ╱  pièce     ╲
                    ╱   maîtresse   ╲
       objet 3 (140°)              objet 2 (220°)
```

- **Repère** : la position d'un angle θ vaut `(sin θ · r, cos θ · r)` sur le sol (plan XZ). θ = 0 est le côté de l'entrée.
- **Options**, toutes facultatives : `roomRadius` (12 m), `wallHeight` (6,5 m), `centerRadius` (1,4 m), `exhibitRadius` (6,6 m), `angles` (`[300, 220, 140, 60]`) et `obstacles` (cercles en plus).
- **Ce que la fonction renvoie :**
  - `exhibits` : les 4 objets avec `x`, `z`, et `rotationY` pour qu'ils regardent le centre ;
  - `exit` : la position de la sortie ;
  - `points` : les points d'intérêt pour la caméra, dans l'ordre : objets, puis `'center'`, puis `'exit'` ;
  - `bounds` : les limites de déplacement (cercle de la salle, plus des cercles interdits autour du centre et des socles) ;
  - `spawn` : la position et la direction de départ.

Exemple, la salle « Planète verte » est un peu plus grande :

```js
export const LAYOUT = createHallLayout('green', { roomRadius: 13, centerRadius: 1.7, exhibitRadius: 7 })
```

## 6. Le déplacement à la première personne

### Les commandes

`createInputState()` crée un **objet modifiable** :

```js
{ keys: Set, joystick: { x, y }, lookDelta: { x, y }, moved: false }
```

Ce choix est délibéré :
- les commandes changent jusqu'à 60 fois par seconde ;
- si c'était un état React (`useState`), chaque mouvement provoquerait un nouveau rendu de la page ;
- ici, les écouteurs du DOM **écrivent** dans l'objet, et la caméra le **lit** à chaque image.

Le clavier utilise `event.code`, c'est-à-dire la **position physique** des touches. ZQSD sur un clavier AZERTY correspond ainsi à WASD sur QWERTY, sans réglage.

Pour regarder autour de soi, on **fait glisser** au lieu de verrouiller la souris (pointer lock). Ça marche de la même façon avec une souris, un pavé tactile ou un doigt, et le curseur reste libre pour cliquer sur les objets.

### La caméra (`FirstPersonRig`)

À chaque image (`useFrame`), la caméra :
1. lit les commandes et adoucit le regard ;
2. calcule la vitesse voulue, avec **inertie** (démarrage et freinage progressifs) ;
3. applique les **collisions** (`resolveCollisions`) ;
4. ajoute un très léger balancement de la tête quand on marche ;
5. ajuste l'angle de vue :
   - en portrait sur téléphone, le champ de vision est élargi ;
   - il se resserre un peu quand un objet est ciblé ;
6. cherche le **point d'intérêt le plus proche** et le signale avec `onNearChange`.

Réglages principaux, en haut du fichier : hauteur des yeux 1,7 m, marche 3,2 m/s, course 6 m/s, sensibilité du regard, champ de vision de 68°.

Deux animations sont intégrées :
- **l'arrivée** : la caméra descend en glissant jusqu'à hauteur des yeux (`intro`) ;
- **la sortie** : quand `enterTarget` reçoit une position, la caméra se tourne vers elle, « plonge » dedans en élargissant le champ, puis appelle `onEnterComplete`. C'est ainsi qu'on entre dans une porte du hall et qu'on sort d'une salle.

### Les collisions (`movement.js`)

Elles restent volontairement simples, sans moteur physique :
- la salle est un **cercle** (`radius`) ou un **rectangle** (`rect`) ;
- les obstacles sont des **cercles** (`{ x, z, radius }`) : le visiteur est repoussé hors de chacun d'eux ;
- le visiteur lui-même est un cercle de 0,35 m.

Ces fonctions sont pures : on peut les tester sans navigateur.

## 7. Le rendu : pourquoi ça brille

- **Le halo « néon »** : `SceneEffects` ajoute un effet Bloom qui ne fait briller **que** les couleurs plus fortes que 1,0. Pour qu'un élément brille :

  ```jsx
  <meshBasicMaterial color={neon('#2ee6ff', 3)} toneMapped={false} />
  ```

  - Intensité entre 1 et 1,5 : léger reflet.
  - Intensité entre 2 et 4 : vrai néon.
  - `toneMapped={false}` est indispensable, sinon la couleur est ramenée sous 1.
- **Les ambiances** : chaque salle a sa couleur de fond, son brouillard et une lumière d'ambiance (`hemisphereLight`), réglés dans `registry.js`.
- **Les sols animés** sont de petits shaders GLSL (circuits imprimés dans la salle IA, par exemple). Leur temps avance avec `useShaderTime` ou directement dans `useFrame`.
- **Les éléments répétés** (bandes lumineuses, pilastres) utilisent `instancedMesh` : une seule commande de dessin pour des dizaines de copies.
- **Le hasard est reproductible** : `seeded(nombre)` donne la même disposition (étoiles, pierres de Go…) à chaque visite. Ça évite aussi `Math.random()` pendant le rendu React.
- **Les textes en 3D** passent par `CanvasLabel` :
  - le texte est dessiné sur un canvas 2D avec les polices du site, puis appliqué comme une image sur un plan ;
  - c'est le navigateur qui met en forme le texte, donc **l'arabe s'affiche correctement** ;
  - aucune police n'est téléchargée depuis un autre site.

## 8. Les interactions

- **Survol et clic** : les objets 3D reçoivent `onPointerOver` et `onClick` grâce à React Three Fiber.
  - Pour ne pas confondre un clic avec la fin d'un glissement, le clic est ignoré si la souris a bougé de plus de 6 pixels : `event.delta > 6`, ou `isClick(event)` dans `shared.js`.
  - Chaque objet a une **zone de clic invisible plus grande**, pour viser facilement au doigt.
- **Proximité** : le point le plus proche (moins de 3,2 m) est mis en avant. Un panneau HTML apparaît avec « Ouvrir la fiche » et l'indication « appuyez sur E ».
- **Hotspots** : `Hotspot.jsx` est une perle lumineuse qui pulse et fait toujours face au visiteur (`Billboard`). Son titre apparaît quand il est actif. Le texte détaillé s'affiche dans un panneau HTML, avec des flèches précédent / suivant.
- **Pièce maîtresse qui se tourne vers le visiteur** : `useFaceVisitor` la fait tourner jusqu'à ce que le point choisi soit face à la caméra.
- **La liste « Tout voir »** : on peut ouvrir n'importe quelle fiche **sans marcher**. C'est important pour l'accessibilité.

## 9. Transitions, performances et solutions de secours

- **Transitions d'entrée** (`HallTransition.jsx`) : six animations dessinées en canvas 2D par-dessus la scène pendant qu'elle se charge : numérique, voyage spatial, organique, holographique, mécanique, architecturale. Un minuteur de secours révèle la salle même si l'animation se bloque.
- **Chargement à la demande** : Three.js n'est téléchargé que si l'on visite une salle en 3D (`lazy(() => import(...))`). La première page reste légère.
- **Économies d'énergie** :
  - sur téléphone et sur les petites machines : résolution réduite (`dpr`), moins de particules, pas de reflets ;
  - sur les machines très faibles (2 cœurs ou moins) : pas d'effets d'image du tout ;
  - quand une fiche est ouverte, la scène **arrête de se dessiner** (`frameloop="never"`).
- **Solutions de secours** :
  - pas de WebGL (`isWebGLAvailable()`) → vue 2D ;
  - erreur 3D → un `ErrorBoundary` affiche la vue 2D avec un message ;
  - contexte WebGL perdu (mémoire saturée sur un téléphone) → même solution ;
  - le visiteur peut aussi choisir **« Vue sans 3D »**.
- **« Réduire les animations »** : rotations, balancement de tête, glissades et transitions sont coupés, et la caméra se déplace instantanément.

## 10. Intégrer le système dans un autre projet

### Étape 1 — copier les fichiers

Copiez `scenes/core/` en entier. Ensuite, selon le besoin :
- **juste se promener dans un espace 3D** : `scenes/core/` suffit, plus `components/interactive/TouchJoystick.jsx` pour les téléphones ;
- **des salles d'exposition complètes** : ajoutez aussi `scenes/halls/` et `scenes/artifacts/`, plus `data/halls.js` et `data/artifacts.js`, à adapter à votre contenu.

### Étape 2 — adapter les dépendances au projet HUMANITY 2046

Quelques fichiers importent des éléments propres au musée. À remplacer par les vôtres :

| Dans le musée | À remplacer par |
|---|---|
| `t('clé')` (traductions, `useI18n`) | vos textes, ou votre système de traduction |
| `useSettings()` (`reducedMotion`, `view3D`) | `window.matchMedia('(prefers-reduced-motion: reduce)').matches` et votre propre réglage |
| polices « Orbitron », « Space Grotesk », « IBM Plex Sans Arabic » (`fonts.js`) | les polices de votre site |
| composants `Button`, `GlassPanel`, `ContentBadge` | vos composants d'interface |

### Étape 3 — un exemple minimal qui marche

Une pièce ronde où l'on se promène, avec une colonne lumineuse au centre. C'est le cœur du système, sans le contenu du musée.

```jsx
import { useMemo, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { createInputState } from './scenes/core/input'
import { useInputListeners } from './scenes/core/useInputListeners'
import { FirstPersonRig } from './scenes/core/FirstPersonRig'
import { SceneEffects } from './scenes/core/SceneEffects'
import { neon } from './scenes/core/neon'
import { TouchJoystick } from './components/interactive/TouchJoystick'

const ROOM_RADIUS = 10
const BOUNDS = { radius: ROOM_RADIUS - 0.4, obstacles: [{ x: 0, z: 0, radius: 1.2 }] }
const SPAWN = { x: 0, z: 6, yaw: 0 }
const POINTS = [{ x: 0, z: 0, id: 'centre', radius: 1.2 }]

export function MaSalle() {
  const input = useMemo(() => createInputState(), [])
  const surfaceRef = useRef(null)
  useInputListeners(input, surfaceRef, () => console.log('Touche E'))

  return (
    <div ref={surfaceRef} style={{ position: 'fixed', inset: 0, touchAction: 'none' }}>
      <Canvas camera={{ fov: 68, near: 0.1, far: 200 }}>
        <color attach="background" args={['#04060d']} />
        <fog attach="fog" args={['#04060d', 12, 40]} />
        <ambientLight intensity={0.4} />
        <hemisphereLight args={['#2ee6ff', '#04060d', 0.5]} />

        {/* Sol et murs */}
        <mesh rotation-x={-Math.PI / 2}>
          <circleGeometry args={[ROOM_RADIUS, 64]} />
          <meshStandardMaterial color="#0b1430" />
        </mesh>
        <mesh position-y={3}>
          <cylinderGeometry args={[ROOM_RADIUS, ROOM_RADIUS, 6, 64, 1, true]} />
          <meshStandardMaterial color="#101a3a" side={1 /* BackSide : on voit l'intérieur */} />
        </mesh>

        {/* Colonne néon au centre */}
        <mesh position-y={1.5}>
          <cylinderGeometry args={[0.8, 0.8, 3, 48]} />
          <meshBasicMaterial color={neon('#2ee6ff', 2.5)} toneMapped={false} />
        </mesh>

        <FirstPersonRig
          input={input}
          spawn={SPAWN}
          bounds={BOUNDS}
          points={POINTS}
          nearDistance={3}
          onNearChange={(index) => console.log(index === null ? 'loin' : 'près du centre')}
        />
        <SceneEffects bloomIntensity={0.9} />
      </Canvas>

      {/* Joystick sur téléphone, toujours à droite */}
      <div style={{ position: 'absolute', right: 20, bottom: 80 }}>
        <TouchJoystick input={input} label="Se déplacer" />
      </div>
    </div>
  )
}
```

Points à respecter :
- **`surfaceRef` doit entourer le `<Canvas>`** : c'est lui qui reçoit les glissements pour regarder.
- **`touchAction: 'none'`** (ou la classe Tailwind `touch-none`) empêche le téléphone de faire défiler la page pendant qu'on regarde autour de soi.
- **Les réglages du `<Canvas>` (`camera`, `gl`, `dpr`) doivent être des constantes** définies hors du composant. Un nouvel objet à chaque rendu React fait redimensionner le canvas, ce qui provoque un clignotement.
- `TouchJoystick` utilise des classes Tailwind (`glass`, `rounded-full`…) : remplacez-les par vos styles si vous n'utilisez pas Tailwind.

## 11. Ajouter une nouvelle salle (dans HUMANITY 2046 ou en partant de ce modèle)

1. **Données** : ajoutez la salle dans `data/halls.js` (`id`, `number`, `accent`, `icon`, `transition`, `walkable: true`, `hotspots`), puis ses 4 objets dans `data/artifacts.js`.
2. **Textes** : ajoutez les clés `halls.<id>`, `artifacts.<objet>`, `hotspots.<id>.<point>` et `centerpiece.<id>` dans les 3 fichiers de langue.
3. **Plan** : créez `scenes/halls/<id>/layout.js` :

   ```js
   import { createHallLayout } from '../createHallLayout'
   export const LAYOUT = createHallLayout('<id>', { centerRadius: 1.5 })
   ```

4. **Décor** : créez `scenes/halls/<id>/<Nom>HallRoom.jsx`, qui reçoit `{ layout, reducedMotion, lowPower, activeHotspot, onHotspot, mode, t, lang, dir }`. Prenez `ai/AiHallRoom.jsx` comme modèle :
   - un ciel (grande sphère vue de l'intérieur, `side={BackSide}`) ;
   - un sol, des murs (cylindre ouvert, `BackSide`), des bandes lumineuses ;
   - la pièce maîtresse au centre, avec ses `<Hotspot>`.

   Laissez libre l'**angle de la sortie** (`layout.exitAngle`) : pas de décor devant le portail.
5. **Enregistrement** : ajoutez la salle dans `HALL_CONFIGS` de `scenes/halls/registry.js` : `Room`, `layout`, `background`, `fog`, `hemisphere`, `bloom`.
6. **Hall d'accueil** : les portes sont calculées à partir de `HALLS` (`scenes/lobby/layout.js`). Avec 7 salles ou plus, il faut changer l'écart entre les portes (60° aujourd'hui).

## 12. Créer un nouvel objet 3D

Un objet est un composant React qui :
- tient dans une **boîte d'environ 1,6 m**, centrée sur l'origine, pour aller sur un socle comme dans la fiche ;
- reçoit `animate` (faux si le visiteur a demandé moins d'animations) ;
- est construit avec des formes simples (`boxGeometry`, `cylinderGeometry`, `torusGeometry`…) et `neon()` pour les parties lumineuses.

```jsx
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { neon } from '../core/neon'

export function MonObjet({ animate = true }) {
  const ring = useRef(null)
  useFrame((_, delta) => {
    if (animate) ring.current.rotation.z += delta * 0.6
  })
  return (
    <group>
      <mesh>
        <sphereGeometry args={[0.4, 32, 16]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh ref={ring} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.65, 0.02, 8, 96]} />
        <meshBasicMaterial color={neon('#f59e0b', 3)} toneMapped={false} />
      </mesh>
    </group>
  )
}
```

Ajoutez-le ensuite dans `scenes/artifacts/models.js` (par exemple `monObjet: MonObjet`) et indiquez cette clé dans `data/artifacts.js`.

## 13. Pièges connus

- **Libérer la mémoire** : un matériau ou une texture créé à la main (`new MeshBasicMaterial`, `new CanvasTexture`) doit être libéré avec `.dispose()` quand le composant disparaît. Voir `Exhibit.jsx` et `CanvasLabel.jsx`.
- **Uniforms de shader** : React Three Fiber copie les `uniforms` dans le matériau. Il faut donc faire avancer `mesh.material.uniforms.uTime`, pas l'objet passé en props.
- **Changement d'onglet** : le temps écoulé entre deux images est limité à 0,1 s. Sinon, au retour sur l'onglet, le visiteur ferait un bond à travers les murs.
- **Touches bloquées** : toutes les touches sont relâchées quand la fenêtre perd le focus (`blur`).
- **Saisie de texte** : le déplacement est ignoré quand on tape dans un champ ou qu'une fenêtre modale est ouverte (`keyboardIsBusy`).
- **Un seul canvas plein écran à la fois** : chaque canvas consomme de la mémoire graphique. La fiche d'un objet a son propre petit canvas, et la scène principale est mise en pause pendant ce temps.

## 14. Pour aller plus loin

- `frontend/src/scenes/lobby/` : le hall d'accueil (6 portes, globe holographique, frise 2006–2046) utilise exactement le même cœur (`FirstPersonRig`, `SceneEffects`).
- `frontend/src/test/movement.test.js` : exemples de tests des calculs de déplacement.
- `docs/ARCHITECTURE.md` et `README.md` : l'architecture générale du site et du serveur.
