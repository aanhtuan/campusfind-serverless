---
name: CampusFind
description: "Editorial campus bulletin for finding belongings and arranging safe returns, with light and dark palettes."
colors:
  background: "#121211"
  foreground: "#f1efe9"
  card: "#1a1a18"
  primary: "#efede6"
  primary-foreground: "#1a1916"
  secondary: "#252523"
  muted-foreground: "#b2afa6"
  border: "#31312d"
  input: "#6c685e"
  ring: "#d8bd84"
  success: "#a9d2b2"
  warning: "#e9c985"
  info: "#aec9e5"
  destructive: "#f3a0a4"
typography:
  fontFamily: "Be Vietnam Pro, Segoe UI, sans-serif"
  display:
    fontSize: "clamp(1.75rem, 1.25rem + 1.8vw, 2.25rem)"
    fontWeight: 600
    lineHeight: 1.25
  pageTitle:
    fontSize: "clamp(1.375rem, 1.2rem + .75vw, 1.5rem)"
    fontWeight: 600
    lineHeight: 1.35
  tab:
    fontSize: ".8125rem"
    fontWeight: 600
  metric:
    fontSize: "1.375rem"
    fontWeight: 600
    fontVariantNumeric: "tabular-nums"
rounded:
  panel: ".75rem"
  control: ".5rem"
---

The supplied reference sets the default dark palette, dot texture, split overview and single-column feed. A light palette uses warm paper surfaces and the same semantic status colors. The button in the header switches between them and remembers the choice in the browser. CampusFind keeps its Vietnamese language and separate actions for browsing and posting.

The home and board content use a 1056px maximum width. The home pairs the introduction with four counts of visible reports, then aligns report rows with quick actions. Below 850px these panels stack; below 1024px the header has a compact menu and the home search is available in the hero. The complete board keeps its direct pagination and shareable filters. Its private thumbnails continue to require a verified member session.

Use the semantic surface and status tokens in `src/app/globals.css`. Show status in words as well as color, keep input boundaries and keyboard focus visible, give common controls at least 44px of height, and respect reduced motion. Be Vietnam Pro is self-hosted and supports Vietnamese. Use the same family for headings, navigation, content and counts. Keep message and form input text at 1rem for comfortable reading.
