# NF-web

Personal portfolio with static Portuguese and English pages built in Astro. See [STACK.md](./STACK.md) for the technology stack.

```mermaid
flowchart TD
    Routes[Portuguese and English routes] --> Layout[Shared layout and metadata]
    Routes --> Hero[Shared hero]
    Routes --> Sections[Portfolio sections and React islands]
    Hero --> Content[Heading, links and stack chips]
    Hero --> Backdrop[Decorative canvas]
    Backdrop --> Runtime[Static dots and mouse-driven ripples]
    Sections --> Expertise[Expertise constellation, cards and controls]
    Expertise --> Diagram[Interactive 2D diagram]
    Expertise --> Orbit[Browser-loaded WebGL scene]
```

```sh
rtk npm ci
rtk npm run dev
rtk npm test
rtk npm run build
```
