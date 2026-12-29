# 顶点遮蔽与曲率 / Vertex shading

[shading.json](../assets/shading.json) 为[公开左膝模型](MODEL.md)提供光照数据。它不改动任何顶点或三角面。暗区表达遮挡，无法据此判断组织信号或病变。

每个部件 ID 对应三个 0–255 的整数数组。第 `i` 个数对应 [mesh.json](../assets/mesh.json) 中 `parts[id].positions` 从 `3*i` 开始的三维坐标。

| 数组 | 取值含义 | 使用建议 |
| --- | --- | --- |
| `self` | 255 表示该部件本身无遮挡，0 表示完全遮蔽 | 旋转整个部件时保留 |
| `contact` | 255 表示其余部件无遮挡，0 表示完全遮蔽 | 仅适用于完整静态模型。隐藏邻近部件、活动及分离展示时减弱或关闭 |
| `curve` | 128 接近平面，数值较高表示凸面，较低表示凹面 | 只作微弱明暗修饰，不能用于定量测量 |

## 计算方法

[mesh_shading.py](../tools/mesh_shading.py) 依据相邻三角形的顶角计算法线。每个顶点向外半球发射 512 条余弦加权射线，按顶点旋转采样图案。包围盒树加速三角形求交，采样时跳过经过起点的相邻面。自身与其他部件分别取最近命中距离，分别按 18 毫米和 12 毫米半径归一到 0–1，用平滑过渡函数计算亮度。两种遮蔽各自独立，不能相加解释为总遮蔽百分比。

曲率取相邻顶点间法线变化的有符号近似值。三个通道均沿网格边平滑两次，权重取 0.45 和 0.32。相邻但不相连的组织不会交换数值。

## 离线复算

查看器无需 Python。复算时使用 Python 3.14.3、NumPy 2.4.3、SciPy 1.17.1、Numba 0.68.0 和 llvmlite 0.50.0。后两项只用于开发工具。请在项目根目录执行。

```sh
python tools/mesh_shading.py --verify-only
python tools/mesh_shading.py --check
python tools/mesh_shading.py
```

第一条命令核对部件、通道、长度和字节值。第二条完整复算并逐字节核对，不写文件。第三条重新生成数据。更改表面、三角面或顶点次序后请重新生成，并更新发布校验清单。

OKS003 的 14 个部件含 65,887 个顶点、131,718 个三角面。复算时使用仓库内的网格顶点顺序。

## English summary

Each array has one unsigned byte per vertex in the exact source order. Self and external visibility are sampled independently with 512 cosine-weighted rays per vertex. A value of 255 means unobstructed. External visibility describes the intact static pose only. Fade or disable it when parts move, become hidden or are isolated. Curvature is an artistic cue with a neutral value near 128. None of these channels describes MRI intensity or tissue health.

Run the first command to validate the file, the second to recompute and compare it in memory, or the third to regenerate it. Rebuild after any geometry or vertex-order change.
