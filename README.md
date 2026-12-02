# NF-web

Personal portfolio with static Portuguese and English pages built in Astro. See [STACK.md](./STACK.md) for the technology stack.

```mermaid
flowchart TD
    Routes[Portuguese and English routes] --> Layout[Shared layout and metadata]
    Routes --> Hero[Shared hero]
    Routes --> Sections[Portfolio sections and React islands]
    Hero --> Content[Heading, links and stack chips]
    Hero --> Backdrop[Decorative canvas]
    Backdrop --> Runtime[Graph generation, motion and frame scheduling]
```

```sh
rtk npm ci
rtk npm run dev
rtk npm test
rtk npm run build
```
