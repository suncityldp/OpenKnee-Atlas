# MRI 动图与对照 / MRI cine and comparison

[双侧同步](PAIRS.md)会同时切换病例、健康参考、指针和说明。具备同病种序列或选层的条目优先打开同步对照。相关病例需要手动打开。单击「静态对照」可返回原图。

「静态对照」保留[带编号的参考图](REFERENCES.md)和病例。图标题区分健康志愿者、特定结构的正常外观、无骨关节炎参考和解剖参考。参考图与病例来自不同个体，扫描方向、层面、比例和亮度可能不同。

- 「仅健康侧滚动」在右侧播放另一位健康志愿者左膝 MRI。三方向各有 24 个选定层面。初始方向与病例一致，点击「定位」返回该结构附近的参考层。这个模式没有分割轮廓。
- 「仅解剖侧滚动」在右侧逐层播放一份独立的解剖图谱。切换三个方向，拖动滑条或逐层前进、后退。「定位」回到示例层并暂停。青绿色轮廓只标出参考膝里的解剖结构。若目标没有独立分割，界面显示邻近结构的名称。轮廓不会画到病例上。
- 带「看双期对照」按钮的 4 个病例提供「双期轮播」。左侧交替显示同一病例的[两次检查](CASES.md)，检查时间、影像、编号和文字一起切换。两期之间没有补帧。
- 「增强病例动图」单独打开一例类风湿关节炎膝部 MRI，和当前选中的病种无关。增强前和增强后使用同一层序号同步播放。注射对比剂前后的变化不能用于判断治疗效果。选择「对照健康志愿者」可将增强后的 24 层与健康膝的 24 层冠状位重建并排播放，二者按前后顺序浏览，没有进行配准。

The static comparison distinguishes healthy volunteers from typical appearances of specific structures and anatomical references. In reference-only mode, the selected publication figure stays on the left. The outlines track a separate anatomical reference on the right. They do not delineate disease. The four follow-up examples alternate actual published visits. Neither a slice sweep nor contrast administration represents the evolution of an injury.

## 健康志愿者 / Healthy volunteer

Marco Barbieri, Akshay S. Chaudhari, Catherine J. Moran, Garry E. Gold, Brian A. Hargreaves and Feliks Kogan (2022). [Data from the qDESS B0 mapping study](https://doi.org/10.5281/zenodo.7034725), Zenodo, version 2. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [study](https://doi.org/10.1002/mrm.29465) describes the healthy volunteer cohort. These images are a separate exam from all published injury cases, the SPL anatomy reference and the OKS003 knee model.

OpenKnee Atlas contributors selected the first echo of the first volunteer’s left knee, `sub1/qDESS/LEFT/echo1.nii.gz`, from the bilateral in-vivo volume archive. Display sampling used the actual NIfTI header spacing (0.3125 × 0.3125 × 1.5 mm). We applied a common 0–5276 grayscale window, preserved physical aspect ratio, cropped the view to roughly 132 mm square and rescaled to 320 pixels. The [series index](../assets/cine/contrast.json) contains approximate starting slices for navigation only. No segmentation labels have been transferred to this subject.

| 文件 / File | 图像来源与顺序 / Direction | 原体素索引 / NIfTI index |
| --- | --- | --- |
| `normal-sag.webp` | 原矢状位选层，从内到外 / Selected sagittal, medial to lateral | k = 69 − 2n |
| `normal.webp` | 冠状位重建，从前到后 / Coronal reformat, anterior to posterior | j = 50 + 14n |
| `normal-ax.webp` | 横轴位重建，从下到上 / Axial reformat, inferior to superior | i = 346 − 11n |

Each series uses n = 0…23. Three series provide 72 display frames from **one volunteer**. The separate rheumatoid arthritis viewer can display the same 24 healthy coronal reformats next to the postcontrast series. The two images progress in anatomical order. Their fields of view, scan parameters and slice locations differ. Frame numbers neither imply point correspondence nor allow direct signal comparisons.

## SPL 解剖参考 / Anatomical reference

[SPL Knee Atlas](https://www.openanatomy.org/atlas-pages/atlas-spl-knee.html), Jen Richolt, Marianna Jakab and Ron Kikinis, Surgical Planning Laboratory, Department of Radiology, Brigham and Women’s Hospital, Harvard Medical School. Modified by OpenKnee Atlas contributors under the [3D Slicer license, Part B](SPL-LICENSE.txt). The source describes an anatomy atlas and does not certify whole-knee health.

The adapted images and contours in [series.json](../assets/cine/series.json) use the SPL image volume `Data/I.nrrd` and its label map `Data/seg.nrrd`. Both use left-posterior-superior coordinates. The label map has a reversed row axis, a different pixel pitch and a half-slice shift. We mapped MRI voxel centers into label-index space by physical coordinates, chose the nearest label including the superior neighbor at half-slice ties and omitted labels outside the covered volume. Short boundaries were omitted. Contours were simplified for the 320-pixel display. A contour can be offset from an apparent image edge. It is unsuitable for measurement.

| 文件 / File | 内容 / Content | 帧数 / Frames |
| --- | --- | ---: |
| `axial.webp` | 原始横轴层面，按原文件顺序 / Native axial slices in source order | 120 |
| `sagittal.webp` | 矢状位重建，原体数据列索引 64 至 442，间隔 6 / Sagittal reformats | 64 |
| `coronal.webp` | 冠状位重建，原体数据行索引 76 至 454，间隔 6 / Coronal reformats | 64 |

The index ranges are zero based. The display uses one grayscale window across the reference, resampling to the physical aspect ratio with black padding as needed and WebP compression. The two reformatted planes come from the same volume. The default green playback interval spans the first to last marked slice for the chosen landmark. The slider can access the whole displayed stack.

## 独立增强病例 / Contrast series

Daniel Gut (2022). [Knee and sacroiliac joints MRI scans](https://doi.org/10.17632/425fcppvkn.1), v1, Mendeley Data. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [case series](../assets/cine/contrast.json) adapt the precontrast and postcontrast knee volumes named `KNEE_1_448_448_33_2_.raw`. No sacroiliac images were used. The source supplies rheumatoid arthritis history but no slice-level lesion outlines. Laterality is unspecified.

OpenKnee Atlas contributors decoded unsigned big-endian 16-bit pixels, selected source slices 2 through 25 of 33 (one based) in the supplied order, applied a common grayscale window of 0–920, resized both 448-pixel squares to 320 pixels and encoded two WebP sheets, `ra-pre.webp` and `ra-post.webp`. The coronal plane is identified by anatomy. Slices with matching indices are shown together without claiming exact registration or comparable enhancement measurements.

## 复验 / Verification

`python -B tests/cine.py` runs the offline browser checks in a built checkout using the same Playwright environment as [the smoke suite](../tests/smoke.py). It verifies image changes, per-slice outlines, real follow-up panel changes, pause, speed, scrubbing, enlargement and mobile navigation.
