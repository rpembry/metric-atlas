# Metric Atlas runbook

[Live site](https://metric.synaptogenesis.dev/) · [Repository](https://github.com/rpembry/metric-atlas) · [Publishing runs](https://github.com/rpembry/metric-atlas/actions/workflows/pages.yml)

## Use the atlas

1. In **Library**, press `/` to search by object or quantity. [250 g](https://metric.synaptogenesis.dev/#library?q=250%20g) ranks the closest masses first. Open a card, then select a measurement to find nearby values. **Peek imperial** reveals customary equivalents. **Back to metric** hides them. The footer opens an **Imperial cheat sheet** with US customary equivalents and a conversion field.
2. Open [Compare](https://metric.synaptogenesis.dev/#compare), choose two objects and switch between **Side by side** and **Overlay**. Use **Top view** for footprints. Drag to rotate and scroll to zoom when WebGL is available. The 2D fallback supports front and top views. Choose a printer enclosure for bench space or its build volume for part fit. Check orientation, excluded areas, brims and supports in the slicer.
3. For a physical outline, choose **Actual size**. Match a card edge or ruler to the marks, then check the 10 mm line with a ruler. Recalibrate after changing displays or zoom. Use the numbers for fine tolerances.
4. In [Compare time](https://metric.synaptogenesis.dev/#time), enter a duration such as `10 µs` and choose a reference interval.
5. [Explore angles](https://metric.synaptogenesis.dev/#angles?a=clock-angle&b=right-angle) shows the selected angle in orange against a dashed green reference. Drag the arm, use arrow keys on the slider or enter a value such as `0.25 turn`. Choose **Save angle** to store it locally. Search accepts degrees, radians, turns, gradians, arcminutes and arcseconds.
6. In [Practice](https://metric.synaptogenesis.dev/#practice), estimate before revealing the answer. Choose [Angles](https://metric.synaptogenesis.dev/#practice?category=Angles), [Time](https://metric.synaptogenesis.dev/#practice?category=Time) or [Temperature](https://metric.synaptogenesis.dev/#practice?category=Temperature) for focused questions. Temperature accepts any value within the product’s stated range or ±2 °C for a single target, including zero and negative values. Other categories use 15%. Switching categories resets the session score.

### Explore temperature

Search **Library** for `215C` or `215 °C`. The atlas has 68 references, including 16 illustrated temperature entries covering five everyday examples, three printer settings and eight filament products. Move the slider from −20 to 320 °C. Select the nearest preset under the slider to see both printers. Use **Peek imperial** for Fahrenheit or **Save locally** to keep a reference.

Compare [ice water at 0 °C](https://metric.synaptogenesis.dev/#temperature?c=0&view=everyday) with [a PLA nozzle at 220 °C](https://metric.synaptogenesis.dev/#temperature?c=220&view=nozzle). Then try the same temperature in two places. On the Creator 5 Pro, the PLA Basic preset uses [a 60 °C bed](https://metric.synaptogenesis.dev/#temperature?c=60&view=bed) after the first layer. The ABS Basic preset uses [a 60 °C chamber](https://metric.synaptogenesis.dev/#temperature?c=60&view=chamber).

Read each temperature in context. A filament range comes from the specific product’s source. A machine maximum is an upper limit shown in the explorer and on the [P1S](https://metric.synaptogenesis.dev/#item/p1s) and [Creator 5 Pro](https://metric.synaptogenesis.dev/#item/creator-5-pro) cards. An OrcaSlicer preset gives settings for a particular profile, layer and build plate.

### Help with a design

**Reuse an existing Atlas object whenever practical. When a new reference is needed, add something familiar and useful across projects.**

1. Identify the subject and the measurement the reader wants to understand. Search the Library by quantity, relevant dimension and object name. Favor a recognizable reference that makes the difference easy to picture. The closest number, a specialist part the reader owns or a second version of the subject can all be poor choices.
2. Keep the subject separate from the reference. Use temporary dimensions or an existing object for the subject. Show the two at the same scale, state what to align and give the difference or ratio. For a moving object, name the pose and distinguish reach, footprint and required clearance. Verify the link in a fresh session before sharing it. Offer a local save for reuse.
3. If the catalog lacks a practical match, check for duplicates and follow [Add a public reference](#add-a-public-reference) within the authorized scope. Choose a familiar object for the intended audience, verify its measurement and test the resulting comparison. A request to visualize a project does not make the project itself a new catalog entry.

For example, [overlay a board on a card](https://metric.synaptogenesis.dev/#compare?size=80x50x1.6&b=credit-card&mode=overlay) in Top view. Centering the 80 mm board leaves 2.8 mm of card showing at each end. For [a desktop arm beside a printer](https://metric.synaptogenesis.dev/#compare?a=desktop-arm&b=p1s-body&mode=beside), compare the extended arm with the printer enclosure to judge bench space. The example arm is available only as a comparison subject. Its 300 mm reach and 400 mm total length answer different questions.

Build links from `https://metric.synaptogenesis.dev/` and a fragment. Use `URLSearchParams` to encode values. Keep private names, measurements and design details out of shared links. For sensitive work, offer a generic comparison and let the user enter the dimensions locally.

| Fragment | Result |
| --- | --- |
| `#item/basketball` | Open an object by stable ID. |
| `#library?q=250%20g` | Rank nearby measurements of the same kind. |
| `#compare?a=pcb&b=credit-card&mode=beside` | Select two objects with dimensions. Use `overlay` for a shared center. |
| `#compare?size=80x50x1.6&b=credit-card` | Substitute project dimensions for `a`. Enter width × depth × optional height in mm. |
| `#angles?angle=45deg&b=right-angle` | Compare any angle from 0° to 360° with the selected reference. |
| `#time?t=250ms&b=display-frame` | Compare a duration with a Time entry. Use `a=clock-ticks` instead of `t` to compare two entries. |
| `#temperature?c=220&view=nozzle` | Set `c` in Celsius and choose `everyday`, `nozzle`, `bed` or `chamber`. |

### Compare from any project with MCP

When someone asks “How big is it?”, recover the relevant measurement and pose from the project first. Use **compare_measurement** without asking the reader to choose an object. Give the selected name and axis, an easy difference, what to line up and the returned link. If the project has several plausible meanings, distinguish them or ask only for the missing fact. Offer **Save locally** for reuse. The temporary subject stays out of Library and Practice.

#### Install once

Use a trusted checkout of this repository, Node.js 24 and the [Codex MCP client](https://developers.openai.com/codex/mcp/). From the repository root run

```sh
npm ci
codex mcp add metric_atlas -- "$(command -v node)" "$PWD/mcp/server.js"
codex mcp get metric_atlas
```

For another MCP client, use standard input and output with the same absolute Node executable and script path. The process needs outbound HTTPS to the Atlas. It listens on no port. Start a new agent session in any project and inspect its tools. To opt into an authorized public profile, append `--profile <slug>` to the server arguments at registration. Use the filename stem under [profiles](profiles/). Omit it for general use. `personal: false` disables the configured profile for one comparison. The tool never reads browser storage. Links pin the public profile even when a visitor has a different browser profile.

To update a clean installation, fast-forward the checkout, run `npm ci` when dependencies change and start a fresh session. To unregister, run `codex mcp remove metric_atlas`. The website works independently.

#### Sample call and result

Call `compare_measurement` with

```json
{
  "subject": "robot arm",
  "meaning": "pivot-to-tool reach",
  "value": 300,
  "unit": "mm",
  "pose": "extended"
}
```

The sample result uses [A4 paper](https://www.papersizes.org/sp/a/a4), Atlas ID `paper`. Its long edge measures 297 mm. Line up one end with the pivot and point the edge toward the tool. The tip reaches **3 mm farther** (1.0101 × the edge). The base and total arm length are outside that span. [Open the same-scale comparison](https://metric.synaptogenesis.dev/#scale?ref=paper&axis=length&view=reach&pose=extended&v=300). The chosen object can change with the catalog, audience or profile.

- Give a generic `subject` class and `meaning`. Supply `value` and `unit`, or `dimensions` as width, depth and optional height in one unit. Supply dimensions in the measured pose. Optional `orientation`, `pose`, `audience` and `familiar_items` help with context. A known `subject_id` can supply documented measurements. It always identifies the subject.
- For example, send `{"subject_id":"p1s","meaning":"case on the bench"}` for 389 × 389 × 458 mm, or `{"subject_id":"p1s","meaning":"nominal build space"}` for 256 × 256 × 256 mm. Use `case footprint` or `printable area` for two axes. Check slicer exclusions for usable space and allow room for cables and accessories. Compare mass or elapsed time the same way, for example `{"meaning":"elapsed time","value":16,"unit":"ms"}`.
- The live [versioned catalog](https://metric.synaptogenesis.dev/atlas-v1.json) is built from the same records as the site. Each call fetches it again. Selection runs locally. It excludes the subject family, checks the quantity and real physical edges, and scores recognition, context, orientation and proportional error. No named object has priority. Multi-axis matches account for the worst axis as well as the average. Physical lengths are normalized to mm. `differences` are subject minus reference, `ratios` are subject divided by reference, in the displayed axis order. Celsius and zero denominators have no ratio.
- `match` includes `reference.id`, `reference.name`, `reference.source`, `measurement`, `reason`, `alignment`, `comparison` and `link`. Read any `notice` about estimates or limits. Verify the exact link in a fresh browser. Only public reference keys, controlled labels and shareable numbers belong in its fragment. Never pass project names or confidential text. For sensitive measurements set `private: true`. The link opens the selected reference with a local input form. Do not share the raw tool response if values are sensitive.
- `needs_input` calls for a corrected measurement or a clearer meaning. `lookup_failed` means the site or configured profile could not be verified. Retry and inspect the feed. `comparison_failed` requires checking compatibility or input. None establishes a missing reference.

#### Handle a genuine gap

1. For `no_match` explain the gap. Review any proposed source, dimensions, variant and duplicate check. A 48 m span, for example, can use a verified 50 m competition pool when there is no existing useful object. Check the present catalog before proposing an addition. If there is no vetted candidate, follow [Add a public reference](#add-a-public-reference) with a new primary source. Never guess a measurement.
2. **Only after explicit approval** of that reference, call `stage_reference` with `{"id":"olympic-pool","authorized":true}` or the suggested ID. This separate tool rechecks the live and local catalogs and appends the reviewed [candidate](mcp/additions.js) to `src/catalog.json` in the server checkout. It accepts no project data or paths. It does not commit, push or publish. A duplicate stops the write. Check for an equivalent entry or pending change.
3. Review the diff, illustration, source and units. Run the tests and build below. Submit and publish within the authorized scope. Wait until the ID appears in the live feed, then **rerun the original compare_measurement call** and open the returned comparison. A local edit cannot change the live answer. For additional candidates, verify a general-purpose reference and add it to the reviewed list with a test.

To test after installation, run `node tests/mcp-live.js` from the checkout. This opens a fresh stdio client, checks discovery, calls the live read-only tool and prints comparison links. Run `node tests/scale-browser.js http://127.0.0.1:4173/` against the preview, then use the public URL for the deployment check. The unit suite tests the approval and rerun sequence against an isolated catalog.

### Keep an entry on this device

Use **Save** beside custom dimensions or **Library → Add reference**. Choose a shape, check the dimensions and add mass, extra measurements, notes, a source or a photo as useful. Two-number previews use 0.1 mm for visibility. Supply real thickness before relying on volume. Leave dimensions blank for a measurement alone. Choose **Save locally**, then find the entry under **Mine**.

**Edit**, **Export JSON** and **Remove** are on the saved entry. The export is a catalog draft with a placeholder ID and category. It omits the photo. Keep the original separately. Check notes and source links for sensitive details before sharing.

Local objects, measurements and calibration live in browser storage for this site. Clearing site data can erase them. If saving fails, preserve your inputs, remove a large photo or free browser storage, then retry. Verify by reloading. Switching to a public profile clears your local measurements after confirmation.

## Add a public reference

1. Check [src/catalog.json](src/catalog.json) for duplicates. Verify the model or variant against a primary source and record its HTTPS URL, title and table or page. Label illustrative designs and set their URL to `null`. Explain ranges, rounding, included parts and calculations in `note`. Distinguish outer volume from usable capacity.
2. Append a JSON object. For exported drafts, replace the placeholder ID and category and remove local-only fields. Use the example below as a template.

```json
{
  "id": "practice-block",
  "name": "Practice block",
  "category": "Workshop",
  "description": "Ten blocks placed end to end span a metre.",
  "dims": [100, 50, 20],
  "shape": "box",
  "color": "#236b60",
  "measures": [
    { "label": "Width", "value": 100, "unit": "mm" },
    { "label": "Face area", "value": 50, "unit": "cm²" },
    { "label": "Solid volume", "value": 100, "unit": "cm³" }
  ],
  "source": { "title": "Example · rectangular block", "url": null },
  "note": "The face is 10 cm by 5 cm. Multiplying by the 2 cm thickness gives 100 cm³."
}
```

- Use a unique lowercase hyphenated ID. Reserve `project`, `local-` and `personal-` for the app. Use an existing public category from [src/app.js](src/app.js). **Mine** and **Personal** are generated separately.
- Supply at least one measurement with a readable label, finite numeric value and exact unit key from [src/units.js](src/units.js). The first measurement drives the card and most Practice questions. Temperature questions sample across the entry’s readings. Choose a nonzero target for percentage scoring. For **Time**, lead with a positive duration in `ns`, `µs`, `ms`, `s`, `min`, `h` or `d`.
- For 3D, supply three positive numbers in `dims` in millimetres, ordered width, depth, height. Choose `box`, `board`, `sphere`, `cylinder` or `printer`. Repeat a sphere’s diameter three times. A cylinder uses diameter, diameter, height. Omit `dims` and `shape` for entries without a meaningful physical model.
- To add a unit, define its family and multiplier to that family’s base in `units.js`. Check `parseMeasure`, `nearest` and `imperial`, including unit aliases, scaling and customary conversions. Add a regression test and check that temperature offsets or squared and cubed factors are handled correctly.

### Maintain temperature data

- Use category `Temperature` and unit `°C`. Give a single point its actual value, including zero or a negative number. For a product range, use paired labels `Nozzle low` and `Nozzle high`, `Bed low` and `Bed high`, or `Chamber low` and `Chamber high`. Check both endpoints against the exact material variant. Leave unspecified values out.
- Use `Nozzle maximum`, `Bed maximum` and, where specified, `Chamber maximum` on the matching printer card.
- [src/presets.js](src/presets.js) pins OrcaSlicer sources for each printer with a 0.4 mm nozzle and textured PEI plate. The nozzle and bed pairs mean `[first layer, later layers]` in °C. Preserve their order even when the second value is lower. When updating the pinned revision, trace inherited settings back to their source profiles and recheck the related catalog examples. Include chamber settings only where supported.
- Test both search spellings, each explorer view and a local save. In Practice check range endpoints, a guess outside the range and a single target near zero.

### Illustrations and sources

Temperature entries use `heatTile` in [src/catalog.json](src/catalog.json). The [4 × 4 temperature sheet](public/temperature.webp) is full. Indices run from 0 at top left to 15 at bottom right, left to right across each row. Preserve those assignments. Use a separate `image` file for additional entries.

The generated illustrations have [recorded prompts](public/illustration-prompts.txt). In [src/ui.js](src/ui.js), `pics` maps IDs in row order to two 4 × 4 sheets (`studio.webp`, `studio2.webp`) and one 4 × 2 sheet (`time.webp`). All 40 slots are occupied. **Angles** uses a generated vector diagram from the leading measure in degrees. Give each angle a first value from 0° to 360°. For a new illustration, put a WebP in `public/` and set `"image": "my-object.webp"` on the entry. Use a lowercase hyphenated basename. Optional `aliases` lists alternate search terms. See the Galaxy S26 Ultra entry for an example. Appending only an ID would repeat a time image.

The US Letter and Legal illustrations are original dimensioned diagrams using the listed edge measurements. The P1S enclosure card is an original orthographic render from `src/scene.js`. The arm uses the same parts in the 3D model and the plan and elevation fallback. The printer body uses the manufacturer’s external dimensions. Use `p1s-body` for bench size and `p1s` for build space. If you change its dimensions, update the item, source geometry, comparison tests and image together.

Record the image creator, public source and permission or license, or preserve a generation prompt. Remove location metadata and inspect the background for private content. Check the card crop and full illustration separately from the [comparison model](src/scene.js). Use verified measurements for scale.

## Contribute a public profile

Use **My measurements → Save locally** for private use. For publication, enter only your own measurements, choose **Contribute a profile**, select a public display name and review the exact JSON. A pseudonym is possible. **The GitHub account, pull request and data are public. Git history and copies can persist after removal.** Agents need explicit permission for the exact public submission.

Copy the JSON, choose **Create file on GitHub**, paste into a new `profiles/<unique-slug>.json` and propose a pull request from a branch or fork. Use only `name` and `measurements`. Include at least one positive finite number. [profileFields](src/units.js) defines centimetres for `height` and `stride`, kilograms for `weight` and millimetres for the hand and foot fields. Omit unknown values. Confirm consent and review the diff before merging. After deployment, check the profile picker in a fresh browser session.

## Verify, deploy and recover

1. With Node.js 24 run `npm ci`, `npm test` and `npm run build`. [Catalog tests](tests/catalog.test.js) check schema and selected calculations. Use `npm run preview` to verify direct links, search, sources, calculations, metric-first display and comparison. Check phone and desktop widths, keyboard controls and local save after reload with synthetic data.
   With the preview server running, run `npx playwright install chromium` once or set `BROWSER_CHANNEL=chrome` for installed Chrome. Then use `node tests/browser.js http://127.0.0.1:4173/` with your preview URL. The test uses a temporary browser profile and synthetic values. It previews the PR link without submitting anything.
2. Review the diff and open a pull request. [Check and publish](.github/workflows/pages.yml) runs checks on pull requests. A push to `main` builds `dist/` and deploys it through GitHub Pages. A manual run on `main` also publishes.
3. In [Actions](https://github.com/rpembry/metric-atlas/actions/workflows/pages.yml), match the commit to both the check and publish jobs. Verify the changed content on the [live HTTPS site](https://metric.synaptogenesis.dev/) in a fresh session. Check the direct link and its image. Record the commit, run URL and verified result.
4. For a failed run, inspect its first failing step and reproduce locally. For stale content, compare the deployed commit with `main` and check Pages settings, the custom domain and cached assets before retrying. To undo a bad release, revert the offending change in a new pull request, run checks, merge and verify the restored page. Reverting cannot erase prior public copies.
