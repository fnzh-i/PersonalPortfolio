# Section navigation rail

The homepage has a fixed editorial navigation rail in the right gutter. Its horizontal marks form a document outline; the longer cobalt mark identifies the current section. Other routes retain their existing navigation without a rail. Native document scrolling remains unchanged.

## Registration

Each destination declares a stable `id`, `data-scroll-label`, and `tabIndex={-1}` on its existing section element. The tracker discovers visible destinations in the main content and the shared Contact section, sorts their document positions, and keeps their DOM references. Counts and labels are not maintained in a second configuration array.

| Target | Label |
| --- | --- |
| `introduction` | Introduction |
| `live-presence` | Live presence |
| `selected-work` | Selected work |
| `capabilities` | Capabilities |
| `github-activity` | GitHub activity |
| `experience` | Experience & education |
| `about-me` | About me |
| `contact` | Contact |

The presence section is nested within the hero; sorting section starts lets it become a separate destination. Missing or disabled content creates no marker. Hidden, inert, `aria-hidden`, zero-sized, and CSS-hidden targets are excluded. Removing or hiding a target updates the outline. Duplicate IDs are ignored after the first eligible occurrence; application markup must continue to use unique IDs.

To add a destination, annotate the actual section:

```tsx
<section id="new-section" data-scroll-label="New section" tabIndex={-1}>
  {/* Existing section content */}
</section>
```

To enable another route, first register meaningful destinations in that route and then extend the `enabled` condition in `Root.tsx`. The component is keyed by pathname, so old route observers and outline state are discarded. Fewer than two eligible sections, a non-scrollable document, or insufficient vertical space suppresses the rail.

## Tracking

`useActiveSection` caches section start positions, document height, viewport height, and the navigation bar height. During scrolling it chooses the last section whose start has crossed a reference line 24px below that bar, capped at half the viewport height for very short windows. This supports nested sections and different section heights without comparing intersection ratios.

A four-pixel hysteresis band applies only between adjacent sections. It prevents boundary flicker without retaining an unrelated section after a large jump. The beginning selects the first destination. Within two pixels of the document bottom, the final destination becomes current, including when that section cannot reach the reference line.

IntersectionObserver wakes tracking at section boundaries. ResizeObserver watches the body, header, and registered sections; a scoped MutationObserver handles registration and relevant visibility/layout changes. Font completion and viewport resizing invalidate cached geometry. GitHub and Lanyard loading can therefore change heights without leaving stale positions.

Scroll listeners are passive and schedule at most one animation frame. Scroll-only frames use cached geometry. React state updates when the active destination, outline membership/labels, or available space changes. There are no scroll polling intervals or added dependencies. Route changes and Strict Mode cleanup disconnect observers, remove listeners, cancel queued frames, and prevent delayed font readiness from scheduling work after disposal.

## Anchors and accessibility

- A labeled `nav` contains normal React Router links with descriptive accessible names.
- `aria-current="location"` identifies the active link; marker length and thickness provide non-color cues.
- Tab and Enter work normally. Keyboard activation moves focus to the destination section without adding sections to the Tab order.
- Hover and keyboard focus show the same compact visual label. Labels remain hoverable and Escape dismisses them, including hover-only previews. Previewing a destination does not change the current section.
- Anchor navigation uses native `scrollIntoView` and CSS `scroll-margin-top`. The homepage offset is the collapsed navigation bar height plus 16px, independent of an expanded mobile menu. The skip link receives the same offset.
- Router hash changes and repeat activation scroll without reloading. Direct anchors and history traversal use immediate scrolling; ordinary navigation uses smooth scrolling unless reduced motion is requested. Native wheel/touch input can interrupt it.
- Clearing a hash through the home logo returns to the top. Existing hero and contact links use the same router-aware anchor handling.
- Current-section changes are not announced through live regions. The browser scrollbar and keyboard scrolling retain their native behavior.

## Appearance and responsive behavior

The rail uses the centralized `--muted`, `--foreground`, `--accent`, `--background`, and font tokens. No separate theme state exists. It follows system appearance, manual choices, and saved preferences. Transitions last 180ms and are removed under reduced motion. The background stays transparent except for the compact text label.

| Viewport / input | Behavior |
| --- | --- |
| Below 1024px | Rail hidden; normal page scrolling and existing menu remain available |
| 1024–1279px, fine pointer | 36×44px targets, 28px active marks, 4px edge inset |
| 1280–1439px | 44×44px targets, 32px active marks, 4px edge inset |
| 1440px and wider | 44×44px targets, 32px active marks, 24px edge inset |
| Coarse pointer below 1280px | Rail hidden to avoid small targets in a narrow gutter |
| Below 560px tall, or insufficient space for the outline | Rail hidden |

Inactive marks are 14×2px; active marks are 3px thick. The rail stays below the sticky header's stacking layer, outside the content gutter, and disappears while a menu or modal dialog is open. Optional overall reading progress was omitted to keep section markers primary.

## Verification and limits

`tests/section-navigation.test.ts` covers selection mathematics and boundary behavior. `tests/browser/scroll-navigation.spec.ts` covers registration, native scrolling, every marker, hover/focus/Escape, direct anchors, history, route cleanup, asynchronous content, responsive gutters, themes, reduced motion, touch panning and targets, Strict Mode, and smooth-scroll interruption. Previews use explicitly labeled synthetic presence data confined to tests.

See the [implementation report](../../report.md) for actual command results and [preview index](../../previews/README.md) for images. Chromium automation does not replace physical-device, screen-reader, Safari, Firefox, or Edge review. No deployment or production browser validation is included.
