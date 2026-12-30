# Metric Atlas runbook

[Live site](https://metric.synaptogenesis.dev/) · [Repository](https://github.com/rpembry/metric-atlas) · [Publishing runs](https://github.com/rpembry/metric-atlas/actions/workflows/pages.yml)

## Use the atlas

1. In **Library**, press `/` to search by object or quantity. [250 g](https://metric.synaptogenesis.dev/#library?q=250%20g) ranks the closest masses first. Open a card, then select a measurement to find nearby values. **Peek imperial** reveals customary equivalents. **Back to metric** hides them. The footer opens an **Imperial cheat sheet** with US customary equivalents and a conversion field.
2. Open [Compare](https://metric.synaptogenesis.dev/#compare), choose two objects and switch between **Side by side** and **Overlay**. Use **Top view** for footprints. Drag to rotate and scroll to zoom when WebGL is available. The 2D fallback supports front and top views. Printer models represent nominal build space. Check orientation, excluded areas, brims and supports in the slicer.
3. For a physical outline, choose **Actual size**. Match a card edge or ruler to the marks, then check the 10 mm line with a ruler. Recalibrate after changing displays or zoom. Use the numbers for fine tolerances.
4. In [Compare time](https://metric.synaptogenesis.dev/#time), enter a duration such as `10 µs` and choose a reference interval.
5. [Explore angles](https://metric.synaptogenesis.dev/#angles?a=clock-angle&b=right-angle) shows the selected angle in orange against a dashed green reference. Drag the arm, use arrow keys on the slider or enter a value such as `0.25 turn`. Choose **Save angle** to store it locally. Search accepts degrees, radians, turns, gradians, arcminutes and arcseconds.
6. In [Practice](https://metric.synaptogenesis.dev/#practice), estimate before revealing the answer. Choose [Angles](https://metric.synaptogenesis.dev/#practice?category=Angles), [Time](https://metric.synaptogenesis.dev/#practice?category=Time) or [Temperature](https://metric.synaptogenesis.dev/#practice?category=Temperature) for focused questions. Temperature accepts any value within the product’s stated range or ±2 °C for a single target, including zero and negative values. Other categories use 15%. Switching categories resets the session score.

### Explore temperature

Search **Library** for `215C` or `215 °C`. The atlas has 68 references, including 16 illustrated temperature entries covering five everyday examples, three printer settings and eight filament products. Move the slider from −20 to 320 °C. Select the nearest preset under the slider to see both printers. Use **Peek imperial** for Fahrenheit or **Save locally** to keep a reference.

Compare [ice water at 0 °C](https://metric.synaptogenesis.dev/#temperature?c=0&view=everyday) with [a PLA nozzle at 220 °C](https://metric.synaptogenesis.dev/#temperature?c=220&view=nozzle). Then try the same temperature in two places. On the Creator 5 Pro, the PLA Basic preset uses [a 60 °C bed](https://metric.synaptogenesis.dev/#temperature?c=60&view=bed) after the first layer. The ABS Basic preset uses [a 60 °C chamber](https://metric.synaptogenesis.dev/#temperature?c=60&view=chamber).

Read each temperature in context. A filament range comes from the specific product’s source. A machine maximum is an upper limit shown in the explorer and on the [P1S](https://metric.synaptogenesis.dev/#item/p1s) and [Creator 5 Pro](https://metric.synaptogenesis.dev/#item/creator-5-pro) cards. An OrcaSlicer preset gives settings for a particular profile, layer and build plate.

### Help with a design

Agents should proactively offer a familiar comparison and a local save when scale matters. For example, “An 80 × 50 × 1.6 mm board is 5.6 mm narrower than a credit card. [Overlay the two](https://metric.synaptogenesis.dev/#compare?size=80x50x1.6&b=credit-card&mode=overlay) and choose Top view. Want to save this board as a reference?” For a printing question, link directly to the matching temperature and component.

Start with an object the reader actually uses. In a US setting, choose [Letter](https://metric.synaptogenesis.dev/#item/us-letter) or [Legal](https://metric.synaptogenesis.dev/#item/us-legal) before A4 unless the reader uses A4. A nearby value alone says little about familiarity. Compare the subject to a different, recognizable object from the library. Keep specialized project parts out of the shared catalog unless requested. Prioritize references useful across projects. For a machine, use the [outside of a familiar printer](https://metric.synaptogenesis.dev/#compare?a=desktop-arm&b=p1s-body&mode=beside) for bench scale and the build space for print fit. Give a physical cue such as which edges to line up and how far one sticks out. Keep metric values visible.

For a moving assembly, compare one fixed pose with a familiar object using the same scale. For example, [place a teaching arm next to a printer build volume](https://metric.synaptogenesis.dev/#compare?a=desktop-arm&b=creator-5-pro&mode=beside). The optional example is a subject for comparison only. Its two 150 mm links give 300 mm of straight reach. Adding 80 mm behind the pivot and 20 mm beyond the tool gives 400 mm overall. The base, tool and motion limits affect those numbers in different ways. Verify the comparison in a fresh tab before sharing. Reuse an existing reference when it fits. Add an illustrative example only within the approved scope.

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
