# Contributing · 参与维护

欢迎改进解剖定位、双语解释、无障碍交互和读取器兼容性。先用内置病例或合成影像复现问题。**不要把真实就诊资料放入仓库或拉取请求。**

1. Add or change the smallest relevant module under `src/`. Build using `python tools/build.py`. No package manager or web server is needed for the app.
2. For a new anatomical entry, add a stable ID to `assets/atlas.json`. Each entry needs a Chinese and English name, description, group, view angle and reference. Group 4 is MRI-only. Never claim a separate surface without a corresponding reviewed mesh.
3. Reference windows use source pixels in left, top, width, height order. Each marker specifies x and y percentages within the window and bilingual names. Match marker order to the same landmark in all panels. Describe differing laterality, sequences, source captions and uncertainty. Check the displayed region in both languages.
4. Accept public figures only after reviewing their license, consent context, identifying data in pixels and metadata, third-party credit lines and full source files. Add the paper and attribution in the relevant [references](docs/REFERENCES.md) or [cases](docs/CASES.md) document. Review SHA-256 changes in `assets/SHA256SUMS`. A hash alone does not authorize reuse.
5. Add tests for regressions and unsupported input. Review new public files and add their exact paths to the appropriate release list in `tools/check.py` or `tools/build.py`. For each changed screenshot, inspect the entire frame in both desktop and narrow layouts and update its matching digest in `docs/preview.sha256`, `docs/motion.sha256` or `docs/library.sha256`. Check any changed image credits in [NOTICE.md](NOTICE.md).
6. Never send cases for individual diagnostic advice. Clinical review of landmarks by qualified readers is welcome. Cite the source, exact figure and visible landmarks when suggesting corrections.

## Source map

| Path | Responsibility |
|---|---|
| `src/app.js`, `src/core.js` | Navigation, bilingual labels, structure search, shortcuts, MRI views and links between pages |
| `src/model.js`, `src/tissues.js` | Camera controls, visible layers, labels, material shaders and transforms |
| `src/section.js` | Closed section contours and illustrated texture fills for static meshes |
| `src/movement.js`, `src/athlete.js` | Four movement presets, playback, flexion curve, tracking and whole-body view |
| `src/library.js`, `src/library.css` | Search, filters, examples and literature in the injury library |
| `src/importer.js`, `src/local.js`, `src/guide.js` | Local file validation, two independent studies, temporary pins and import guidance |
| `src/ui.css`, `src/studio.css`, `src/shell.html` | Responsive layouts and document shell |
| `tools/build.py`, `tools/check.py` | Reproducible offline assembly, review boundaries and source ZIP |
| `tools/mesh_*.py`, `tools/ligaments.py` | Optional geometry, motion, bundle and shading builds and checks |

## Geometry and interaction

A mesh ID links the atlas entry, the original surface and one shading value per channel per vertex. Keep vertex order consistent. When a surface changes, regenerate dependent motion, ligament and shading data. Review [mesh processing](docs/MODEL.md), [sections](docs/SECTION.md), [shading](docs/SHADING.md) and [movement](docs/MOTION.md). Preserve the distinction between the segmented static ligament surfaces and the fitted bundles used during motion.

For changes to the 3D views, check the following paths in Chinese and English.

- Search by name and abbreviation. Hide and restore individual parts. Confirm that motion and MRI links open on the selected landmark. MRI-only entries should point to a related bone.
- Change the section axis and side, then exit section mode. Inspect the outlines and verify that clipping does not carry over to other views.
- Test layer visibility, manual flexion, all movement presets and the three frames of reference. Check that both arrow keys step by 1% of the cycle and that a focused button keeps its own Space action. Check reduced motion and leaving focus view with Escape.

## MRI and release checks

The library uses `assets/topics.json` to map each unique case or lesion ID to a bilingual symptom guide and medical references. Each additional MRI requires a real licensed source, three markers, a figure identifier, a panel window and an individual explanation. Update the credited figure manifest, counts, filters and tests together. Clinical claims should remain bounded by their sources. See the [figure credits](NOTICE.md) for the three lesion catalogs.

Use the [README test commands](README.en.md#development-and-testing) to run the browser and release checks. The browser checks rely on the built HTML, so rebuild after editing the source. The [privacy guidance](SECURITY.md) applies to screenshots, test fixtures, generated archives and issue reports.
