# BetterSPICE desktop design system

The interface follows macOS visual hierarchy while retaining Windows window controls and existing commands. Reference: https://developer.apple.com/design/human-interface-guidelines/designing-for-macos/

## Foundation

- `tokens.css` owns colours, spacing, radii, fonts, depth and motion. Light uses #F5F5F7 and white; Dark uses #1E1E1E and #252526.
- One blue hue identifies actions and selection. Filled controls use darker blue with white labels for contrast; text uses a theme-appropriate shade. Warning, error, voltage and trace colours retain their meanings.
- Fonts resolve locally: Apple system / SF Pro Text / Inter / Segoe UI. No font download or Apple asset redistribution is required.
- Controls use 6px radii, cards 10–12px, and spacing in multiples of 4px. Body remains 13px for the engineering workbench; chat uses 14px with generous line height.

## Components

- `workbench.css`: menu, toolbar, library, document tabs, inspector, dock, overlays and shared interaction states. Replaces the former appended Studio override layer.
- `copilot.css`: Qoder conversation, compact model picker, composer, pending/error states, using the same blue tokens.
- `icons.tsx`: existing SVG set with consistent 20-unit viewBox, 1.6px rounded strokes. Electrical symbols retain their technical geometry.

## Interaction

Event handlers, state, props, resizing and circuit rendering are unchanged. Colour, opacity and shadow transitions last 150ms; measured layout dimensions are not animated. Reduced-motion preferences remain supported. Sidebar and menu blur have an opaque fallback and are limited to those surfaces.

## Verification

Run `npm --prefix ui run typecheck`, `node --test ui/tests/themes.test.mjs ui/tests/looks.test.mjs`, and `npm --prefix ui run build`. Verify 1440×900 and the supported minimum 1024×640 in both appearances. Save open circuits before replacing the installed application.
