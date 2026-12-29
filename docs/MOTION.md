# 运动模型与复验 / Motion geometry and verification

运动页用同一套左膝几何演示走路、跑步、下蹲和滑雪。动作预设改变屈膝角随时间的变化以及大腿朝向。摆到同一屈膝角时，各结构之间的相对位置相同。导入图片不会改变这套轨迹。

The walking, running, squatting and skiing presets use one left-knee model. They vary knee flexion and thigh orientation over time. At a given flexion angle the relative positions inside the knee are the same across activities. Importing images does not alter the geometry.

## 结构如何运动 / What moves

[模型说明](MODEL.md)列出公开标本 OKS003 的来源、许可和坐标系。另有 [3 个补充部件及独立碰撞审计](LAYERS.md)。本页的 14 个基础部件使用来自同一标本的 MRI 分割。运动页保留其中 10 个表面，分成 3 个刚体，另用 4 条可弯曲的示意束代替静态韧带。

| 结构 | ID | 运动方式 |
| --- | --- | --- |
| 股骨组 / Femoral group | `femur`, `cartFemur` | 股骨与股骨软骨固定，作为局部参考系 / Local reference frame |
| 小腿组 / Lower leg | `tibia`, `fibula`, `cartMed`, `cartLat`, `mm`, `ml` | 胫腓骨、两侧平台软骨和两个半月板一起旋转和滑动 / Rotate and glide together |
| 髌骨 / Patella | `patella`, `cartPatella` | 髌骨与软骨一起随屈膝下移、后移并旋转 / Descends, moves posteriorly and rotates |
| 交叉韧带 / Cruciate ligaments | `acl`, `pcl` | 前、后交叉韧带分别用弯曲的网格束表示 / Two independently fitted bundles |
| 侧副韧带 / Collateral ligaments | `mcl`, `lcl` | 内、外侧副韧带随两端相对位置改变形状 / Two bundles change shape as the bones move |

**刚体轨迹**　[mesh-motion.json](../assets/mesh-motion.json) 每 1° 保存一行，范围为 0° 至 100°。先绕模型原点的 X 轴正向旋转，再加三维位移。小腿转角取屈膝角，位移来自 `translations`。髌骨的转角和位移来自 `patella`，转角参考[负重屈膝研究](https://pubmed.ncbi.nlm.nih.gov/23778643/)，取屈膝角的约三分之二。位移根据网格外形调整。角度单位为度，长度单位为毫米。切换观察参照时整体旋转模型，内部关系不变。

**韧带示意束**　[ligaments.py](../tools/ligaments.py) 从近似附着区和预设截面出发，拟合弯曲中心线。脚本用间隔 0.55 mm 的网格估算到股骨组和小腿组的距离，再调整中心线与截面，给周围组织留出空间。后交叉韧带靠近小腿的一段弯曲较急，局部收窄截面以避免内弧折叠。每条束的两端在初始姿态投影到邻近骨表面。运动时参考点随对应的骨移动，末端截面保留很小的显示间隙，未模拟纤维嵌入骨面的细节。切换至运动页时，即使屈膝角为 0°，韧带外形也可能与静态图谱不同。

**数据格式**　[ligaments.json](../assets/ligaments.json) 每 2° 保存一帧，共 51 帧。每条束由 26 圈组成，每圈 20 个点，共 520 个顶点和 1,036 个三角形。四条束共用索引表。每个 `frames[id]` 是按帧、顶点、XYZ 排列的小端有符号 16 位整数，经 Base64 编码，解码后乘以 0.01 还原毫米坐标。韧带顶点已在模型坐标系内，无需再次套用小腿变换。播放时，刚体轨迹逐列线性插值，韧带逐顶点线性插值。

The [static atlas](MODEL.md) contains 14 MRI-derived surfaces from public specimen OKS003. Motion keeps ten surfaces in three rigid groups and replaces the four static ligaments with flexible illustrations. Apply positive X rotation about the origin before translation. Rigid transforms are tabulated at 1° intervals. The patella uses an approximate [two-thirds rotation ratio](https://pubmed.ncbi.nlm.nih.gov/23778643/). Translation is fitted to the displayed surfaces.

The bundle generator uses approximate attachment regions, curved centre lines and a 0.55 mm distance grid. It adjusts paths and narrows sections near other structures. The inner PCL bend tapers locally to avoid folding. Each terminal ring follows a reference point projected onto the nearest bone surface in the rest pose, with a small display gap. The bundles can differ from the static ligaments even at 0°. Each bundle has 51 frames at 2° intervals, 520 vertices and 1,036 triangles. Decode each Base64 block as signed little-endian 16-bit XYZ values in frame order, then multiply by 0.01 for millimetres. Interpolate rigid table columns and model-space bundle vertices linearly. The bundle vertices already include motion.

## 采样复验 / Sampled checks

从项目根目录运行，使用与 [MODEL.md](MODEL.md) 相同的隔离 Python 环境。复验仅读取已生成的资产。如需重建，请先生成刚体轨迹，再生成韧带。

Run from the project root with the [model build dependencies](../tools/mesh-requirements.txt). The verification commands read the saved assets. To regenerate them, run the same scripts in order without `--verify-only`.

```sh
python -B tools/mesh_motion.py --verify-only
python -B tools/ligaments.py --verify-only
```

屈膝范围为 0° 至 100°。播放器把动画内部屈曲角和手动屈伸值都对齐到 0.1° 的刻度，含两端共 1,001 个角度。以小腿和髌骨的刚体轨迹计算各组织位置，韧带在对应网格帧间插值。观察方向和大腿姿态改变整组模型的朝向，不改变组织之间的相对位置。表中前两行由 `mesh_motion.py` 按组复验，后两行由 `ligaments.py` 逐对复验。

| 检查对象 / Pair type | 每姿态相对位置可变的组合 / Pairs per pose | 共检查 / Total |
| --- | ---: | ---: |
| 同一刚体组内部 / Within rigid groups | 相对位置不变，检查一次 / Invariant | 17 |
| 三组刚体之间 / Across rigid groups | 28 | 28,028 |
| 四条韧带与十个刚体表面 / Bundles against rigid surfaces | 40 | 40,040 |
| 四条韧带之间 / Between bundles | 6 | 6,006 |

本版未检出不同网格之间的实体重叠。股骨组与小腿组最近间距在 0.0159 至 0.2099 mm 之间。髌骨组与股骨组的最近距离为 0.0376 至 0.2421 mm。四条示意韧带分别对股骨与各自远端骨面计算最近表面距离，外侧副韧带的远端对应独立的腓骨，1,001 个姿态共 8,008 个结果，范围为 0.06140 至 0.11850 mm。这是网格之间为显示而保留的间隙，不能用于临床测量。

除外部碰撞外，`ligaments.py` 还检查每一条束自身的网格。先以三角形包围盒筛选可疑组合，再对不共享顶点的面片双向检查边线内部是否穿过另一面片的内部。4 条束共检查 4,004 个姿态，未检出这种穿插。该检测不覆盖共面重叠、共享顶点的面片，或恰好发生在边界上的接触。

At the 1,001 internal poses from 0° through 100° in 0.1° steps used by playback and manual flexion, no solid overlap was detected between distinct meshes. Minimum femoral-to-lower-leg gaps ranged from 0.0159 to 0.2099 mm. The 8,008 minimum distances from each bundle to the femur and to its distal bone (fibula for LCL, tibia for the others) ranged from 0.06140 to 0.11850 mm. These are visual clearances.

The verifier also screened 4,004 individual bundle poses for internal crossings. After bounding-box filtering, it tests whether the interior of a triangle edge pierces another triangle's interior, in both directions. No such crossings were detected. This test excludes triangles sharing vertices, coplanar overlaps and exact boundary contacts.

### 分层与近景 / Separation and close-up

「分层」将每个部件沿预设向量平移，髌骨与其软骨使用完全相同的位移。股骨、股骨软骨及两条交叉韧带保持相对位置，以免分离时穿过髁间窝的边缘。101 档分层间距 × 91 对网格，共 9,191 次实体交集检查，均未检出重叠。「髌股近景」仅改变相机、可见材质和标记，使用同一套运动轨迹。

The separation audit covers all 101 slider settings and all 91 pairs, including the original pose. Patellofemoral close-up changes framing and shading without changing the joint geometry.

另见 [脂肪垫与后囊两层的新增 45 对网格检查](LAYERS.md)。

## 使用边界 / Limits

这些姿态用于理解位置关系。半月板跟随小腿，未模拟负重下软骨压缩、半月板形变、胫骨轴向旋转或左右股骨髁独立滚滑。髌骨软骨随髌骨刚性移动，髌股间隙不能用作软骨厚度。韧带截面可随避让而改变，长度、体积和表面间距都不能作为张力、松弛或撕裂程度的依据。

核查范围是本应用渲染的角度刻度。连续空间中刻度之间的任意姿态、其他轨迹或外部渲染器不在验证范围内。预设动作来自教学关键帧，不能据此判断个人活动安全范围或复运动时机。

The menisci move with the lower leg. The model omits tissue compression, meniscal deformation, tibial axial rotation and separate medial and lateral rolling mechanics. Patellar cartilage follows the patella rigidly. Bundle cross-sections can change to maintain clearance. Surface distances, volumes and lengths cannot establish cartilage thickness, ligament tension, laxity or tear severity.

Discrete checks cannot rule out crossings between samples. The presets use teaching keyframes. They cannot determine an individual's safe range of motion or readiness to return to sport.
