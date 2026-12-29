# 左膝模型来源与验证 / Left knee model

## 来源与使用边界

图谱共 17 个部件。[补充模型](LAYERS.md)另有髌下脂肪垫和后囊的两层局部示意。以下 14 个基础表面来自 **Open Knee(s) 的同一例左膝 OKS003**。髌骨软骨有独立的 MRI 分割，胫骨、腓骨也各自有独立边界。图谱可以用来了解位置和形状。个人导入的影像、文献例图与模型互相独立，不做自动配准。模型不能用来判断个人软骨厚度、损伤或韧带稳定性。

- **作者与来源**　Open Knee(s) Development Team，[SimTK 项目页](https://simtk.org/projects/openknee)。原始文件来自 [OKS003 几何目录](https://simtk.org/svn/openknee/oks/oks003/Geometry/)，读取时 SVN 显示 r3413。上游另提供 [MRI 分割标签](https://simtk.org/svn/openknee/oks/oks003/segmentation/)。
- **侧别与方法**　[标本元数据](https://simtk.org/svn/openknee/oks/oks003/metadata.xml) 将膝关节标为 `left`。[同标本软骨研究](https://pmc.ncbi.nlm.nih.gov/articles/PMC7655550/) 也记录了 OKS003 的侧别。Chokhandre 等的 [Open Knee(s) 模型论文](https://doi.org/10.1007/s10439-022-03074-0) 介绍了 MRI 采集、分割、表面处理和有限元建模步骤。本项目读取其表面文件，自行制作教学动画。
- **许可**　[SVN 许可声明](https://simtk.org/svn/openknee/license.txt) 的[本地副本](OPENKNEE-LICENSE.txt)随项目提供。本项目对这些文件及其几何改编采用 [CC BY-SA 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/)。再分发请注明原作者、来源、许可和改动，改编作品遵循相同方式共享条款。代码与其他素材的条款见[授权与署名](../NOTICE.md)。

### 从同一标本选取的表面

保留上游 AGS 系列的处理后网格，避免将同一部位的替代分割重复装入图谱。原项目 16 种组织中，髌韧带（髌腱，PTL）和股四头肌腱（QAT）不在本版展示范围。此组文件没有独立的髌下脂肪垫、滑膜或关节囊分割。实验配准标记不属于关节结构。

每行文件名链接直达上游 STL。末两列是本项目导出后的三角面数及接触面裁剪造成的体积变化，百分比相对于简化后的网格，四舍五入至两位小数。体积变化只反映制图过程。

| ID | 结构 · Surface | 来源文件 · Source STL | 三角面 | 裁剪比例 |
|---|---|---|---:|---:|
| `femur` | 股骨下端 · Femur | [oks003_FMB_AGS_LVTIT.stl](https://simtk.org/svn/openknee/oks/oks003/Geometry/oks003_FMB_AGS_LVTIT.stl) | 23,330 | 0.00% |
| `tibia` | 胫骨上端 · Tibia | [oks003_TBB_AGS_LVTIT.stl](https://simtk.org/svn/openknee/oks/oks003/Geometry/oks003_TBB_AGS_LVTIT.stl) | 18,494 | 0.00% |
| `fibula` | 腓骨上端 · Fibula | [oks003_FBB_AGS_LVTIT.stl](https://simtk.org/svn/openknee/oks/oks003/Geometry/oks003_FBB_AGS_LVTIT.stl) | 5,126 | 0.00% |
| `patella` | 髌骨 · Patella | [oks003_PTB_AGS_LVTIT.stl](https://simtk.org/svn/openknee/oks/oks003/Geometry/oks003_PTB_AGS_LVTIT.stl) | 6,982 | 0.00% |
| `cartFemur` | 股骨关节软骨 · Femoral cartilage | [oks003_FMC_AGS_03_LVTIT.stl](https://simtk.org/svn/openknee/oks/oks003/Geometry/oks003_FMC_AGS_03_LVTIT.stl) | 23,878 | 1.24% |
| `cartMed` | 胫骨内侧平台软骨 · Medial tibial cartilage | [oks003_TBC-M_AGS_LVTIT_02.stl](https://simtk.org/svn/openknee/oks/oks003/Geometry/oks003_TBC-M_AGS_LVTIT_02.stl) | 6,450 | 1.10% |
| `cartLat` | 胫骨外侧平台软骨 · Lateral tibial cartilage | [oks003_TBC-L_AGS_LVTTIT_02.stl](https://simtk.org/svn/openknee/oks/oks003/Geometry/oks003_TBC-L_AGS_LVTTIT_02.stl) | 5,260 | 1.64% |
| `cartPatella` | 髌骨关节软骨 · Patellar cartilage | [oks003_PTC_AGS_LVTIT.stl](https://simtk.org/svn/openknee/oks/oks003/Geometry/oks003_PTC_AGS_LVTIT.stl) | 6,850 | 0.71% |
| `mm` | 内侧半月板 · Medial meniscus | [oks003_MNS-M_AGS_02_LVTIT.stl](https://simtk.org/svn/openknee/oks/oks003/Geometry/oks003_MNS-M_AGS_02_LVTIT.stl) | 7,854 | 0.45% |
| `ml` | 外侧半月板 · Lateral meniscus | [oks003_MNS-L_AGS_02_LVTIT.stl](https://simtk.org/svn/openknee/oks/oks003/Geometry/oks003_MNS-L_AGS_02_LVTIT.stl) | 8,282 | 0.15% |
| `acl` | 前交叉韧带 · Anterior cruciate ligament | [oks003_ACL_AGS_LVTIT.stl](https://simtk.org/svn/openknee/oks/oks003/Geometry/oks003_ACL_AGS_LVTIT.stl) | 6,418 | 0.91% |
| `pcl` | 后交叉韧带 · Posterior cruciate ligament | [oks003_PCL_AGS_LVTIT.stl](https://simtk.org/svn/openknee/oks/oks003/Geometry/oks003_PCL_AGS_LVTIT.stl) | 3,400 | 2.29% |
| `mcl` | 内侧副韧带 · Medial collateral ligament | [oks003_MCL_AGS_02_LVIT.stl](https://simtk.org/svn/openknee/oks/oks003/Geometry/oks003_MCL_AGS_02_LVIT.stl) | 5,860 | 0.02% |
| `lcl` | 外侧副韧带 · Lateral collateral ligament | [oks003_LCL_AGS_LIT.stl](https://simtk.org/svn/openknee/oks/oks003/Geometry/oks003_LCL_AGS_LIT.stl) | 3,534 | 0.00% |

## 坐标与表面处理

[mesh_build.py](../tools/mesh_build.py) 在 `OBJECTS` 中为每个 ID 固定文件名和原始字节的 SHA-256。只读取上述 14 个二进制 STL，先核对散列，再解码三角面、合并同坐标顶点。更新上游文件时应重新核实授权、标本、左右侧及网格关系。

1. 以两个半月板表面积加权质心的中点为原点，以内侧指向外侧的质心连线为 X 轴。以上游的 +Z 为上方参考，构建正交坐标系。14 个结构共用一次刚体变换。显示坐标以毫米为单位，+X 朝外侧、+Y 朝上、+Z 朝前。正面看左膝，腓骨在画面右侧。
2. 长骨保留关节附近部分，股骨向上、胫骨与腓骨向下各以距原点 110 mm 为裁切上限。使用 Manifold 以 0.035 mm 容差简化网格。
3. 独立分割之间存在小范围重叠。按表格顺序保留先处理的结构，对重叠处沿先处理表面的顶点法线向外偏移 0.04 mm 后做布尔裁剪，再以 0.006 mm 容差简化裁剪面。髌骨软骨与髌骨、股骨软骨接触，裁剪比例为 0.71%。这些人为间隙不能用来测量关节间隙。
4. [mesh.json](../assets/mesh.json) 按 ID 保存展平的坐标 `positions` 和三角面索引 `indices`。坐标保留 4 位小数，复验使用与渲染一致的 float32。交付网格含 65,887 个顶点、131,718 个三角面。14 个结构各自闭合、连通、面绕序一致，91 对静态实体交集检查通过。

## 屈伸示意与碰撞检查

髌骨软骨与髌骨共用姿态，腓骨随胫骨移动。四条韧带在动作模式中以可弯曲的示意束展示。检查方法和采样局限见[运动模型与复验](MOTION.md)。

## 教学分层 / Separated view

分层使用 [mesh-motion.json](../assets/mesh-motion.json) 中的 `spread` 向量。滑块的范围为 0% 到 100%，步长 1%。每个网格的显示位移等于该向量乘以滑块百分比。需要查看贴合面的细节时，可隐藏相邻骨骼或单独观察软骨。分层仅用于展示空间关系，不能用来测量实际间隙。

## Reproduction

See [supplementary geometry](LAYERS.md) for the fat pad and two posterior patches. All 14 base surfaces come from the same left-knee specimen, OKS003, by the Open Knee(s) Development Team. The patellar cartilage and fibula each have their own MRI-derived boundaries. The original patellar and quadriceps tendons are outside the scope of this viewer. The project reorients the surfaces together, limits long-bone extent, simplifies meshes, trims overlaps and quantizes coordinates. The output has 65,887 vertices and 131,718 triangles. All 91 static pairs passed solid intersection checks. Motion and separated views are teaching aids. See [motion methods and limits](MOTION.md) for the difference between anatomical surfaces and animated illustrations.

The application already includes the derived surfaces. To reproduce them, save the 14 STL links in the table to a single directory outside the project, keeping their filenames. With an isolated Python environment and the current project as working directory, run the following commands. Replace `/path/to/Geometry` with the actual directory. The builder performs no network access.

```sh
python -m pip install -r tools/mesh-requirements.txt
python tools/mesh_build.py /path/to/Geometry
```

The reference static export on Windows x64 with Python 3.14 reproduced SHA-256 `bc608d02c60047ad667112ed1def857bc2e63252787109bd63b90c55b7b4cd58` in two runs. Floating-point simplification can vary by platform. Refresh [vertex lighting](SHADING.md), [motion tables and ligament bundles](MOTION.md) after geometry changes, then review the corresponding entries in [SHA256SUMS](../assets/SHA256SUMS).

To check committed surfaces, trajectories and bundles without downloading the source files, use the same dependencies and run these checks from the project root.

```sh
python tools/mesh_build.py --verify-only
python tools/mesh_motion.py --verify-only
python tools/ligaments.py --verify-only
```
