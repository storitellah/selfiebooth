# Ghost Studio · Selfie Studio booth redesign · decisions

## Brief (Phase 0, 27 Dec 2026)
- Product: Selfie Studio, live browser photo booth (selfiebooth.pages.dev), repo storitellah/selfiebooth.
- Fixed by owner: one page, no vertical scroll, fits 14" MacBook (~1512x860 viewport) and phones (393x852);
  hand-drawn booth look, professional not whimsical; auto Wi-Fi/Bluetooth printing; 108 templates,
  50 looks incl. Snapseed-style, 22 frames, draggable stickers; zero dependencies; Cloudflare Pages.
- No analytics exist (privacy by design) -> research from competitors and owner observation.

## Owner answers
- Phase 2 in a real Figma file: owner will connect the Figma connector.
- Direction: three competing concepts (3-5 screens each), owner picks winner.
- Pacing: gate every phase.
- Signature moment: the printed strip drops out of the booth's slot on screen after shooting.

## Log
- Phase 0: plan approved (vanilla JS stays; engine modules untouched; studio/references git-ignored).
- Phase 1: market teardown written (01-market-research.md); ui-catalogue has thin photo-booth coverage, closest patterns pulled.
- Phase 1: three blind concept agents started — A technical pen drawing, B editorial ink-and-wash, C street booth at night.
- Note: this session's network refuses Figma's host (the Figma MCP failed with a proxy 403), so Phase 2 in Figma needs the
  connector added in claude.ai AND the host allowed, or the HTML-boards fallback.
- Figma connector now connected (owner chose "Use Figma"). One plan: Starter team, owner has a View seat (admin role).
  Starter limits (3 design files per team, a View seat may restrict editing) to be checked when Phase 2 creates the file.
- Phase 1 gate: 3 concepts delivered (compare-*.jpg, concepts/index.html). Paper colours are 12 in layout.js, not 13 (brief error). Awaiting owner pick.
- Phase 1: owner picked Concept B (Ink & wash). Direction copied to 02-design-direction.md.
- Phase 2: Figma file created in owner's Starter team: https://www.figma.com/design/B6daL1hugzWZ3JJTYB1xmp (write access confirmed despite View seat). 03-ux-flows.md written.
