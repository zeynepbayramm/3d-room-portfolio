<div align="center">

# Zeynep's Room

**An interactive 3D room portfolio you walk into instead of scroll through.**

![Next.js 16](https://img.shields.io/badge/Next.js-16-1f1f1f?style=flat&logo=nextdotjs)
![React 19](https://img.shields.io/badge/React-19-4f9fbf?style=flat&logo=react&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.187-3b352e?style=flat&logo=threedotjs)
![React Three Fiber](https://img.shields.io/badge/React_Three_Fiber-9-d98c94?style=flat)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3b78b5?style=flat&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-5ba8a0?style=flat&logo=tailwindcss&logoColor=white)
[![MIT licence](https://img.shields.io/badge/code-MIT-8aa37b?style=flat)](LICENSE)

<img src="docs/images/preview.webp" alt="The camera glides from the whole room to the laptop, the pegboard and the bed, and then the room turns to night" width="100%">

</div>

This is the portfolio of **Zeynep Bayram**, a computer engineering graduate with internships in Android, full-stack and AI development. It is a website, but it has no pages to scroll. You arrive in a bright bedroom with a study corner, and everything about me is on the things in it: projects on the laptop, internships in one of its apps, education in a picture frame, contact details on the phone.

**What you can do here:** look around, click an object to glide over to it, open the apps on the laptop, ask me for a meeting, download my CV, pin a note to the cork board, switch the room to night, and say hello to the teddy bear.

- **Hiring?** Start with the laptop. Projects and internships are two clicks away, and its calendar takes [meeting requests](#asking-for-a-meeting).
- **Building something like this?** Go to [How it was built](#how-it-was-built). The hard parts are explained, with links to the code.

## Contents

- [A tour of the room](#a-tour-of-the-room)
- [The laptop](#the-laptop)
- [Moving around](#moving-around)
- [How it was built](#how-it-was-built)
- [Hard problems, and how they were solved](#hard-problems-and-how-they-were-solved)
- [Design decisions](#design-decisions)
- [Accessibility](#accessibility)
- [Getting started](#getting-started)
- [Changing the content](#changing-the-content)
- [Project structure](#project-structure)
- [Status and next steps](#status-and-next-steps)
- [Use and credit](#use-and-credit)

## A tour of the room

| | |
| --- | --- |
| <img src="docs/images/tour-laptop.jpg" alt="The laptop with the Projects window open"> | <img src="docs/images/tour-about.jpg" alt="The pegboard with a short introduction and tool labels"> |
| **💻 Laptop: projects and internships**<br>A small desktop with folders, windows and eight apps. | **📌 Pegboard: about me**<br>A short introduction, the tools I use and my volunteer work, pinned above the desk. |
| <img src="docs/images/tour-education.jpg" alt="Two framed certificates on a shelf between plants"> | <img src="docs/images/tour-contact.jpg" alt="A phone on the desk that shows contact links"> |
| **🎓 Picture frames: education**<br>My degree with its grade average and my certificates, with a grant and a mentoring event in the smaller frame. | **📱 Phone: contact**<br>E-mail, LinkedIn, GitHub and my CV. The links work, as they would on a phone. |
| <img src="docs/images/tour-notes.jpg" alt="An empty cork board with a paper that invites the first note"> | <img src="docs/images/tour-bed.jpg" alt="A bed with a teddy bear, pillows and a lamp"> |
| **📝 Cork board: visitors' notes**<br>Choose a paper colour, write a few words and pin them up. | **🧸 Bed: the teddy bear**<br>There is nothing to read here. Click the bear, and it waves. |

### Day and night

The switches on the wall and the bedside lamp turn day into evening. The sun fades, the window goes blue, and the lamps carry the room.

| Day | Night |
| --- | --- |
| <img src="docs/images/room-day.jpg" alt="The room in daylight"> | <img src="docs/images/room-night.jpg" alt="The same room at night, lit by lamps"> |

### While you wait

A hand-drawn peony opens from its bud and then sways a little. It is small and quiet on purpose, so it suits a short wait and a long one.

<img src="docs/images/opening.gif" alt="Opening animation: a hand-drawn pink peony opens above the word loading" width="340">

## The laptop

The screen is not a picture. It is live HTML with windows you can move, resize, minimise and maximise.

<img src="docs/images/laptop-apps.jpg" alt="Eight windows: Projects, Experience, About, Notes, Terminal, Calendar, Calculator and Settings" width="100%">

| App | What it does |
| --- | --- |
| **Projects** | A folder for each project: what it does, how it works, pictures and, where it is public, the code |
| **Experience** | Internships as a timeline |
| **About** | Introduction, education and contact in one window |
| **Notes** | A notepad that stays in your own browser |
| **Terminal** | Try `help`, `projects`, `open 1`, `theme dark` or `meeting`, which opens the calendar |
| **Calendar** | Shows the month and takes meeting requests |
| **Calculator** | Works with the mouse and the keyboard |
| **Settings** | Light or dark windows, and four wallpapers |

The search in the menu bar finds apps, projects and internships, also by technology.

### Reading about a project

<img src="docs/images/project-pages.jpg" alt="Two project pages: Hoopsie with a phone screenshot, and DocQuorum with a drawing that explains how it works" width="100%">

Each page starts with what the project does and for whom, then shows one technical decision or result worth talking about. Features, technologies, pictures and the link to the code follow.

### Asking for a meeting

<img src="docs/images/meeting.jpg" alt="The calendar with open days on the left and their times on the right, and the form that follows with a name and a topic" width="100%">

A pink note in the opening view leads straight to the calendar. Days with open times are tinted. Pick one, choose a 30-minute time beside it and say what it is about. The calendar writes the request as an e-mail that you read and send yourself, so the site keeps nothing about you. If no mail program opens, the text can be copied.

- **It is a request, not a booking.** A meeting is set once I confirm it.
- **Times are shown on your own clock.** Visitors in another time zone also see what the time is in Istanbul.
- **The open hours are in one place**, at the top of [`meetingRules.ts`](src/lib/meetingRules.ts): weekdays, hours, length, notice and how far ahead.

## Moving around

| Input | What happens |
| --- | --- |
| Click an object or an icon in the dock | The camera glides there |
| Drag the room | It names the place in that direction; let go to travel there |
| Scroll or pinch in / out | Goes to the place under the pointer / one step back |
| <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> | Move to a neighbouring place |
| <kbd>Esc</kbd> | Closes what is open, then steps back |
| Move the mouse | The view leans a little towards it |

It works on phones too. The furniture is the same, the framing is made for an upright screen, and windows on the laptop open over the whole page.

<img src="docs/images/phone.jpg" alt="The room and the laptop on a phone screen" width="480">

## How it was built

The site is a Next.js app with one main page. React Three Fiber draws the room, plain HTML handles everything that is meant to be read or typed into, and one content file feeds both.

```mermaid
flowchart LR
  content["portfolio.ts<br/>all the text"] --> objects["Papers, frames, phone<br/>drawn on canvas"]
  content --> desktop["Laptop desktop<br/>live HTML"]
  input["Clicks, dock, keys"] --> focus["Current place"]
  focus --> camera["Camera path"]
  config["config/<br/>layout, light, stops"] --> camera
  config --> room["3D room"]
  camera --> room
  objects --> room
  desktop -. "lined up every frame" .-> room
```

| Area | Tools |
| --- | --- |
| App | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| 3D | Three.js, React Three Fiber, drei, postprocessing |
| Asset pipeline | glTF Transform, meshoptimizer, sharp |
| Optional server | Cloudflare Pages Functions, D1, Turnstile, Resend |

### From the first byte to the first click

1. **The page arrives with the peony already in it.** The opening screen is HTML and CSS, so it shows before any script has loaded.
2. **The room loads behind it.** Models, textures and the 3D code come in, while background workers build the heavy shapes. The furniture is merged into a few large meshes.
3. **Shaders are compiled in advance**, so the first camera move doesn't stutter.
4. **The curtain opens once the room has really been drawn**, while the camera walks in from the door.
5. **You click the laptop.** The click changes one shared value, the current place. The camera plans a way around the furniture and glides there, and the live desktop fades in over the screen.
6. **You read, and the room rests.** Drawing pauses until something moves again.

## Hard problems, and how they were solved

### 1. Travelling through a room, not zooming into a picture

**Problem.** Moving a camera in a straight line sends it through the bed. Enlarging the picture avoids that, but then the room feels like a slideshow.

**Solution.** The floor is divided into 10 cm cells, and an A* search finds the shortest way around the furniture. The route is straightened and turned into a smooth curve. Movement follows a critically damped spring, which slows down softly, never overshoots and behaves the same at any frame rate. Position and gaze share one progress value, so the camera turns while it walks and arrives facing the object. Click somewhere else on the way, and it keeps its pace.

→ [`cameraPath.ts`](src/lib/cameraPath.ts), [`CameraRig.tsx`](src/components/room/CameraRig.tsx), [`stops.ts`](src/config/stops.ts)

### 2. A computer inside a computer

**Problem.** Text painted onto a 3D surface goes soft up close, and you can't click its buttons, type into it or read it with a screen reader.

**Solution.** The desktop is ordinary HTML. On every frame, the position and edges of the 3D screen are projected through the camera, and the result becomes a CSS `matrix3d` that puts the page exactly over the laptop. From across the room, a canvas picture of the same desktop takes its place. Both read their sizes from one file, so one fades into the other.

→ [`ScreenLink.tsx`](src/components/mac/ScreenLink.tsx), [`useDesktopTexture.ts`](src/components/mac/useDesktopTexture.ts), [`metrics.ts`](src/components/mac/metrics.ts)

### 3. Shadows that vanished

**Problem.** Nothing in the room moves much, so redrawing the shadows on every frame is a waste. But when three.js updated them by itself, the page could end up with no shadows at all. The ambient occlusion pass draws the scene a second time with most objects hidden, and the shadows were rebuilt from that empty scene.

**Solution.** Automatic updates are off. Shadows are requested once, inside the first real frame, and then kept.

→ [`RoomExperience.tsx`](src/components/RoomExperience.tsx)

### 4. Night without a second room

**Problem.** Switching lights on and off makes three.js rebuild shaders, which causes a visible hitch.

**Solution.** No light is ever added or removed. One value runs from 0 (day) to 1 (night), and every lamp, material and sheet of paper blends its own strength and colour by it. Paper gets brighter at night so that text stays readable.

→ [`dayNight.ts`](src/lib/dayNight.ts), [`Lighting.tsx`](src/components/room/Lighting.tsx), [`PaperMaterial.tsx`](src/components/room/content/PaperMaterial.tsx)

### 5. Showing what is clickable without covering the room in labels

**Problem.** Visitors need to know what they can click, but name tags would turn a room into a menu.

**Solution.** A thin white frame appears around an object when it is pointed at or reached with the keyboard. It is an SVG on top of the page, so it adds nothing to the 3D drawing. A soft shade keeps it visible on white walls. Objects can also slide under a mouse that stands still while the camera moves, so the room looks again when the view settles.

→ [`ClickSigns.tsx`](src/components/ClickSigns.tsx), [`SignTracker.tsx`](src/components/room/SignTracker.tsx), [`HoverCheck.tsx`](src/components/room/HoverCheck.tsx)

### 6. Small objects that don't look like building blocks

**Problem.** The first glasses, headphones and phone were put together from rings, tubes and spheres. From the door they passed. Up close they looked like toys, because real objects change thickness, have rounded edges and touch what they lie on.

**Solution.** One function pulls a rounded cross-section along a curve, and the section can change on the way. It makes the rims, the temples that widen behind the ear, the padded headband, the brass hook, and the phone's metal frame and bent stand. Cushions and ear cups are turned like on a lathe. Frames this thin fall through the room's shadow map, so their contact shadow is painted from the lines where they touch the surface.

→ [`sweep.ts`](src/lib/sweep.ts), [`Glasses.tsx`](src/components/room/Glasses.tsx), [`Headphones.tsx`](src/components/room/Headphones.tsx), [`Phone.tsx`](src/components/room/Phone.tsx), [`SoftShadow.tsx`](src/components/room/SoftShadow.tsx)

### 7. A detailed room that stays light

**Problem.** Fur, leaves, books and reflections are heavy to download and heavy to draw.

**Solution.**

- **Write it, don't download it.** The teddy's curls, the peonies, the linen weave and the papers on the wall are generated in the browser. Fixed random seeds make the room look the same on every visit.
- **Compress the rest.** The pipeline turns about 56 MB of original models and textures into about 9 MB of WebP and meshopt files, and a visit loads only what the room uses.
- **Draw fewer things.** Furniture that never moves is merged by material. Plain painted surfaces share one material, and their colour travels with the vertices.
- **Draw less often.** Drawing pauses once the camera has settled.
- **Give up sharpness first.** If movement is measured to be slow, fewer pixels are drawn while the camera moves. At rest, the picture is always sharp.

| Measured | Result |
| --- | --- |
| First visit, everything included | 6.2 MB (production build, local server) |
| From opening the page to seeing the room | 3.2 to 3.4 s, down from 5.0 s (same laptop, local server) |
| Camera movement at high quality | about 67 frames per second (one Windows laptop, plugged in) |

→ [`teddy.ts`](src/lib/teddy.ts), [`batch.ts`](src/lib/batch.ts), [`FramePacer.tsx`](src/components/room/FramePacer.tsx), [`optimize-assets.mjs`](scripts/optimize-assets.mjs)

### 8. Loading a room without freezing the page

**Problem.** Writing shapes instead of downloading them has a price: thousands of curls and petals have to be calculated on the visitor's computer. Done on the page itself, that work stopped the opening animation for seconds.

**Solution.** Each heavy shape is a recipe that up to three background workers cook while the rest is still downloading. The page itself only does what it has to, in small portions with pauses between them: it puts up the furniture, compiles the shaders and sends the textures to the graphics card. If a browser refuses workers, the page cooks the shapes itself and the room still opens.

→ [`recipes.ts`](src/lib/shapes/recipes.ts), [`kitchen.ts`](src/lib/shapes/kitchen.ts), [`portions.ts`](src/lib/portions.ts), [`Warmup.tsx`](src/components/room/Warmup.tsx)

<details>
<summary><b>What computers and phones each get</b></summary>

<br>

| | Computers | Phones and data saver |
| --- | --- | --- |
| Floor | Blurred reflections | Shared environment light |
| Screen effects | Ambient occlusion, bloom, motion blur | None |
| Sharpness limit | 1.5 × | 1.25 × |

Add `?q=low` or `?q=high` to the address to force one of them. The settings are in [`render.ts`](src/config/render.ts).

</details>

<details>
<summary><b>How the optional server for shared notes and meeting requests works</b></summary>

<br>

By default, a note stays in the visitor's own browser, and the site needs no server. Shared notes can be switched on at build time:

```mermaid
flowchart LR
  form["Visitor writes a note"] --> check["Server checks it<br/>rules, limits, robot test"]
  check --> wait["Saved, not public"]
  wait --> mail["Mail to the owner"]
  mail --> review["/review page<br/>with password"]
  review --> board["Shown on the board"]
```

The browser and the server share one set of rules. Network addresses are stored only in scrambled form. The link in the mail approves nothing by itself, because mail programs open links on their own.

Meeting requests take the same road when the server is on: checked, saved, mailed to the owner, then accepted or declined on `/review`. Two meetings can't be accepted for the same time. The server never writes to visitors. An answer opens as a prepared e-mail that the owner reads and sends, so the form can't be used to send mail to strangers. Requests older than 30 days past their date are cleared out when the next one arrives.

This part has been tested locally with stand-in services and is not online. Setup: [NOTES-SERVER.md](NOTES-SERVER.md). Code: [`notesApi.ts`](server/notesApi.ts), [`meetingsApi.ts`](server/meetingsApi.ts), [`common.ts`](server/common.ts).

</details>

## Design decisions

- **Content belongs to objects.** There are no pop-up panels with text over the room. If something is worth saying, a thing in the room says it.
- **The content matters more than the room.** The room is small, 3.6 × 4.4 m, so nothing is far away and every glide is short.
- **Airy, with warmth in the right places.** Daylight is neutral. Warmth comes from the lamps and the wood, with one pastel pink wall to keep the white from feeling cold.
- **Nothing on the laptop is fake.** An app or menu item that does nothing would break the spell, so there are none.
- **Quiet by default.** No sound, no "enter" button and no extra waiting time.

## Accessibility

- Every place can be reached with the keyboard, and focus gets the same frame as the mouse.
- Clickable things in the 3D scene have real buttons with names for screen readers.
- The laptop, the menus and the note form are HTML, with labelled windows and controls.
- With reduced motion, the camera goes straight to its place without the glide, motion blur is off, and the opening peony stands still.

## Getting started

You need Node.js 20.9 or newer.

```bash
git clone https://github.com/zeynepbayramm/3d-room-portfolio.git
cd 3d-room-portfolio
npm ci
npm run dev
```

Then open <http://localhost:3000>. Nothing else is needed: no keys, no accounts.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Makes a production build |
| `npm start` | Serves the production build |
| `npm run typecheck` | Checks the types; run `npm run build` once before it, which generates some of them |
| `npm run assets` | Rebuilds `public/` models and textures from `assets-src/` |

## Changing the content

Everything the room says is in one file, [`src/content/portfolio.ts`](src/content/portfolio.ts).

```ts
{
  name: "Memory Game",
  summary: "A command-line memory game.",
  tech: ["C"],
  codeUrl: "",        // empty: the room leaves it out
  image: "",          // e.g. "/content/memory-game.webp"
}
```

- An empty string or an empty list hides that field.
- Text in `[square brackets]` gets a yellow marker in the room, so unfinished text can't pass as real.
- Furniture and sizes are in [`room.ts`](src/config/room.ts), colours in [`palette.ts`](src/config/palette.ts), and light and effects in [`render.ts`](src/config/render.ts).

## Project structure

<details>
<summary><b>Show the folders</b></summary>

<br>

```
src/
  app/                         pages: the room, and /review for the optional server
  components/
    room/                      furniture, lights, camera and screen effects
      content/                 what is written on the objects
    mac/                       the laptop's desktop
      apps/                    its eight apps
    peony/                     the hand-drawn loading animation
  config/                      layout, colours, rendering and camera stops
  content/portfolio.ts         all portfolio text
  lib/                         geometry, textures, camera path, shared state
server/, functions/, migrations/   optional server for shared notes and meetings
scripts/                       asset pipeline and drawing generator
assets-src/                    original models and textures
public/                        compressed files the site loads
docs/images/                   pictures in this README
```

</details>

## Status and next steps

The room is complete and runs locally. It is not online yet.

- [ ] Put the site online and add the link here
- [ ] Add dates and links to the certificates
- [ ] Try it on real phones and on slower computers

## Use and credit

You are welcome to learn from this project and to build your own room with its code. If it helped you, please credit **Zeynep Bayram** and link back to this repository, for example:

> Based on [Zeynep's Room](https://github.com/zeynepbayramm/3d-room-portfolio), a 3D room portfolio by Zeynep Bayram.

For articles and papers, GitHub's "Cite this repository" button gives a ready-made reference from [CITATION.cff](CITATION.cff).

**Licence.** The code is under the [MIT licence](LICENSE), which asks you to keep the copyright notice. It does not cover my CV, the personal texts in `src/content/`, the project pictures in `public/content/`, or my name and likeness. Please replace those with your own.

**Models, textures and font.** The 3D models and textures are CC0 assets from [Poly Haven](https://polyhaven.com), the handwriting font is Caveat, under the SIL Open Font License, and the menu icons are from the Solar set by 480 Design, under CC BY 4.0. Every author is listed in [CREDITS.md](CREDITS.md).

---

Made by **Zeynep Bayram** · [LinkedIn](https://www.linkedin.com/in/zeynep-bayram-9112292b4/) · [GitHub](https://github.com/zeynepbayramm)
