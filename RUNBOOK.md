# Metric Atlas runbook

[Live site](https://metric.synaptogenesis.dev/) · [Repository](https://github.com/rpembry/metric-atlas) · [Publishing runs](https://github.com/rpembry/metric-atlas/actions/workflows/pages.yml)

## Use the atlas

1. In **Library**, press `/` to search by object or quantity. [250 g](https://metric.synaptogenesis.dev/#library?q=250%20g) ranks the closest masses first. Open a card, then select a measurement to find nearby values. **Peek imperial** reveals customary equivalents. **Back to metric** hides them. The footer opens an **Imperial cheat sheet** with US customary equivalents and a conversion field.
2. Open [Compare](https://metric.synaptogenesis.dev/#compare), choose two objects and switch between **Side by side** and **Overlay**. Use **Top view** for footprints. Drag to rotate and scroll to zoom when WebGL is available. The 2D fallback supports front and top views. Printer models represent nominal build space. Check orientation, excluded areas, brims and supports in the slicer.
3. For a physical outline, choose **Actual size**. Match a card edge or ruler to the marks, then check the 10 mm line with a ruler. Recalibrate after changing displays or zoom. Use the numbers for fine tolerances.
4. In [Compare time](https://metric.synaptogenesis.dev/#time), enter a duration such as `10 µs` and choose a reference interval. In [Practice](https://metric.synaptogenesis.dev/#practice), estimate before revealing the answer. Choose a category like [Angles](https://metric.synaptogenesis.dev/#practice?category=Angles) or [Time](https://metric.synaptogenesis.dev/#practice?category=Time) for focused questions. The session score counts guesses within 15% and resets when switching via the category menu.

5. [Explore angles](https://metric.synaptogenesis.dev/#angles?a=clock-angle&b=right-angle) shows the selected angle in orange against a dashed green reference. Drag the arm, use arrow keys on the slider or enter a value such as `0.25 turn`. Choose **Save angle** to store it locally. Search accepts degrees, radians, turns, gradians, arcminutes and arcseconds.

### Help with a design

Offer a familiar comparison when scale matters. For example, “An 80 × 50 × 1.6 mm board is 5.6 mm narrower than a credit card. [Overlay the two](https://metric.synaptogenesis.dev/#compare?size=80x50x1.6&b=credit-card&mode=overlay) and choose Top view. Want to save this board as a reference?”

Build links from `https://metric.synaptogenesis.dev/` and a fragment. Use `URLSearchParams` to encode values. Keep private names, measurements and design details out of shared links. For sensitive work, offer a generic comparison and let the user enter the dimensions locally.

| Fragment | Result |
| --- | --- |
| `#item/basketball` | Open an object by stable ID. |
| `#library?q=250%20g` | Rank nearby measurements of the same kind. |
| `#compare?a=pcb&b=credit-card&mode=beside` | Select two objects with dimensions. Use `overlay` for a shared center. |
| `#compare?size=80x50x1.6&b=credit-card` | Substitute project dimensions for `a`. Enter width × depth × optional height in mm. |
| `#angles?angle=45deg&b=right-angle` | Compare any angle from 0° to 360° with the selected reference. |
| `#time?t=250ms&b=display-frame` | Compare a duration with a Time entry. Use `a=clock-ticks` instead of `t` to compare two entries. |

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
- Supply at least one measurement with a readable label, finite numeric value and exact unit key from [src/units.js](src/units.js). The first measurement drives the card and Practice. Choose a nonzero target. For **Time**, lead with a positive duration in `ns`, `µs`, `ms`, `s`, `min`, `h` or `d`.
- For 3D, supply three positive numbers in `dims` in millimetres, ordered width, depth, height. Choose `box`, `board`, `sphere`, `cylinder` or `printer`. Repeat a sphere’s diameter three times. A cylinder uses diameter, diameter, height. Omit `dims` and `shape` for entries without a meaningful physical model.
- To add a unit, define its family and multiplier to that family’s base in `units.js`. Check `parseMeasure`, `nearest` and `imperial`, including unit aliases, scaling and customary conversions. Add a regression test and check that temperature offsets or squared and cubed factors are handled correctly.

### Illustrations and sources

The generated illustrations have [recorded prompts](public/illustration-prompts.txt). In [src/ui.js](src/ui.js), `pics` maps IDs in row order to two 4 × 4 sheets (`studio.webp`, `studio2.webp`) and one 4 × 2 sheet (`time.webp`). All 40 slots are occupied. **Angles** uses a generated vector diagram from the leading measure in degrees. Give each angle a first value from 0° to 360°. For a new illustration, put a WebP in `public/` and set `"image": "my-object.webp"` on the entry. Use a lowercase hyphenated basename. Optional `aliases` lists alternate search terms. See the Galaxy S26 Ultra entry for an example. Appending only an ID would repeat a time image.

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
