# Metric Atlas

[Open the atlas](https://metric.synaptogenesis.dev/) to build a feel for metric measurements. Explore 66 references, including [angles](https://metric.synaptogenesis.dev/#angles), [time](https://metric.synaptogenesis.dev/#time) and [temperature](https://metric.synaptogenesis.dev/#temperature?c=0&view=everyday), or estimate a quantity in [Practice](https://metric.synaptogenesis.dev/#practice). **Peek imperial** reveals familiar equivalents on demand.

Move the Celsius slider from −20 to 320 °C. Compare [a 220 °C nozzle](https://metric.synaptogenesis.dev/#temperature?c=220&view=nozzle) with filament ranges, printer limits and OrcaSlicer presets, or [practice temperature estimates](https://metric.synaptogenesis.dev/#practice?category=Temperature).

[Set a desktop robot arm beside a 256 mm build volume](https://metric.synaptogenesis.dev/#compare?a=desktop-arm&b=p1s&mode=beside). Its straight reach is about the length of an A4 sheet.

Try [a Galaxy S26 Ultra next to a board](https://metric.synaptogenesis.dev/#compare?a=galaxy-s26-ultra&b=pcb), [a circuit board over a credit card](https://metric.synaptogenesis.dev/#compare?a=pcb&b=credit-card&mode=overlay), [a basketball inside a printer’s build space](https://metric.synaptogenesis.dev/#compare?a=basketball&b=p1s&mode=overlay), or [250 ms in frames](https://metric.synaptogenesis.dev/#time?t=250ms&b=display-frame).

**Add reference** and **My measurements** save in your current browser. The site and GitHub contributions are public. See the [runbook](RUNBOOK.md) for comparison links, new objects, optional public profiles, verification and recovery.

## Run locally

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm test
npm run build
npm run dev
```

Open the local URL printed by Vite. Use `npm run preview` to inspect the built site.
