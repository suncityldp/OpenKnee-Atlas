# 髌下脂肪垫配准 / Infrapatellar fat body registration

## 来源与改动

髌下脂肪垫来自 [SPL Knee Atlas](https://www.openanatomy.org/atlas-pages/atlas-spl-knee.html) 的独立 MRI 分割。原作者是 Jen Richolt、Marianna Jakab、Ron Kikinis，所属机构为 Surgical Planning Laboratory, Department of Radiology, Brigham and Women’s Hospital, Harvard Medical School。原图谱发布于 2015 年 9 月。使用[公开下载包 knee-2016-09.zip](https://www.openanatomy.org/atlases/nac/knee-2016-09.zip) 中的表面，适用 [3D Slicer 许可 Part B 及前言](SPL-LICENSE.txt)。发布修改版时须一同保留许可和署名。

本项目对原始表面做过去重、连通域筛选、配准和简化。查看器还为动作演示调整了软组织与周围结构的间隙。SPL 左膝与 [Open Knee(s) OKS003](MODEL.md) 属于不同标本。教学模型只能展示大致位置关系，不能用于估算个人体积、病变大小或组织受力。

## 数据核对

- `Data/knee.ctbl` 将 9 标为 `infrapatellar_fat_body`。`Data/seg.nrrd` 中该标签有 408,224 个体素，对应 `Data/Model_9_infrapatellar_fat_body.vtk`。使用该独立表面保留原始轮廓。
- 原始 MRI `Data/I.nrrd` 为 512 × 512 × 120，间距 0.27344 × 0.27344 × 1 mm。分割标签为 512 × 512 × 119，间距约 0.27734 × 0.27734 × 1 mm。原点不同，第二轴朝向相反。叠加需用各自的空间方向和原点转换。
- 两个 NRRD 文件的物理坐标系均为 LPS。将分割体素中心转换到物理坐标，翻转前两轴得到 [RAS 坐标](https://slicer.readthedocs.io/en/latest/user_guide/coordinate_systems.html)，对应这版 VTK。四骨、半月板及脂肪垫的各轴极值与 VTK 极值相差均小于 1 mm。腓骨位于左外侧，髌骨在前，符合左膝方向。这个核对只用于确认轴向。
- 配准参考包含股骨 95、胫骨 96、腓骨 97、髌骨 98 和外侧、内侧半月板 81、82。没有用 SPL 骨面替换 OKS003 骨面。

## 变换与复验

1. 以两个半月板的面积加权中心确定原点和内外侧方向。用上方轴构造前方轴，根据两个半月板中心间距初始化统一缩放比例。
2. 对四块骨分别寻找同名目标骨上最近的顶点。过滤扫描两端约 3 mm 范围内的点，按固定顺序等间隔采样，各骨总权重相同。用权重 `1 / (1 + (d/3)²)` 降低远点的影响，迭代拟合一个整体旋转、平移和统一缩放。旋转保持左右方向，不允许镜像。半月板仅参与初始化及复核。
3. 将上述变换应用于脂肪垫。去除 15 对重复面及 5 个微小的分离壳体，保留 74,245 个顶点的闭合主体，以 0.15 mm 容差简化到 9,352 个三角面。简化前后的配准体积分别为 30,248.79 与 30,248.09 mm³。后续为活动避让进行的调整不计入该步骤。
4. 变换后查看器坐标为毫米，正 X 指外侧，正 Y 指上方，正 Z 指前方。以下矩阵左乘齐次列向量，统一缩放系数约为 0.98378。

```text
-0.90912564  -0.30037964   0.22602780  -5.28325751
 0.24404686  -0.02168474   0.95278372  15.72345519
-0.28593290   0.93655099   0.09455440  12.87470743
 0            0            0            1
```

下表使用源 VTK 的全部非端部顶点，计算变换后到相应目标网格最近顶点的单向距离。该结果受两个标本的解剖差异、姿态和顶点密度影响。脂肪垫在 OKS003 中没有对应分割，无法据此验证其组织边界精度。配准后仍需单独做间隙处理和[运动碰撞检查](MOTION.md)。

| 参考结构 / Reference | 中位距离 / Median (mm) | 第 95 百分位 / P95 (mm) |
|---|---:|---:|
| 股骨 / Femur | 1.98 | 6.60 |
| 胫骨 / Tibia | 1.33 | 4.13 |
| 腓骨 / Fibula | 1.56 | 4.47 |
| 髌骨 / Patella | 1.38 | 3.74 |
| 外侧半月板 / Lateral meniscus | 1.43 | 4.33 |
| 内侧半月板 / Medial meniscus | 1.30 | 5.35 |

## Reproduction

The SPL Knee Atlas surfaces have been modified by OpenKnee Atlas contributors. The [license and attribution](SPL-LICENSE.txt) apply to this material. This cross-specimen educational registration uses identified MRI-derived geometry. The source includes a separate infrapatellar fat body label. The target has no such reference label, so the bone residuals do not measure fat body accuracy.

Unpack the [archive](https://www.openanatomy.org/atlases/nac/knee-2016-09.zip) locally. Use the dependencies in [mesh-requirements.txt](../tools/mesh-requirements.txt) and the existing `assets/mesh.json`. Run from the repository root with a local output path.

```sh
python tools/register_spl.py /path/to/knee-2016-09/Data aligned.npz
```

The [registration tool](../tools/register_spl.py) verifies all seven VTK file hashes before use. It checks the orientation, convergence, reference residuals and fat body topology. The intermediate NumPy archive holds the homogeneous `matrix`, the registered vertices `fat`, triangle indices `fatFaces` and six transformed reference meshes. These are intermediate fitting surfaces. The animation uses additional clearance adjustments.
