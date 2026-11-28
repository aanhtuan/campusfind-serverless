---
name: CampusFind
description: "Campus wayfinding for finding belongings and arranging safe returns."
colors:
  background: "#f5f7fa"
  foreground: "#1b293d"
  card: "#ffffff"
  primary: "#2454a4"
  primary-hover: "#1b4285"
  primary-light: "#eaf0fa"
  accent: "#f4c86b"
  accent-light: "#fff5df"
  accent-foreground: "#594213"
  muted: "#edf1f6"
  muted-foreground: "#58677b"
  destructive: "#b32942"
  report-lost: "#9f3348"
  report-lost-light: "#fff0f3"
  location: "#b63f4b"
  border: "#d8e0eb"
  input: "#b6c4d7"
  ring: "#326ac3"
  navy: "#142e51"
typography:
  display:
    fontFamily: "Be Vietnam Pro, Segoe UI, sans-serif"
    fontSize: "clamp(2.5rem, 4.15vw, 3.75rem)"
    fontWeight: 800
    lineHeight: 1.23
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Be Vietnam Pro, Segoe UI, sans-serif"
    fontSize: "clamp(1.75rem, 2.8vw, 2.5rem)"
    fontWeight: 800
    lineHeight: 1.35
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Be Vietnam Pro, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "0em"
  body:
    fontFamily: "Be Vietnam Pro, Segoe UI, sans-serif"
    fontSize: ".875rem"
    fontWeight: 400
    lineHeight: 1.625
    letterSpacing: "0em"
  label:
    fontFamily: "Be Vietnam Pro, Segoe UI, sans-serif"
    fontSize: ".8125rem"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "0em"
rounded:
  sm: ".375rem"
  md: ".625rem"
  lg: ".75rem"
  xl: "1rem"
spacing:
  xs: ".5rem"
  sm: ".75rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2rem"
  section: "5rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.card}"
    rounded: "{rounded.lg}"
    padding: ".625rem 1rem"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.primary-light}"
    textColor: "{colors.primary}"
    rounded: "{rounded.lg}"
    padding: ".625rem 1rem"
    height: "44px"
  button-accent:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-foreground}"
    rounded: "{rounded.lg}"
    padding: ".625rem 1rem"
    height: "44px"
  button-outline:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: ".625rem 1rem"
    height: "44px"
  button-ghost:
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: ".625rem 1rem"
    height: "44px"
  button-destructive:
    backgroundColor: "{colors.destructive}"
    textColor: "{colors.card}"
    rounded: "{rounded.lg}"
    padding: ".625rem 1rem"
    height: "44px"
  input:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: "0 .875rem"
    height: "44px"
  discovery-card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
---
# Design System: CampusFind

## Overview

**Creative North Star: "Campus Wayfinding"**

CampusFind uses campus wayfinding as its visual metaphor: a cool white ground, deep blue actions, navy reading panels and amber route endpoints. The interface pairs a readable Vietnamese typeface with fine rules and direct, labeled controls. Headings describe tasks or information; practical instructions replace sentimental banners and slogans.

Open reading areas give search and reporting room to breathe; denser account and discovery areas use aligned rows, clear borders and concise metadata. The same visual language carries from public search into private verification and handover.

**Key Characteristics:**
- Light working surfaces with strong slate text and actions.
- Be Vietnam Pro with Vietnamese glyph coverage and clear weight hierarchy.
- Fine dividers and restrained curves instead of decorative elevation.
- Visible keyboard focus, mobile reflow and reduced motion.

## Colors

Deep blue actions and an amber accent sit within a pale, blue-tinted neutral field. Frontmatter values are normative; CSS custom properties in `src/app/globals.css` are the implementation source.

### Primary

- **Deep blue action:** primary buttons, links, icons and selected navigation. Primary-hover deepens interaction; primary-light provides quiet secondary surfaces.
- **Navy:** the home reporting board and authentication information panel carry white text and pale blue supporting text.

### Secondary

- **Route amber:** accent buttons, route endpoints and selected text highlights. Accent-foreground supplies its dark readable ink; accent-light is the quiet companion token.

### Neutral

- **Cool white:** background around white cards and working surfaces.
- **Slate ink:** foreground headings and body copy.
- **Quiet slate:** muted surfaces and muted-foreground supporting text.
- **Fine rule:** border separates sections; input is the stronger field boundary; ring supplies keyboard focus.

Destructive red is reserved for errors and destructive actions. Existing report and workflow badges additionally use distinct rose, emerald, amber, sky and slate status palettes with written labels.

**The Action Route Rule.** Deep blue identifies interactive actions; amber marks emphasis and route endpoints rather than replacing reading text.

## Typography

**Display Font:** Be Vietnam Pro, with Segoe UI and sans-serif fallback.
**Body Font:** the same locally hosted family, installed at regular, semibold and extrabold weights.

The type feels practical and welcoming. Tight heading tracking contrasts with comfortable description line spacing.

### Hierarchy

- **Display:** the responsive home headline uses the display token. At tablet widths it becomes 2.6rem; below 640px it uses clamp(2rem, 8.7vw, 2.8rem).
- **Headline:** section headings use the headline token. Discovery and dashboard page headings step from 1.875rem to 2.25rem at 640px.
- **Title:** item titles and action-row titles use semibold body-scale text.
- **Body:** ordinary screen descriptions use the body token; home description uses .9375rem with 1.9 line height and a 49ch measure. Input text uses 1rem.
- **Label:** navigation and search labels use the label token; supporting metadata uses .75rem. Keep normal Vietnamese casing for action labels.

**The Readable Hierarchy Rule.** Use the installed regular, semibold and extrabold faces to distinguish description, action and heading.

## Layout

The shared container is `min(100% - 4rem, 1200px)` centered; below 640px its width is `calc(100% - 2.5rem)`. The sticky header is at least 84px tall, becoming 72px on phones. The spacing rhythm moves through half-rem and rem-based steps, with broader 3–5rem separations for distinct reading areas.

Home uses a 1.2:1 pair of columns with a 5rem gap, then stacks below 640px. Discovery uses a full-width search followed by type links and separate box cards, as preferred by the user. The grid has three columns on desktop, two on tablet and one on phones. Category and location filters live in a native disclosure, open when those filters are applied. Wider screens align the advanced fields horizontally; phones stack controls and metadata. Authentication uses a bordered 1040px two-column shell and becomes a vertical story/form composition on phones. Dashboard uses a flexible action list plus a 320px account aside from 1024px upward.

Desktop navigation changes to an explicit menu below 1024px. Shared buttons and fields have a minimum 44px height; small buttons are 40px and large buttons 48px. These are actual component sizes, not a claim that every legacy text link meets the same minimum.

## Elevation & Depth

The rebuilt shared surfaces are flat: white working areas, pale secondary fields, fine boundaries and a dark story panel establish depth. Active desktop navigation uses an inset two-pixel underline, not raised chrome. Focus rings are functional state indicators. Some inherited detail and loading components retain small shadows; these are not the shared surface rule.

**The Grounded Surface Rule.** Shared navigation, discovery cards and forms use borders and tonal contrast for structure; avoid adding decorative lift to these patterns.

## Shapes

Controls and discovery cards use the gently curved large radius; story panels and major containers use the extra-large radius. Small category links are more compact; badges use the medium radius. Circular route endpoints and process markers are purposeful wayfinding elements. Borders are generally one pixel; selected navigation and field focus are stronger states.

## Components

### Buttons

Direct, compact and clearly actionable. Default buttons use deep blue with white text, secondary buttons use pale blue with deep blue text, and accent buttons use amber with dark brown text. Outline buttons use a white ground and input border; ghost buttons remove the surface until hover. Destructive buttons use red. Default padding is .625rem 1rem. Hover transitions run for 200ms; primary active uses the primary-hover token. Focus uses a two-pixel ring with a two-pixel offset; disabled controls stop pointer events and reduce opacity to half.

### Chips

Category links use a thin boundary, compact icon and text, and a pale-blue hover surface. Report and workflow badges pair explicit words with color and optional icons. They are informational labels rather than unlabeled color signals.

### Cards / Containers

Discovery uses individual white cards with fine borders. Hover changes the card border to deep blue. The compact header combines category and event date with a restrained text badge: rose for lost reports, blue for found reports. An 18px title leads the body. The metadata row pairs location and status with a 96×96px thumbnail on the right (72×80px below 400px). Location pins use the location red token; OPEN uses amber and IN_PROGRESS blue, always with explicit text. Actual attached images load lazily through the verified browser session; private blobs never use a public optimizer or signed URL. Missing photos use an explicitly labeled category-icon placeholder. Reporter names share the footer with a blue detail link with a 44px target; full account codes remain in the detail view and the accessible summary. The authorized handover link remains available. Filters use 1.5rem padding on wider screens and 1rem on phones; account cards use 1.5rem. Major detail containers retain a roomier inherited treatment.

### Inputs / Fields

White fields use the stronger input border, large radius, .875rem horizontal padding and 1rem text. Focus changes the border to deep blue with a translucent ring. Invalid fields use destructive border and ring; disabled fields reduce opacity. The home search combines its field and submit button within a larger bordered enclosure with focus-within feedback.

### Navigation

The white sticky header carries the deep blue-and-amber route mark, semibold muted links and deep blue current-page text. Current desktop links add an inset underline; mobile current links use a pale-blue surface. The mobile menu presents full-width rows, closes on selection, and supports Escape with focus returned to its trigger. Authentication tabs use the same current-page color and bottom rule. Footer groups use quiet text and fine dividers.

### Return route

The dark home panel combines an amber route, circular endpoints and two separated action rows. The route stroke travels once for 1.8s using cubic-bezier(.16,1,.3,1). Reduced motion collapses animation and transition duration and disables smooth scrolling; do not introduce looping movement into this pattern.

## Do's and Don'ts

### Do:
- **Do** keep Vietnamese labels visible beside controls and meaningful icons.
- **Do** write task headings and concise instructions in direct Vietnamese.
- **Do** retain visible keyboard focus and the reduced-motion override.
- **Do** use borders and tonal surfaces to separate working areas.
- **Do** let long names and item descriptions wrap inside flexible columns.

### Don't:
- **Don't** use amber as low-contrast body text on white.
- **Don't** use sentimental slogans or dominant green as the interface identity.
- **Don't** substitute public report photography for the existing private detail flow.
- **Don't** make hover the only cue for the current navigation location.
