# FN.SH design system

The portfolio combines oversized Swiss typography, a visible architectural grid, and restrained brutalist geometry. FN.SH remains the brand; Evert Matthew Matias is the professional identity. The domain remains fnsh.dev.

## Color

`src/styles/themes.css` owns the semantic tokens. Components use these variables rather than defining their own palettes.

| Role              | Light     | Dark      |
| ----------------- | --------- | --------- |
| Background        | `#F2F1EB` | `#101010` |
| Foreground        | `#171717` | `#F2F1EB` |
| Accent / links    | `#2345E8` | `#91A6FF` |
| Solid action      | `#2345E8` | `#2345E8` |
| Action text       | `#FFFFFF` | `#FFFFFF` |
| Surface           | `#E5E4DE` | `#1C1C1C` |
| Structural border | `#171717` | `#686868` |
| Subtle border     | `#D9D8D2` | `#303030` |
| Supporting text   | `#626262` | `#A1A1AA` |

Dark accents and borders were adjusted for visibility. Subtle dividers are decorative; essential controls use structural borders and visible focus indicators. Automated contrast checks are part of the browser suite.

Contribution intensity uses five cobalt levels, with the supplied light and dark palettes. Every day also has a count and date accessible through keyboard, pointer, or touch, so color is not the only source of information.

## Type

- **Geist:** headings, wordmark, large numerals.
- **Inter:** body copy, navigation actions, descriptions.
- **Geist Mono:** technical labels, metadata, toolkit labels.

Latin WOFF2 fonts are served locally. Geist is preloaded; all fonts use `font-display: swap` and system fallbacks. Open Font Licenses are included alongside the font files.

Headings use `clamp()` and tight display tracking. The hero ranges from 58px on the narrowest screens to 148px on large displays. Section headings range from 34–68px. Body text is generally 13–19px; small technical labels support rather than replace the main content.

## Grid and spacing

The page is constrained to 1440px. `--gutter` scales from 20–64px; `--section-space` scales from 64–120px. Major layouts use a twelve-part proportion (7/5 for the hero and featured project, 4/8 for editorial text sections), then reorganize for tablet and mobile.

- Desktop: asymmetric hero, prominent first project, two supporting projects, four capability columns.
- Tablet: two capability columns and project columns; simplified navigation below 1024px.
- Mobile: stacked hero and artwork, single project and toolkit columns below 540px, full-width actions where useful.
- GitHub calendar: its own horizontal scroll region, initially positioned at the newest week.

Core spacing follows a 4/8px rhythm. Thin borders and square corners define the structure; shadows, gradients, blur, continuous animations, and glass panels are removed.

## Appearance

The inline head script reads `fnsh-appearance` before React loads. First visits follow `prefers-color-scheme`. The provider listens for system changes while System is selected, persists manual choices, handles unavailable storage, and synchronizes across tabs. `color-scheme` matches the rendered theme.

The native appearance select is keyboard and touch accessible. Light and dark have explicit token sets; project screenshots retain their authentic colors.

## Interaction and accessibility

Navigation is sticky. Mobile navigation is an in-flow disclosure, with expanded state, Escape dismissal, route-selection closure, and keyboard focus return. It is not a modal and does not trap focus.

A skip link targets the main landmark. Client-side navigation focuses that landmark. Controls generally provide 44px touch targets. Project cards use actual links, filters expose pressed state, and headings retain a logical hierarchy.

Transitions are limited to short color changes and slight project image scaling. `prefers-reduced-motion` removes transitions and smooth scrolling. There is no artificial introduction delay. Optional GitHub data uses a localized loading state.
