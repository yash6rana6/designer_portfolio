# Gallery Portfolio

A fully scroll-driven graphic-designer portfolio.

1. A cut-out PNG of you stands in front of an art-gallery hall.
2. Scroll — you walk into the gallery; the camera glides from artwork to artwork.
3. Every project hangs on the wall as a framed piece you can interact with.

**Stack:** Next.js 15 (App Router) · React 19 · Framer Motion · three.js via @react-three/fiber · TypeScript

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Interactions

| Action | What happens |
| --- | --- |
| Scroll | Walk through the gallery; the camera pauses in front of each piece |
| Drag an artwork | Spin it left / right / tilt it; it springs back when released |
| Click / tap an artwork | Pulls it off the wall in front of you (inspect mode) |
| `←` / `→` keys or on-screen arrows | Jump to the previous / next artwork (switch piece while inspecting) |
| `Esc` or Close | Hang it back on the wall |

## Make it yours

### 1. Your photo
Replace `public/person.png` with your own **transparent-background PNG**
(half-body, roughly 2:3 portrait, ≥ 1000×1500). Any background remover
(remove.bg, Photoshop, Canva) works. The included image is only a placeholder.

### 2. Name, role, contact, projects
Edit `lib/portfolio.ts`:
- `OWNER` — name, role, tagline, email, social links
- `PROJECTS` — add/remove/reorder; each entry becomes one framed artwork.
  The gallery length and scroll timeline adjust automatically.

### 3. Using your own artwork (instead of the generated ones)
In `components/GalleryScene.tsx`, the line

```ts
const textures = useMemo(() => PROJECTS.map((p) => paintArtwork(p)), []);
```

can be swapped for real images:

```ts
import { TextureLoader, SRGBColorSpace } from "three";
const textures = useMemo(
  () =>
    PROJECTS.map((p) => {
      const t = new TextureLoader().load(`/work/${p.id}.jpg`);
      t.colorSpace = SRGBColorSpace;
      return t;
    }),
  [],
);
```

Put your images in `public/work/` named after each project `id`
(e.g. `public/work/solstice.jpg`) and set each project's `w` / `h` in
`lib/portfolio.ts` to match the image's aspect ratio.

## Project map

```
app/              layout, page, global styles
components/
  Experience.tsx  scroll container, hero (Framer Motion), UI overlay, keyboard nav
  GalleryScene.tsx  3D hall, scroll-driven camera, draggable frames (react-three-fiber)
lib/
  portfolio.ts    ← your content
  layout.ts       gallery geometry + scroll timeline
  paint.ts        procedural artwork / floor / contact-wall textures
public/person.png ← your cut-out photo
```
