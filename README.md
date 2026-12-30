# Metric Atlas

[Open the atlas](https://metric.synaptogenesis.dev/) to build a feel for metric measurements. Explore 68 references, including [angles](https://metric.synaptogenesis.dev/#angles), [time](https://metric.synaptogenesis.dev/#time) and [temperature](https://metric.synaptogenesis.dev/#temperature?c=0&view=everyday), or estimate a quantity in [Practice](https://metric.synaptogenesis.dev/#practice). **Peek imperial** reveals familiar equivalents on demand.

Move the Celsius slider from −20 to 320 °C. Compare [a 220 °C nozzle](https://metric.synaptogenesis.dev/#temperature?c=220&view=nozzle) with filament ranges, printer limits and OrcaSlicer presets, or [practice temperature estimates](https://metric.synaptogenesis.dev/#practice?category=Temperature).

[Compare US Letter with Legal paper](https://metric.synaptogenesis.dev/#compare?a=us-letter&b=us-legal&mode=beside) in Top view. Both sheets have a 215.9 mm short edge.

[Set a desktop robot arm beside a P1S printer](https://metric.synaptogenesis.dev/#compare?a=desktop-arm&b=p1s-body&mode=beside). The extended example is 11 mm wider than the printer. [Compare the machine with the space it can print in](https://metric.synaptogenesis.dev/#compare?a=p1s-body&b=p1s&mode=beside).

Try [a Galaxy S26 Ultra next to a board](https://metric.synaptogenesis.dev/#compare?a=galaxy-s26-ultra&b=pcb), [a circuit board over a credit card](https://metric.synaptogenesis.dev/#compare?a=pcb&b=credit-card&mode=overlay), [a basketball inside a printer’s build space](https://metric.synaptogenesis.dev/#compare?a=basketball&b=p1s&mode=overlay), or [250 ms in frames](https://metric.synaptogenesis.dev/#time?t=250ms&b=display-frame).

**Add reference** and **My measurements** save in your current browser. The site and GitHub contributions are public. See the [runbook](RUNBOOK.md) for comparison links, new objects, optional public profiles, verification and recovery.

## Ask an agent about scale

[Set up the Metric Atlas MCP tools](RUNBOOK.md#compare-from-any-project-with-mcp) once. Ask “How big is it?” in any project. The agent can choose a familiar reference and open a temporary comparison such as [a 300 mm pivot-to-tool reach](https://metric.synaptogenesis.dev/#scale?ref=paper&axis=length&view=reach&pose=extended&v=300). The subject stays outside the catalog.

## Run locally

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm test
npm run build
npm run dev
```

Open the local URL printed by Vite. Use `npm run preview` to inspect the built site.
