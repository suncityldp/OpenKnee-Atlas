# 爱膝 · OpenKnee Atlas

[中文](README.md) · [Licenses](NOTICE.md) · [Local import](docs/IMPORT.md) · [Contribute](CONTRIBUTING.md)

**0.8.0** · An offline, bilingual viewer for knee anatomy. Find a structure in the whole left knee, locate it on MRI, then follow it through walking, running, squatting or skiing. You can explore all the examples without personal scans.

![Lateral meniscus in the whole knee, with its MRI reference](docs/preview.png)

The screenshot shows [Open Knee(s) specimen OKS003](docs/MODEL.md) alongside [Lefevre et al., Figure 1c](docs/REFERENCES.md), cropped and annotated by the project.

## Run

[Download the offline viewer](https://github.com/suncityldp/OpenKnee-Atlas/releases/latest/download/index.html) and open `index.html` in a recent Chromium browser. For source distributions, use Python 3.10+ at the repository root. The offline build uses only the standard library.

```sh
python tools/build.py
python tools/check.py
```

Open `dist/index.html`. WebGL enables the 3D view. The MRI tabs remain usable without WebGL.

## Additional surfaces and MRI playback

Select one of 17 surfaces. The [SPL infrapatellar fat pad](docs/REGISTRATION.md) was registered using four bones and trimmed for clearance (approximately 18.7% volume reduction). [Posterior capsule and lining](docs/LAYERS.md) are limited patches. The former is an MRI-guided estimate and the latter is schematic. Use **Cutaway** to view the lining. Direct links use `#fat-motion`, `#capsule-motion` and `#synovium`.

[Paired MRI](docs/PAIRS.md) contains 34 curated sets with 107 paired views. 11 of the 37 articles have serial panels, 12 have same-exam selections with uncertain adjacency and 14 offer an explicitly labeled related case. These last 14 retain the original still by default. Both images, pointers and captions advance together. Zoom both sides in a fixed window throughout playback. The [reading list](docs/PAIRS.md#延伸阅读--further-reading) adds 22 external references without bundling restricted media. Toggle three-point 2D similarity alignment, landmarks or the original view. Fit residuals describe the selected landmarks only. Other anatomy may still differ. Imported volumes do not receive this alignment. Try `#paired/acl`, `#paired/bruise` or `#paired/mmramp`.

![Paired comparison of an effusion and a separate healthy knee](docs/paired.png)

[Other playback modes](docs/CINE.md) are also available. Append `#healthy` for healthy volunteer slices, `#cine` for SPL outlines, or `#hoffa-cine` for the fat pad. `#contrast` opens a separate rheumatoid arthritis case before and after contrast administration. Differences in contrast are not follow-up changes. Different subjects are not co-registered. A single case image remains a still.

![Posterior capsule cutaway and schematic lining](docs/capsule.png)

Use `#contrast-healthy` to play the post-contrast example and the separate healthy knee together. Do not compare signal intensities across sequences.

![Case and healthy volunteer, independent studies](docs/cine.png)

## Find a structure

In **3D atlas**, search for “lateral meniscus” or an abbreviation such as “ACL”. The index accepts Chinese and English names. With the lateral meniscus selected, look between the femur and tibia, then click the adjacent MRI to enlarge it. The amber highlight marks the selection.

| Goal | Control |
|---|---|
| Find nearby landmarks | In **Full**, select a surface, label or list entry. Use the eye buttons to hide individual structures and **Restore all layers** to bring them back. Switch to the front, side, back or top views. |
| See through surrounding bone | Select **X-ray** and adjust context opacity. This is a transparency setting. |
| Locate the horns and body of a meniscus | Select **Isolate** to see local labels. Select it again to return to the full knee. |
| Understand the layers | Use **Separate** to adjust the spacing. This moves parts away from their anatomical positions. |
| Inspect a cross-section | Select **Section**, choose sagittal, coronal or axial, and drag the millimetre slider. **Flip** keeps the other side. |

Use **Track motion** to follow the selected structure in motion, or **My scans** to open the corresponding MRI guide for a local study. **Injuries** links to relevant library entries. **Case visits** appears when a follow-up study is available.

The [left knee specimen](docs/MODEL.md) is OKS003 from Open Knee(s). Its 14 MRI meshes include four bones, four cartilage surfaces, both menisci and four ligaments. Tibia and fibula are selectable separately. Marrow signal is an MRI-only topic. [Sections](docs/SECTION.md) follow the actual mesh contours. Interior textures and rim highlights are illustrative and cannot show tissue changes or thickness.

## Follow a movement

Select **Patellar cartilage**, then **Patellar view** and **Track motion**. The gold lining on the kneecap moves opposite the teal cartilage of the femur. The patella and its cartilage share one motion path. The fibula follows the tibia. Append `#patella-cartilage` or `#patella-motion` to the offline address for direct access.

![Patellar cartilage during a squat](docs/patellar.png)

![Skiing preset with the knee, whole-body pose and flexion curve](docs/motion.png)

Try **Squat**, select **Fix shin** and click **Bottom** to inspect the kneecap relative to the femur. Switch to **Fix thigh** or **Natural** to see the same instant from another frame of reference. Drag the whole-body view to orbit independently and double-click to reset it.

- **Track a structure** or pick one directly on the model. Toggle bones, cartilage, menisci, cruciate ligaments or collateral ligaments as groups. **Show all** restores the layers.
- Play at ¼×, ½× or 1×. Select a phase, scrub the timeline or drag along the flexion curve to pause at a particular point. **Free flexion** sets an angle between 0° and 100°. Scrub the timeline to return to the cycle.
- Select **Pin angle** in a lateral view, then scrub the timeline. The dashed blue ray holds the reference and the orange arc follows current flexion. Δ is the difference between the displayed angles. Select the pinned angle again to clear it. The guide hides in front and top views. Its rays represent the animation rotations and cannot measure a specimen’s anatomical axes.
- The patella follows its own path. Menisci move with the tibia. Four deforming bundles illustrate the ligaments. Teaching keyframes drive the poses, angles and timing. All four presets use the [same internal motion path](docs/MOTION.md), so a given flexion angle produces the same relative positions inside the knee. The animation cannot predict tissue compression, ligament tension, joint loads or an individual's safe range of motion.

### Mouse, touch and keyboard

| Action | Effect |
|---|---|
| Left drag or one-finger drag | Orbit the knee |
| Right drag or `Shift` + left drag | Pan |
| Wheel or pinch | Zoom |
| Double-click the model | Reset the view |
| **Focus view** / `Esc` | Enter / leave focus view |
| `Space` in Motion | Play or pause |
| `←` / `→` in Motion | Pause and step back or forward by 1% of the cycle |

Playback shortcuts are inactive in input fields, sliders and lists. When a button has focus, Space activates that button. Playback starts automatically on entering Motion unless the system requests reduced motion.

## MRI library and follow-up cases

Search **Library** for a term or symptom. Each entry has an annotated MRI, a reference, a symptom guide and cited sources. The 37 teaching views cover 8 ligament, 10 meniscus, 8 bone and cartilage, 3 patellofemoral and 8 synovial or fluid entries. A single case can provide multiple views. Read each legend separately. Symptoms overlap and search results cannot identify an injury.

![Library with annotated ACL examples](docs/library.png)

The library screenshot shows [Parkar 2016, Figures 3a and 1a](https://doi.org/10.5334/jbr-btr.1197), with atlas annotations. SPL content is subject to the [3D Slicer license](docs/SPL-LICENSE.txt). See [NOTICE.md](NOTICE.md) for thumbnail credits.

**Cases** shows [four comparisons from three published cases](docs/CASES.md). Each includes a separate reference and two visits for the same knee. Follow the numbered pins across the three panels for the ACL, patellar cartilage, lateral meniscus or marrow edema. Select a pin to highlight the corresponding locations, enlarge an image or hide the overlays. The cause of edema in the example remains uncertain.

## View your own MRI locally

Select **Import MRI** and open one study in each slot, or try the public examples first. Choose series and slices independently, adjust grayscale windowing and place temporary numbered pins on the image. Pins belong to a structure, series and slice. Clearing a study or refreshing the page releases the corresponding files and pins.

- The [import guide](docs/IMPORT.md) covers uncompressed little-endian single-frame grayscale DICOM, single-file NIfTI-1, JPEG and PNG. Files stay in browser memory. Identifying text may remain visible in pixels. Keep personal data outside the project and out of public discussions.
- See [Beijing Jingtong and hospital portals](docs/JINGTONG.md) and [agent-assisted import](docs/AGENT-IMPORT.md). Copying instructions does not call an AI service. A separate authorized agent may have its own privacy rules for screenshots and conversations.
- [Reference images](docs/REFERENCES.md), cases and the 3D specimen come from different individuals. Some references come from clinical reviews. Side, plane, sequence and scale may differ. Matching slice numbers can show different landmarks. Imports leave the 3D specimen unchanged. The app provides no automatic registration, segmentation or diagnostic assessment. The annotations have not been clinically validated.

## Development and testing

```sh
python -m pip install playwright==1.65.2
python -m playwright install chromium
python tests/smoke.py
python tests/studio.py
python tests/cine.py
python tests/pairs.py
python tests/agent_import.py
python tools/check.py --zip
python tests/release.py
```

With Chrome already installed, set `ATLAS_BROWSER=chrome` and skip the browser download. Open [tests/importer.html](tests/importer.html) for the standalone synthetic decoder tests. For optional developer tools see [geometry and motion](docs/MODEL.md), [shading](docs/SHADING.md) and [contributing](CONTRIBUTING.md).

The reviewed source archive is written to `dist/OpenKnee-Atlas-source.zip`. Review files and history before sharing. See [SECURITY.md](SECURITY.md). CI builds and tests changes. The separate GitHub Pages workflow requires Pages to be configured for GitHub Actions and a manual run on main. It deploys only a fresh static demo.

## Licensing

Original software is [MIT](LICENSE). Open Knee(s) meshes and adapted geometry, shading and motion data are [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) and article figures require CC BY 4.0 attribution. See [NOTICE.md](NOTICE.md) for annotations, images, model transformations, the preview and the embedded Three.js license.
