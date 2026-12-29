# 髌下脂肪垫与后囊 / Infrapatellar fat pad and posterior capsule

[基础模型](MODEL.md)的四块骨、四个软骨表面、两侧半月板和四条韧带仍取自 OKS003。新增三个可选部件均采用同一左膝坐标系，来源和证据各不相同。

| 部件 | 形状依据 | 观察方法 |
| --- | --- | --- |
| 髌下脂肪垫 / fat | [SPL Knee Atlas](https://www.openanatomy.org/atlas-pages/atlas-spl-knee.html) 的独立分割，标签 9。依据四骨[配准](REGISTRATION.md)，经接触面修整 | 地址后缀 `#fat` 或 `#fat-motion`，从外侧看髌骨下方 |
| 关节囊后部 / capsule | SPL MRI 后方条带区域的局部轮廓估计。没有独立的完整囊壁标签 | `#capsule` 或 `#capsule-motion`。开窗模式只裁去显示层中的一部分，点「整体」还原 |
| 滑膜后部示意 / synovium | 依据关节囊内衬关系构造，厚度和褶皱均为教学示意 | `#synovium` 或 `#synovium-motion`。粉色表示内层，与疾病严重程度无关 |

## 数据边界

- [SPL 原始数据](https://www.openanatomy.org/atlases/nac/knee-2016-09.zip) 的 `Data/I.nrrd` 是横断面序列，SHA-256 为 `da22368c7fda80d425b978bae777d11065c74404221fe077b8ed92e9d50e44bb`。原始像素的三维方向、原点和标签体差异见[坐标记录](REGISTRATION.md)。静态 MRI 参照图将模型坐标经四骨配准的逆变换映回 SPL 原片，按 0.25 mm 间隔线性重采样。脂肪垫矢状面取 x=6，后囊横断面取 y=15。标记仅指区域。
- 在图谱坐标 y = −9、−3、3、9、15、21、27、33 mm 的重建横断面，每层记录 17 个后方区域深度参考点。见 [layers.py](../tools/layers.py) 的 `AXIAL`。从这些粗略位置插值成曲面，向髁间区与两端收窄，再顺应现有模型后缘。没有把髁间窝深部、前囊、髌上隐窝或整圈滑膜虚构成已分割区域。
- 后囊的纤维外层和滑膜内衬参考[后囊解剖综述](https://pmc.ncbi.nlm.nih.gov/articles/PMC12356331/)。图谱没有连续可分辨的滑膜边界，也未把积液掩码当作滑膜。颜色、厚度和开窗仅解释层次，无法用于判断炎症或损伤。[滑膜影像综述](https://pmc.ncbi.nlm.nih.gov/articles/PMC7944671/)
- 两个标本来自不同个体。原脂肪垫配准后约 30,248 mm³。为避让骨面、软骨和半月板，采用 0.65 mm 距离场、5° 间隔的动作包络及表面简化，显示网格约 24,591 mm³，比初配准小约 18.7%。这是显示取舍，不能当成个体体积、缺损或受压程度。原始 MRI 轮廓保留在影像查看器中。

## 运动与碰撞复验

髌下脂肪垫按上下位置混合髌骨和小腿的轨迹。后囊与内衬共享曲面参数，随屈曲改变跨度和弧度，参考后方组织包络留出间距。两层以不同距离向后移开展示。0° 处同时避让静态分割韧带和运动示意束，防止从图谱切换到动作页时初始姿态相互穿插。各层每 2° 存一帧，取整至 0.01 mm，播放器使用线性插值。图谱使用同一数据的第 0 帧。

在[几何开发环境](MODEL.md)中运行。复验现成素材无需下载原始 MRI。

```sh
python tools/layers.py --verify-only
node tests/sections.cjs
python tests/studio.py
```

从 SPL 重新生成时，先按[配准说明](REGISTRATION.md)准备解压的数据目录。重建会在全角度验证通过后更新 assets/layers.json。

```sh
python tools/register_spl.py /path/to/knee-2016-09/Data aligned.npz
python tools/layers.py --aligned aligned.npz
```

- 新增 45 对网格，包含三者各自与原 14 个部件的组合，以及三者之间的 3 对。解码成与播放器相同的单精度坐标，0° 至 100° 每 0.1° 检查一次，共 45,045 次；静态分层 0 至 100 各整数档共 4,545 次。最小间距低于 0.005 mm 时拒绝该版本。此版通过，新增部件间观测到的最小间距约 0.058 mm。距离超过 0.25 mm 时不再精算。
- 检查新增网格的连通性、有效面数和非相邻三角面之间的横穿。检查不覆盖共面重合、共享顶点的相邻三角面或仅有边界接触的情形。原 14 个部件的复验见[运动说明](MOTION.md)。
- 这些是渲染几何检查。不同运动共用同一条屈伸轨迹，没有测量个人力学、滑膜厚度或活动范围。

## English summary

The fat pad uses an independent SPL MRI segmentation registered to four OKS003 bones. Clearance trimming reduces its displayed volume by about 18.7%. The paired posterior patches cover a limited region, estimated from eight reformatted axial levels. The synovial lining is schematic. Neither patch represents an independently segmented complete membrane. The cutaway is a display effect. All three structures follow teaching trajectories. Reuse requires the [SPL notice](SPL-LICENSE.txt) and the [project attribution](../NOTICE.md).
