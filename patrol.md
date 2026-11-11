Plague Patrol
A global monster-hunting game powered by real disease outbreak data.

Plague Patrol turns real-world disease outbreaks into a cooperative Halloween-themed game. Players join a worldwide patrol, explore an interactive map of outbreaks, and see threats such as Ebola, cholera, malaria, and dengue represented as distinct monsters.
How it works
- Explore the world: Discover emerging and ongoing outbreaks on a map using information from credible public-health sources.
- Enter the battlefield: Zoom into an outbreak to see an animated, sprite-based scene with monsters, responders, and defenders. The scene reflects available outbreak information rather than inventing a real-world outcome.
- Join the patrol: Choose a threat to follow and see what verified response organizations need.
- Help in the real world: Support relevant organizations through official donation campaigns, awareness resources, approved volunteer opportunities, or other documented requests.
- Follow the response: Return to see new outbreak updates, community participation, and progress reported by public-health sources.
Game experience
Plague Patrol should feel like a polished, playful monster-hunting game rather than a medical dashboard. Its visual identity uses Halloween-inspired environments, recognizable monster designs, animated pixel-art fighters, and lively battle scenes. Players should be able to navigate smoothly between a planet-wide view and local encounters on desktop and mobile.

The battles are visual representations of real events, not claims that individual clicks or donations eliminate infections. Player contributions are tracked separately from changes in real-world outbreak statistics.
Technology and architecture
Plague Patrol is built in TypeScript throughout. The frontend uses Vite + React for the interface, PixiJS for sprites and animated battles, and MapLibre GL JS for the interactive world map.

A lightweight Node.js/TypeScript backend will collect, validate, and cache outbreak data, handle scheduled updates, player accounts, campaigns, and shared participation. PostgreSQL stores persistent data. Donations initially link to official, verified organizations rather than being processed by Plague Patrol.

The first prototype can use sample outbreak data and run entirely in the browser. Live feeds and shared player features can be added after the core map and battle experience works. Game actions must never be represented as verified reductions in infections.
Development with Kiro
Plague Patrol is being built and directed with Kiro, using its spec system to organize structured feature development. The workflow defines requirements, designs the implementation, breaks work into tasks, and guides development feature by feature. Kiro supports the process from planning and architecture through implementation and refinement.
Goal
Make global outbreaks understandable and visible, while giving people an engaging way to discover credible response efforts and contribute to organizations working on the ground.