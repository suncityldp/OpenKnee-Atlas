# Licenses and attribution · 授权与署名

| Scope | Terms | Provenance |
|---|---|---|
| Original application code, tests, tools and documentation except separately credited material | [MIT](LICENSE) | OpenKnee Atlas contributors, 2026 |
| `vendor/three.min.js` | [MIT, full notice](vendor/THREE-LICENSE.txt) | [Three.js r160](https://github.com/mrdoob/three.js/tree/r160). The build wraps the module exports for local use. |
| `assets/mesh.json`, `assets/mesh-motion.json`, `assets/ligaments.json`, `assets/shading.json` | [CC BY-SA 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/) | Open Knee(s) Development Team, [OKS003](https://simtk.org/svn/openknee/oks/oks003/Geometry/). See [source notice](docs/OPENKNEE-LICENSE.txt), [file list and changes](docs/MODEL.md), [motion](docs/MOTION.md) and [vertex lighting](docs/SHADING.md). |
| Figures in `assets/refs/` (except `spl-*`), `assets/case/` and `assets/lesions/` | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | See the full [reference](docs/REFERENCES.md) and [case](docs/CASES.md) credits, links, figure numbers and licenses. |
| `assets/atlas.json`, `assets/case/cases.json`, `assets/topics.json`, `assets/lesions/*.json` and the library preview | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) for original annotations and adaptations | The contributors added display windows, numbered overlays, translations and descriptions. Retain the underlying works’ notices, including the figure credits below. |

## Synchronized teaching panels · 同步阅片

- See the [complete paired-series credits and transformations](docs/PAIRS.md) and [frame index](assets/cine/pairs.json). Each panel retains its indicated terms. The collection includes CC BY 2.0, CC BY 4.0 and an osteoarthritis sequence adapted under CC BY-SA 4.0. These are separate works from the software.
- [Paired-view preview](docs/paired.png) shows a crop of [Angoorani et al., Fig. 2B](https://doi.org/10.1002/ccr3.73465), and a [Barbieri et al.](https://doi.org/10.5281/zenodo.7034725) healthy sagittal reformat with a planar similarity transform and new annotations, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## SPL and MRI sequences · 补充结构与连续影像

- Jen Richolt, Marianna Jakab and Ron Kikinis, Surgical Planning Laboratory, Brigham and Women’s Hospital, Harvard Medical School. [SPL Knee Atlas](https://www.openanatomy.org/atlas-pages/atlas-spl-knee.html), 2015. The [3D Slicer License, preamble and Part B](docs/SPL-LICENSE.txt) accompanies the modified content and applies to its use and redistribution. Keep it with the data, documentation, offline build and affected visual material.
- OpenKnee Atlas contributors aligned and trimmed the segmented fat pad, estimated a regional posterior capsular profile, added a schematic lining and fitted poses to OKS003. See [registration](docs/REGISTRATION.md) and [layer construction](docs/LAYERS.md). The new contributions to `assets/layers.json` and renderings use [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) with the original SPL notice retained. The [fat pad](docs/fat.png) and [capsular cutaway](docs/capsule.png) previews contain SPL reformats. The original meshes remain subject to their own terms.
- The contributors resliced and windowed SPL MRI, added contours and generated `assets/refs/spl-*.webp`, `assets/cine/series.json` and the three SPL plane sheets. SPL's notice also applies to these materials.
- [Barbieri et al. (2022)](https://doi.org/10.5281/zenodo.7034725) and [Daniel Gut (2022)](https://doi.org/10.17632/425fcppvkn.1) supply healthy volunteer and rheumatoid knee series respectively under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The contributors selected planes and slices, windowed intensities, assembled WebP sheets and prepared the [comparison preview](docs/cine.png). See [cine sources](docs/CINE.md) for details. Additional attribution and licensing are embedded in the viewer.

## Open Knee(s) model and renderings · 模型与渲染

**Open Knee(s) by Open Knee(s) Development Team**, [SimTK project](https://simtk.org/projects/openknee), [OKS003 source geometry](https://simtk.org/svn/openknee/oks/oks003/Geometry/), [methods paper](https://doi.org/10.1007/s10439-022-03074-0). These assets were obtained from the project’s Subversion repository. This distribution follows the [license notice in that repository](https://simtk.org/svn/openknee/license.txt), reproduced in [OPENKNEE-LICENSE.txt](docs/OPENKNEE-LICENSE.txt). The model and its adaptations are distributed under [Creative Commons Attribution-ShareAlike 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/). Keep the attribution, source, license and modification notices. Distribute adaptations under the applicable ShareAlike terms.

OpenKnee Atlas contributors selected 14 MRI-derived surfaces from one left knee, aligned them, limited long-bone extent, simplified triangles, trimmed intersections, quantized positions, computed surface lighting and fitted motion trajectories and flexible ligament illustrations. [Section textures](docs/SECTION.md), colors and motion are generated visual aids. The source segmentation supplies the static shapes.

- [Atlas preview](docs/preview.png), [patellofemoral close-up](docs/patellar.png), [motion preview](docs/motion.png) and the offline motion video (`OpenKnee-Atlas-motion.mp4`) show this adapted OKS003 model. The project distributes these previews and its model renderings under CC BY-SA 3.0. This does not change the terms of the independent software or the separately credited MRI images.
- MRI source figures retain CC BY 4.0. Lateral meniscus reference image by Lefevre et al. (2016), [Fig. 1c](https://doi.org/10.1155/2016/8329296). Patellar cartilage reference image by Sedaghat et al. (2026), [Fig. 4A](https://www.mdpi.com/2379-139X/12/2/18). See [full author credits and figure numbers](docs/REFERENCES.md) for the cropped, annotated views.
- The athlete, equipment, movement cues and flexion curve are original application graphics. The animation is an educational interpretation by OpenKnee Atlas contributors. It is independent of the source project’s finite-element simulations.

## Injury library · 伤情库

- [Ligaments and menisci](docs/LESIONS-SOFT.md) · 14 additional teaching views.
- [Bones, cartilage and patellar alignment](docs/LESIONS-BONE.md) · 9 additional teaching views.
- [Synovium, fluid and related tissues](docs/LESIONS-FLUID.md) · 10 additional teaching views.
- [Longitudinal examples](docs/CASES.md) · 4 initial views with follow-up.

The library preview features A. P. Parkar (2016), [Figures 3a and 1a](https://doi.org/10.5334/jbr-btr.1197), and thumbnails from the [ligament](docs/LESIONS-SOFT.md) and [follow-up](docs/CASES.md) sources. These are cropped, scaled and annotated under CC BY 4.0. The bibliography in [topics.json](assets/topics.json) links to clinical reading. Linked articles retain their own terms. The project supplies its own symptom summaries.

Source images are displayed through cropped viewports. The source studies, model and imported data are independent. Nothing here implies endorsement by the authors, publishers or institutions. The source ZIP contains the full notices. The standalone HTML includes the software licenses and links to the underlying publications and media terms under **Sources**.

应用源码、工具和测试采用 MIT 许可。模型取自 Open Knee(s) Development Team 的左膝标本 OKS003。爱膝对表面做了统一定向、范围裁切、简化、去重叠和量化，生成光照、韧带示意及运动数据。模型、上述改编数据及其渲染图按 CC BY-SA 3.0 共享，再分发请保留作者、来源、许可及改动说明，并遵守相同方式共享条款。论文图像、文字标注和第三方库分别适用上表所列条款。用户导入的影像不因使用本项目而获得公开授权。爱膝独立开发，与 Open Knee(s) 研究团队无隶属关系。
