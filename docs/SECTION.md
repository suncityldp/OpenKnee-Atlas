# 三维剖切 / Interactive sections

本工具展示[公开左膝模型](MODEL.md)内部各部件的空间关系。截面外形取自表面网格与平面的交线。骨内的多孔纹理、浅色边缘和软组织纹路由程序绘制，只帮助区分结构。图中不能读出骨小梁、骨皮质厚度、韧带纤维的真实走向或 MRI 信号，也没有根据个人检查推断病灶。

| 切面 | 固定坐标 | 正方向 |
| --- | --- | --- |
| 矢状面 / sagittal | `x` | 左膝外侧 |
| 横断面 / axial | `y` | 上方 |
| 冠状面 / coronal | `z` | 前方 |

## 接入

```js
const cutter = createSection(THREE, renderer, root, meshes);
cutter.update('z', 0, 1); // 保留 z ≤ 0 的部分
cutter.update('y', 2, -1); // 保留 y ≥ 2 mm 的部分
cutter.clear(); // 恢复裁剪前的状态
cutter.dispose(); // 退出场景时释放资源
```

- [section.js](../src/section.js) 处理静态、闭合、索引化网格。初始化时传入模型原始网格，部件与父节点都使用单位变换。进入剖切前，恢复静态位置和几何体，设置每个部件的 `visible`，再调用 `update`。更换源模型后须重新创建实例。
- `level` 使用模型坐标，单位为毫米。方向 `1` 切除坐标较大的一侧，`-1` 切除较小的一侧。位置、方向或可见集合变化时重绘截面，单纯旋转及缩放相机时复用已有结果。宿主负责相机、交互和渲染。
- 根节点下新增一个封口平面，材质使用与网格一致的裁剪坐标。逐三角面求交时，同一网格边上的交点共享索引。平面上的顶点归入保留侧。每个节点必须连接两段，开放轮廓会报错。逐部件采用奇偶规则填充，保留孔洞及多个不相连的截面。
- 轮廓在模型空间求解，再栅格化到平面纹理。极细结构在缩小或斜视时可能受像素分辨率限制。描边约束在轮廓内部。画布的长边最多 3,072 像素，受设备纹理上限约束。
- `clear()` 恢复宿主原来的裁剪设置，隐藏截面并保留缓存以供重用。`dispose()` 移除平面、释放材质和纹理，保留原网格。两者均可重复调用。

## 验证

运行 `node tests/sections.cjs` 可复验。对 17 个部件（含[补充结构](LAYERS.md)），沿三轴以 0.5 毫米间距遍历各自包围盒，再加上每个方向选取的 11 个顶点坐标，正反两侧合计测试 9,230 次，10,551 个轮廓均闭合。

## English summary

The cap follows the intersection of each static, closed mesh with an axis-aligned plane in model millimetres. A positive side removes higher coordinates. A negative side removes lower coordinates. The section is rasterized from closed edge loops with even-odd filling. Synthetic texture and highlights distinguish materials. They do not show measured internal anatomy, MRI signals or lesions.

Initialize with identity transforms and original indexed surfaces. Update after changing visibility. Restore the static pose before slicing. Camera control and rendering stay with the caller. Call `clear()` to leave section mode and `dispose()` to release the helper at scene teardown.
