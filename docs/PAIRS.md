# 双侧同步阅片 / Paired MRI

在离线网页的伤情库中使用「连续切片」筛选作者标明层序的病例。「同类同步」包含连续切片与同次选层。相关病例保留原始静态图，手动选择「相关病例同步」才会另开。每个条目都可以通过地址片段访问，如 `#paired/mmbucket`。

| 范围 | 条目 | 播放方式 |
| --- | ---: | --- |
| 同类连续切片 | 11 | 作者明确按顺序展示的相邻层面或原序列中的连续片段。部分仅有两层，实际层距因来源而异。 |
| 同类同次选层 | 12 | 同一检查同一切面方向，原文未确认每层都相邻。图注会标明选层。 |
| 相关病例 | 14 | 同一部位、相关病种或需要区分的另一表现。不能用它代替标题中的具体分型。 |

34 组，107 对图像。一个病例可能覆盖多个伴随表现，两项可能共用同一组图。组数和条目数均不代表独立患者数。相关病例有的有连续切片，但不算入标题病种的连续片覆盖数。

## 对齐与原图

选择「双侧局部放大」会同时放大两边标注所在区域。整段共用一个固定窗口，避免指针移动造成画面漂移。选择「看原图」或「显示配准点」会回到全图。双侧局部放大只用于已配准的教学对照，不改变源像素分辨率。

选择「解剖对齐」时，病例保持不动。勾选「显示配准点」后，两图的 1、2、3 对应三处解剖参照。橙色和青色的圆形指针标出要读的结构或差异。对齐后的参考片可能有黑边，部分周边组织可能移出窗口。选「看原图」可在同一层查看未配准的教学图。关节积液与股骨髁骨髓水肿还可切换到原来的横轴位选层。滑膜炎使用三个独立髌骨高度的增强选层，相关病例仍可切换。股骨髁骨髓水肿与深层内侧副韧带损伤共用一个病例，第一层定位，第二层显示骨内水肿。

每对图的 `fit.points` 含三行，每行为病例 x、y 和参考 x、y，单位为图宽百分比。标志为编辑在已裁切图上目视选择的轮廓位置，视野相近的相邻图可共用点位。矢状位参照髌骨、股骨下缘或平台前后缘，冠状位多取两侧平台边缘和髁间区，横轴位多取股骨髁和滑车。局部放大图仅比较图内可见的轮廓。平面内用最小二乘相似变换进行平移、旋转和等比缩放。没有非刚性变形或生成切片。

公开版 107 对图像上，三点均方根距离的中位数由画宽的 8.31% 降至 1.59%，最大拟合残差约 5.99%。计算用的就是拟合点，不能外推为独立定位精度。超过 4% 的数值用琥珀色提醒复看原图。8% 是构建时拦截严重异常的工程阈值，没有临床阈值含义。病灶或关节的其他位置仍可能错位，尤其是局部放大和不同斜度的切面。个人导入序列只按层序同步，无自动配准。

## 如何读图

- 展开「逐层差异与图号」可同时查看每一对病例和健康参考的说明。选中任意一行会暂停播放，左右两幅图和定位点同步切到该层。
- 两侧共用进度条，可逐层前后、暂停、回到首层、选速或放大。系统启用减少动态效果时，点击「同步播放」开始。专注阅片可用 Esc 退出。
- 左上标识病例来源图号，右上为志愿者选层编号。原文箭头留在原图，橙色和青色指针及中英文逐层说明为教学编辑添加，未经独立临床审核。指针标示观察区域，不勾画病灶范围。
- 病例和健康参考来自不同人。按解剖标志选择方向一致的参考层，双侧层数、层厚、膝屈曲角、视野和对比度可不同。髌下脂肪垫和皱襞参考为常规矢状位，相关文献病例为斜矢状位。仅做平面内近似对齐，不能比较亮度绝对值、测量两人的关节间隙差或判断个体病情。
- 「配对本机序列」使用「导入 MRI」里选好的有方向信息的多层 DICOM 或 NIfTI。取当前位置附近最多 24 个连续层面，可反转本机层序。请先核对扫描方向和侧别。本机片只显示同一结构下添加的手动标记，导入不会自动诊断。无方向序列、单帧、截图和合成练习片不能用于此模式。
- [健康参考与重建参数](CINE.md)记录了各视图的采样次序。层号为用户界面从 1 起算的选层编号，清单中 `ref` 从 0 起算。参考用同一位志愿者的左膝，不能用来推断每一位健康者的正常范围。

## 37 项对照范围

| 条目 | 入口 | 证据与实际播放内容 | 层面数 | 方向 |
| --- | --- | --- | ---: | --- |
| 前交叉韧带完全撕裂 | `#paired/acl` | 连续切片 · 前交叉韧带重度损伤 | 8 | 矢状 |
| 前交叉韧带部分撕裂 | `#paired/aclpartial` | 同次选层 · 前交叉韧带部分撕裂与伴随骨挫伤 | 2 | 矢状 |
| 后交叉韧带完全撕裂 | `#paired/pcltear` | 连续切片 · 后交叉韧带 · 股骨端脱离 | 3 | 矢状 |
| 后交叉韧带胫骨止点撕脱 | `#paired/pclavulsion` | 相关病例 · 后交叉韧带 · 股骨端脱离 | 3 | 矢状 |
| 内侧副韧带近端完全撕裂 | `#paired/mcltear` | 相关病例 · 内侧副韧带浅层胫骨端损伤 | 2 | 冠状 |
| 内侧副韧带深层撕裂 | `#paired/mcldeep` | 连续切片 · 内侧副韧带深层损伤与股骨内侧髁水肿 | 2 | 冠状 |
| 外侧副韧带中段部分撕裂 | `#paired/lcltear` | 相关病例 · 外侧副韧带 · 后外侧角撕脱伤 | 2 | 冠状 |
| 内侧半月板后角水平撕裂 | `#paired/mmhorizontal` | 相关病例 · 盘状内侧半月板 · 体部水平撕裂 | 3 | 冠状 |
| 内侧半月板后角放射状撕裂 | `#paired/mmradial` | 相关病例 · 内侧半月板后根断裂与外突 | 2 | 冠状 |
| 内侧半月板桶柄样撕裂 | `#paired/mmbucket` | 连续切片 · 内侧半月板桶柄样撕裂 | 2 | 横轴 |
| 内侧半月板后角与关节囊连接撕裂 | `#paired/mmramp` | 连续切片 · 内侧半月板后角 · 连接处撕裂 | 3 | 矢状 |
| 外侧半月板形态与信号改变 | `#paired/ml` | 连续切片 · 外侧半月板 · 后角撕裂 | 5 | 矢状 |
| 外侧半月板后角放射状垂直撕裂 | `#paired/mlposterior` | 相关病例 · 外侧半月板 · 后角撕裂 | 5 | 矢状 |
| 外侧半月板水平撕裂伴囊肿 | `#paired/mlhorizontal` | 相关病例 · 盘状外侧半月板 · 水平撕裂 | 3 | 冠状 |
| 内侧半月板后根撕裂 | `#paired/mmroot` | 同次选层 · 内侧半月板后根断裂与外突 | 2 | 冠状 |
| 外侧半月板后根撕裂的裂隙征 | `#paired/mlroot` | 连续切片 · 外侧半月板后根撕裂 | 2 | 矢状 |
| 外伤性骨挫伤 | `#paired/bruise` | 同次选层 · 外伤性骨挫伤 · 胫骨外侧平台 | 8 | 冠状 |
| 股骨髁骨髓水肿 | `#paired/marrow` | 连续切片 · 内侧副韧带深层损伤与股骨内侧髁水肿 | 2 | 冠状 |
| 胫骨外侧缘撕脱骨折（Segond） | `#paired/fracture` | 同次选层 · Segond 骨折 · 外侧小骨片 | 2 | 冠状 |
| 股骨内侧髁软骨下不全骨折 | `#paired/sifk` | 相关病例 · 胫骨内侧平台软骨下不全骨折 | 2 | 冠状 |
| 股骨关节软骨缺损 | `#paired/cartilage` | 同次选层 · 股骨内侧髁软骨缺损与移位软骨片 | 2 | 矢状 |
| 骨软骨损伤伴碎片移位 | `#paired/osteochondral` | 同次选层 · 髌骨脱位后 · 骨软骨片脱落 | 2 | 横轴 |
| 剥脱性骨软骨炎 | `#paired/ocd` | 相关病例 · 股骨内侧髁软骨缺损与移位软骨片 | 2 | 矢状 |
| 内侧间室骨关节炎与骨赘 | `#paired/oa` | 连续切片 · 骨关节炎 · 内侧关节间隙 | 6 | 冠状 |
| 髌骨软骨全层裂隙 | `#paired/cartPatella` | 相关病例 · 髌骨软骨软化 · 治疗前 | 3 | 横轴 |
| 一过性髌骨向外脱位后改变 | `#paired/patelladislocation` | 同次选层 · 髌骨脱位后 · 骨软骨片脱落 | 2 | 横轴 |
| 髌骨对位不良与半脱位 | `#paired/maltracking` | 同次选层 · 髌骨外移 · 伸膝位 | 3 | 横轴 |
| 关节积液 | `#paired/effusion` | 连续切片 · 关节积液 · 髌上隐窝 | 6 | 矢状 |
| 髌周滑膜炎 | `#paired/synovitis` | 同次选层 · 髌周滑膜炎 · 增强 MRI | 3 | 横轴 |
| 腘窝囊肿（Baker 囊肿） | `#paired/baker` | 同次选层 · 腘窝囊肿 · 后内侧 | 2 | 横轴 |
| 髌前滑囊炎伴脓肿 | `#paired/prepatellar` | 相关病例 · 髌前闭合性脱套伤积液 | 2 | 横轴 |
| 髌下脂肪垫水肿 | `#paired/hoffa` | 连续切片 · 髌下脂肪垫水肿 · 合并皱襞扭伤 | 2 | 矢状 |
| 髌下滑膜皱襞增厚 | `#paired/plica` | 相关病例 · 髌下皱襞撕裂 · 斜矢状位 | 2 | 矢状 |
| 后交叉韧带旁囊肿 | `#paired/ganglion` | 相关病例 · 髌下脂肪垫内囊肿 | 2 | 矢状 |
| 外侧半月板旁囊肿 | `#paired/meniscalcyst` | 相关病例 · 内侧半月板旁囊肿 | 2 | 横轴 |
| 滑膜软骨瘤病伴游离体 | `#paired/chondromatosis` | 同次选层 · 滑膜软骨瘤病 · 多发游离体 | 2 | 矢状 |
| 前交叉韧带术后结节 | `#paired/cyclops` | 同次选层 · 前交叉韧带术后结节 | 2 | 冠状 |

## 影像来源 / Credits

The [manifest](../assets/cine/pairs.json) records article links, original figure labels, mirroring, per-slice pointers, bilingual captions and corresponding positions in a separate healthy [Barbieri et al.](https://doi.org/10.5281/zenodo.7034725) left knee under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The atlas contributors selected and cropped source panels, rescaled them to 320 px, mirrored only the indicated panels horizontally, encoded WebP strips and added separate teaching pointers and notes. No synthetic transition frames were inserted. Each adaptation retains its listed terms. The OA strip is shared under CC BY-SA 4.0. The rheumatoid contrast strip uses the same acquisition and processing as the [contrast viewer](CINE.md).

| Strip | Source and figure / 原始图号 | Sampling / 选层 | Mirror | License | Panel order / 图序 |
| --- | --- | --- | --- | --- | --- |
| `pair-acl.webp` | [Angoorani et al. · Fig. 2 E–L · PD FS](https://doi.org/10.1002/ccr3.73465) | serial | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | E → F → G → H → I → J → K → L |
| `pair-bone.webp` | [Angoorani et al. · Fig. 3 A–H · PD FS](https://doi.org/10.1002/ccr3.73465) | selected | yes | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | A → B → C → D → E → F → G → H |
| `pair-marrow.webp` | [Angoorani et al. · Fig. 5 E–H · FS](https://doi.org/10.1002/ccr3.73465) | selected | yes | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | E → F → G → H |
| `pair-recess.webp` | [Angoorani et al. · Fig. 2 A–F · PD FS](https://doi.org/10.1002/ccr3.73465) | serial | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | A → B → C → D → E → F |
| `pair-fluid.webp` | [Angoorani et al. · Fig. 4 F–L · T2 FS](https://doi.org/10.1002/ccr3.73465) | selected | yes | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | F → G → H → I → J → K → L |
| `pair-pcl.webp` | [Wilson et al. · Fig. 1 A-i · PD FS](https://doi.org/10.1186/s40634-019-0188-2) | serial | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | i-1 → i-2 → i-3 |
| `pair-ramp.webp` | [Taneja et al. · Fig. 5 a–c · T2 FS](https://doi.org/10.1186/s13244-021-01080-9) | serial | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | a → b → c |
| `pair-ml.webp` | [Ebert et al. · Fig. 3 1A–1E · T2 FS](https://doi.org/10.1016/j.jor.2025.08.015) | serial | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 1A → 1B → 1C → 1D → 1E |
| `pair-deep.webp` | [Willinger et al. · Fig. 1 a–b · PD FS](https://doi.org/10.1007/s00167-021-06514-x) | serial | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | a → b |
| `pair-superficial.webp` | [Willinger et al. · Fig. 2 a–b · PD FS](https://doi.org/10.1007/s00167-021-06514-x) | serial | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | a → b |
| `pair-mdisc.webp` | [Hodge et al. · Fig. 1 A–C](https://doi.org/10.7759/cureus.113879) | serial | yes | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | A → B → C |
| `pair-ldisc.webp` | [Lu et al. · Fig. 1 a–c](https://doi.org/10.3390/bioengineering13091063) | serial | yes | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | a → b → c |
| `pair-oa.webp` | [Ptrump16 · T2 FS · 8–13](https://commons.wikimedia.org/wiki/File:Knee_MRI_osteoarthritis_t2_tse_fs_cor_320.ogg) | serial | yes | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | 8 → 9 → 10 → 11 → 12 → 13 |
| `pair-medialbucket.webp` | [Pereira et al. · Fig. 5 A–B · T2 SPAIR](https://doi.org/10.1055/s-0045-1809336) | serial | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | A → B |
| `pair-root.webp` | [Tamura et al. · Fig. 3 c–d · pre-op](https://doi.org/10.1155/2022/9776388) | serial | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | c → d |
| `pair-tracking.webp` | [Frings et al. · Fig. 5 · t4 · 1–3](https://doi.org/10.3390/diagnostics12112761) | selected | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | t4-1 → t4-2 → t4-3 |
| `pair-medroot.webp` | [Spinnato et al. · Fig. 6 a–b · PD FS](https://doi.org/10.3390/clinpract15060109) | selected | yes | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | a → b |
| `pair-flake.webp` | [Swietek et al. · Fig. 1 a–b](https://doi.org/10.1002/jeo2.70981) | selected | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | a → b |
| `pair-baker.webp` | [Kim et al. · Fig. 1 A–B · T2](https://doi.org/10.5334/jbsr.3258) | selected | yes | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | A → B |
| `pair-loose.webp` | [Goyal et al. · Fig. 2 A–B · T2](https://doi.org/10.7759/cureus.56901) | selected | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | A → B |
| `pair-patellar.webp` | [Pak et al. · Fig. 2 A,C,E · T2](https://doi.org/10.1371/journal.pone.0064569) | serial | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 3/16 → 4/16 → 5/16 |
| `pair-plica.webp` | [Singh et al. · Fig. 8 a–b · oblique PD FS](https://doi.org/10.4102/sajr.v25i1.1973) | serial | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | a → b |
| `pair-lateral.webp` | [Shahare et al. · Fig. 2 A–B](https://doi.org/10.7759/cureus.106046) | selected | yes | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | A → B |
| `pair-infraganglion.webp` | [Nikolopoulos et al. · Fig. 2 C–D · T2](https://doi.org/10.1186/1752-1947-5-351) | serial | no | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | C → D |
| `pair-segond.webp` | [Wang et al. · Fig. 3 c–d · PD FS](https://doi.org/10.1007/s00256-026-05346-5) | selected | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | c → d |
| `pair-aclpart.webp` | [Grassi et al. · Fig. 7 a–b](https://doi.org/10.1002/jeo2.70194) | selected | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | a → b |
| `pair-chondral.webp` | [Nischal et al. · Fig. 11 a,c · PD FS](https://doi.org/10.3390/life13020363) | selected | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | a → c |
| `pair-cyclops.webp` | [Singh et al. · Fig. 1 A,C](https://doi.org/10.1016/j.ijscr.2021.106554) | selected | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | A → C |
| `pair-sifk.webp` | [Vanhoenacker et al. · Fig. 12 A–B · T2 FS](https://doi.org/10.5334/jbr-btr.1206) | selected | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | A → B |
| `pair-prepatellar.webp` | [Retal et al. · Fig. 4 A–B · PD FS](https://doi.org/10.7759/cureus.59129) | selected | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | A → B |
| `pair-cyst.webp` | [Vanka et al. · Fig. 1 B–C](https://doi.org/10.7759/cureus.119062) | selected | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | B → C |
| `pair-arthritis.webp` | [Daniel Gut · KNEE_1 · postcontrast 5–8](https://doi.org/10.17632/425fcppvkn.1) | serial | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 5 → 6 → 7 → 8 |
| `pair-fatpad.webp` | [Singh et al. · Fig. 5 a–b · PD FS](https://doi.org/10.4102/sajr.v25i1.1973) | serial | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | a → b |
| `pair-lining.webp` | [Treutlein et al. · Fig. 1b · 1–3 · T1 FS CE](https://doi.org/10.1186/s12891-020-3122-y) | selected | no | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 1 → 2 → 3 |

## 延伸阅读 / Further reading

以下列出 22 项教学主题的补充病例。链接跳转到原始论文或病例档案，**不随公开版附送这些影像**。对应组织、分型、切面和序列可能不同。请按原站的许可使用。病例导航不改变上方的连续片覆盖数字。切勿把交错排序的文件号、从不同序列摘取的图片或相关病种当成同型连续层。

The following links are references only. No media from these external examples are bundled. Some demonstrate a related diagnosis or a different subtype. File numbers alone do not establish slice adjacency.

| 观察主题 | 案例来源 | 阅片提示 |
| --- | --- | --- |
| 内侧半月板后角水平裂 | [Perdikakis & Skiadas · Fig. 10](https://link.springer.com/article/10.1007/s13244-013-0240-1) | 沿图 10 a–c 看囊肿与水平裂隙的连接，原文说明这三层连续。 |
| 内侧半月板后根 | [Andrew Dixon · 44395](https://nccommons.org/wiki/Category:Radiopaedia_case_44395_Medial_meniscus_posterior_root_tear) | 沿后角向髁间区追踪暗带的连续性。 |
| 内侧半月板放射状撕裂 | [Dai Roberts · 78858](https://nccommons.org/wiki/Category:Radiopaedia_case_78858_Complete_radial_tear_of_the_medial_meniscus) | 沿相邻层比较半月板宽度，避免将切面变化误认成裂口。 |
| 外侧半月板水平裂伴囊肿 | [Ahmed Abdrabou · 24904](https://nccommons.org/wiki/Category:Radiopaedia_case_24904_Meniscal_tear_and_parameniscal_cyst) | 可对照裂隙与旁囊肿的位置，未核实侧别和裂口方向。 |
| 半月板旁囊肿 | [Mostafa El-Feky · 100172](https://nccommons.org/wiki/Category:Radiopaedia_case_100172_Parameniscal_cyst) | 先找到囊腔所在的关节线。外侧分型请另查原病例。 |
| 后交叉韧带胫骨止点 | [Huda B. Gharbia · 79308](https://nccommons.org/wiki/Category:Radiopaedia_case_79308_Posterior_cruciate_ligament_avulsion_fracture) | 沿暗带追至胫骨后缘，分辨骨片与邻近液体。 |
| 外侧副韧带 | [Luu Hanh · 87396](https://nccommons.org/wiki/Category:Radiopaedia_case_87396_ACL_tear%2C_Wrisberg_rip_and_posterolateral_corner_injury) | 近端合并后外侧角损伤。中段部分撕裂仍需专门病例。 |
| Segond 骨折 | [Ruwaida Bt Yaakub · 50885](https://nccommons.org/wiki/Category:Radiopaedia_case_50885_Segond_fracture_with_associated_anterior_cruciate_ligament_tear) | 先找到外侧平台，再看其下缘的细小撕脱片。 |
| 软骨下不全骨折 | [Dalia Ibrahim · 76212](https://nccommons.org/wiki/Category:Radiopaedia_case_76212_Subchondral_insufficiency_fracture_of_the_knee) | 分别观察近关节面的暗带与更大范围的骨髓改变。 |
| 股骨软骨缺损 | [Varun Babu · 48675](https://nccommons.org/wiki/Category:Radiopaedia_case_48675_Femorotibial_osteochondral_injury) | 复合骨软骨伤可帮助定位，不能替代孤立软骨缺损的分级。 |
| 骨软骨碎片移位 | [Varun Babu · 48675](https://nccommons.org/wiki/Category:Radiopaedia_case_48675_Femorotibial_osteochondral_injury) | 结合冠状位和矢状位寻找内侧关节面的损伤床。 |
| 剥脱性骨软骨炎 | [Bahman Rasuli · 67744](https://nccommons.org/wiki/Category:Radiopaedia_case_67744_Osteochondritis_dissecans) | 观察受累髁面下方轮廓和周围液体，勿从单层推断稳定性。 |
| 髌骨软骨裂隙 | [Hani Makky Al Salam · 12320](https://nccommons.org/wiki/Category:Radiopaedia_case_12320_Chondromalacia_patellae) | 髌骨软化病例可用于观察髌面，不能证明全层裂隙。 |
| 髌骨一过性外脱位 | [Henry Knipe · 67709](https://nccommons.org/wiki/Category:Radiopaedia_case_67709_Transient_lateral_patellar_dislocation) | 复位后仍可检查髌骨内侧缘与周围软组织。 |
| 髌骨对位 | [Utkarsh Kabra · 72984](https://nccommons.org/wiki/Category:Radiopaedia_case_72984_Lateral_patellar_dislocation) | 观察髌嵴与滑车的相对位置。静态扫描不能记录实际运动轨迹。 |
| 髌前滑囊炎 | [Abdallah Al Khateeb · 64231](https://nccommons.org/wiki/Category:Radiopaedia_case_64231_Prepatellar_bursitis) | 区分髌前液体和关节内液体。未证实脓肿。 |
| 髌下滑膜皱襞 | [Utkarsh Kabra · 69875](https://nccommons.org/wiki/Category:Radiopaedia_case_69875_Partial_tear_of_posterior_cruciate_ligament_with_infrapatellar_plica_injury) | 观察皱襞周围脂肪变化，受伤和单纯增厚需分开。 |
| 滑膜炎 | [Mostafa El-Feky · 53311](https://nccommons.org/wiki/Category:Radiopaedia_case_53311_Knee_joint_synovitis) | 沿关节隐窝分辨壁和腔内液体，留意序列差异。 |
| 腘窝囊肿 | [Abdallah Al Khateeb · 65232](https://nccommons.org/wiki/Category:Radiopaedia_case_65232_Baker_cyst) | 沿后内侧囊体追至细窄囊颈。 |
| 后交叉韧带旁囊肿 | [Utkarsh Kabra · 149590](https://nccommons.org/wiki/Category:Radiopaedia_case_149590_Anterior_and_posterior_cruciate_ligaments_mucoid_degeneration_with_ganglion_cyst) | 在髁间窝后方辨认分叶状液性区，病例同时有交叉韧带改变。 |
| 滑膜软骨瘤病 | [Bahman Rasuli · 155931](https://nccommons.org/wiki/Category:Radiopaedia_case_155931_Synovial_osteochondromatosis) | 对比髁旁和髁间窝的多个结节。 |
| Cyclops 结节 | [Amr Farouk · 60163](https://nccommons.org/wiki/Category:Radiopaedia_case_60163_Cyclops_lesion_with_chronic_anterior_cruciate_ligament_tear) | 病因为慢性前交叉韧带损伤。未确认重建术后背景。 |

## 逐图核对来源与层序 / Checking image order

下表对应 11 组外部病例的 41 张原图。点击序列名，在公开网页源文中找到对应的 `Imagestack` 段，按列出的文件顺序从 1 起计。点击图号可查看文件页及 Image ID。公开包只提供检索线索。

| 观察主题 | Case–Study · 序列清单 | 来源位置 | 图号（按播放顺序） | 对应 Image ID |
|---|---|---|---|---|
| 后交叉韧带止点撕脱 | [79308-92360 · Sagittal PD fat sat](https://nccommons.org/w/index.php?action=edit&title=Radiopaedia_case_Posterior_cruciate_ligament_avulsion_fracture_id%3A_79308_study%3A_92360) | 7–10 / 19 | [22](https://nccommons.org/wiki/File:Posterior_cruciate_ligament_avulsion_fracture_%28Radiopaedia_79308-92360_Sagittal_22%29.jpg) → [20](https://nccommons.org/wiki/File:Posterior_cruciate_ligament_avulsion_fracture_%28Radiopaedia_79308-92360_Sagittal_20%29.jpg) → [18](https://nccommons.org/wiki/File:Posterior_cruciate_ligament_avulsion_fracture_%28Radiopaedia_79308-92360_Sagittal_18%29.jpg) → [16](https://nccommons.org/wiki/File:Posterior_cruciate_ligament_avulsion_fracture_%28Radiopaedia_79308-92360_Sagittal_16%29.jpg) | 52980467 → 52980468 → 52980469 → 52980470 |
| 剥脱性骨软骨炎 | [67744-77160 · Coronal PD fat sat](https://nccommons.org/w/index.php?action=edit&title=Radiopaedia_case_Osteochondritis_dissecans_id%3A_67744_study%3A_77160) | 7–9 / 16 | [21](https://nccommons.org/wiki/File:Osteochondritis_dissecans_%28Radiopaedia_67744-77160_Coronal_21%29.jpg) → [19](https://nccommons.org/wiki/File:Osteochondritis_dissecans_%28Radiopaedia_67744-77160_Coronal_19%29.jpg) → [17](https://nccommons.org/wiki/File:Osteochondritis_dissecans_%28Radiopaedia_67744-77160_Coronal_17%29.jpg) | 48262336 → 48262337 → 48262338 |
| 滑膜炎 | [53311-59292 · Axial T1 C+ fat sat](https://nccommons.org/w/index.php?action=edit&title=Radiopaedia_case_Knee_joint_synovitis_id%3A_53311_study%3A_59292) | 12–15 / 24 | [4](https://nccommons.org/wiki/File:Knee_joint_synovitis_%28Radiopaedia_53311-59292_Axial_4%29.png) → [6](https://nccommons.org/wiki/File:Knee_joint_synovitis_%28Radiopaedia_53311-59292_Axial_6%29.png) → [8](https://nccommons.org/wiki/File:Knee_joint_synovitis_%28Radiopaedia_53311-59292_Axial_8%29.png) → [10](https://nccommons.org/wiki/File:Knee_joint_synovitis_%28Radiopaedia_53311-59292_Axial_10%29.png) | 30358475 → 30358476 → 30358477 → 30358478 |
| 软骨下不全骨折 | [76212-87782 · Coronal STIR](https://nccommons.org/w/index.php?action=edit&title=Radiopaedia_case_Subchondral_insufficiency_fracture_of_the_knee_id%3A_76212_study%3A_87782) | 14–16 / 20 | [6](https://nccommons.org/wiki/File:Subchondral_insufficiency_fracture_of_the_knee_%28Radiopaedia_76212-87782_Coronal_6%29.jpg) → [8](https://nccommons.org/wiki/File:Subchondral_insufficiency_fracture_of_the_knee_%28Radiopaedia_76212-87782_Coronal_8%29.jpg) → [10](https://nccommons.org/wiki/File:Subchondral_insufficiency_fracture_of_the_knee_%28Radiopaedia_76212-87782_Coronal_10%29.jpg) | 52377544 → 52377545 → 52377546 |
| Segond 骨折 | [50885-56447 · Coronal PD](https://nccommons.org/w/index.php?action=edit&title=Radiopaedia_case_Segond_fracture_with_associated_anterior_cruciate_ligament_tear_id%3A_50885_study%3A_56447) | 21–24 / 36 | [4](https://nccommons.org/wiki/File:Segond_fracture_with_associated_anterior_cruciate_ligament_tear_%28Radiopaedia_50885-56447_Coronal_4%29.jpg) → [6](https://nccommons.org/wiki/File:Segond_fracture_with_associated_anterior_cruciate_ligament_tear_%28Radiopaedia_50885-56447_Coronal_6%29.jpg) → [8](https://nccommons.org/wiki/File:Segond_fracture_with_associated_anterior_cruciate_ligament_tear_%28Radiopaedia_50885-56447_Coronal_8%29.jpg) → [10](https://nccommons.org/wiki/File:Segond_fracture_with_associated_anterior_cruciate_ligament_tear_%28Radiopaedia_50885-56447_Coronal_10%29.jpg) | 28005727 → 28005728 → 28005729 → 28005730 |
| 髌骨外脱位 | [67709-77127 · Axial PD fat sat](https://nccommons.org/w/index.php?action=edit&title=Radiopaedia_case_Transient_lateral_patellar_dislocation_id%3A_67709_study%3A_77127) | 8–11 / 25 | [11](https://nccommons.org/wiki/File:Transient_lateral_patellar_dislocation_%28Radiopaedia_67709-77127_Axial_11%29.jpg) → [9](https://nccommons.org/wiki/File:Transient_lateral_patellar_dislocation_%28Radiopaedia_67709-77127_Axial_9%29.jpg) → [7](https://nccommons.org/wiki/File:Transient_lateral_patellar_dislocation_%28Radiopaedia_67709-77127_Axial_7%29.jpg) → [5](https://nccommons.org/wiki/File:Transient_lateral_patellar_dislocation_%28Radiopaedia_67709-77127_Axial_5%29.jpg) | 48225588 → 48225589 → 48225590 → 48225591 |
| 交叉韧带旁囊肿 | [149590-124383 · Sagittal PD fat sat](https://nccommons.org/w/index.php?action=edit&title=Radiopaedia_case_Anterior_and_posterior_cruciate_ligaments_mucoid_degeneration_with_ganglion_cyst_id%3A_149590_study%3A_124383) | 11–14 / 24 | [11](https://nccommons.org/wiki/File:Anterior_and_posterior_cruciate_ligaments_mucoid_degeneration_with_ganglion_cyst_%28Radiopaedia_149590-124383_Sagittal_11%29.jpeg) → [9](https://nccommons.org/wiki/File:Anterior_and_posterior_cruciate_ligaments_mucoid_degeneration_with_ganglion_cyst_%28Radiopaedia_149590-124383_Sagittal_9%29.jpeg) → [7](https://nccommons.org/wiki/File:Anterior_and_posterior_cruciate_ligaments_mucoid_degeneration_with_ganglion_cyst_%28Radiopaedia_149590-124383_Sagittal_7%29.jpeg) → [5](https://nccommons.org/wiki/File:Anterior_and_posterior_cruciate_ligaments_mucoid_degeneration_with_ganglion_cyst_%28Radiopaedia_149590-124383_Sagittal_5%29.jpeg) | 59174031 → 59174032 → 59174033 → 59174034 |
| 滑膜骨软骨瘤病 | [155931-128366 · Coronal PD fat sat](https://nccommons.org/w/index.php?action=edit&title=Radiopaedia_case_Synovial_osteochondromatosis_id%3A_155931_study%3A_128366) | 12–14 / 16 | [6](https://nccommons.org/wiki/File:Synovial_osteochondromatosis_%28Radiopaedia_155931-128366_Coronal_6%29.jpg) → [8](https://nccommons.org/wiki/File:Synovial_osteochondromatosis_%28Radiopaedia_155931-128366_Coronal_8%29.jpg) → [10](https://nccommons.org/wiki/File:Synovial_osteochondromatosis_%28Radiopaedia_155931-128366_Coronal_10%29.jpg) | 60028353 → 60028354 → 60028355 |
| 内侧半月板后根撕裂 | [44395-48034 · Coronal](https://nccommons.org/w/index.php?action=edit&title=Radiopaedia_case_Medial_meniscus_posterior_root_tear_id%3A_44395_study%3A_48034) | 8、10、12、14（跳图） | [8](https://nccommons.org/wiki/File:Medial_meniscus_posterior_root_tear_%28Radiopaedia_44395-48034_Coronal_8%29.jpg) → [10](https://nccommons.org/wiki/File:Medial_meniscus_posterior_root_tear_%28Radiopaedia_44395-48034_Coronal_10%29.jpg) → [12](https://nccommons.org/wiki/File:Medial_meniscus_posterior_root_tear_%28Radiopaedia_44395-48034_Coronal_12%29.jpg) → [14](https://nccommons.org/wiki/File:Medial_meniscus_posterior_root_tear_%28Radiopaedia_44395-48034_Coronal_14%29.jpg) | 21481982 → 21481985 → 21481987 → 21481989 |
| 内侧半月板放射状撕裂 | [78858-91718 · Coronal PD fat sat](https://nccommons.org/w/index.php?action=edit&title=Radiopaedia_case_Complete_radial_tear_of_the_medial_meniscus_id%3A_78858_study%3A_91718) | 7–10 / 25 | [9](https://nccommons.org/wiki/File:Complete_radial_tear_of_the_medial_meniscus_%28Radiopaedia_78858-91718_Coronal_9%29.jpg) → [7](https://nccommons.org/wiki/File:Complete_radial_tear_of_the_medial_meniscus_%28Radiopaedia_78858-91718_Coronal_7%29.jpg) → [5](https://nccommons.org/wiki/File:Complete_radial_tear_of_the_medial_meniscus_%28Radiopaedia_78858-91718_Coronal_5%29.jpg) → [3](https://nccommons.org/wiki/File:Complete_radial_tear_of_the_medial_meniscus_%28Radiopaedia_78858-91718_Coronal_3%29.jpg) | 52907410 → 52907411 → 52907412 → 52907413 |
| 髌骨轨迹异常 | [72984-83682 · Axial PD](https://nccommons.org/w/index.php?action=edit&title=Radiopaedia_case_Lateral_patellar_dislocation_id%3A_72984_study%3A_83682) | 11–14 / 30 | [7](https://nccommons.org/wiki/File:Lateral_patellar_dislocation_%28Radiopaedia_72984-83682_Axial_7%29.jpg) → [5](https://nccommons.org/wiki/File:Lateral_patellar_dislocation_%28Radiopaedia_72984-83682_Axial_5%29.jpg) → [3](https://nccommons.org/wiki/File:Lateral_patellar_dislocation_%28Radiopaedia_72984-83682_Axial_3%29.jpg) → [1](https://nccommons.org/wiki/File:Lateral_patellar_dislocation_%28Radiopaedia_72984-83682_Axial_1%29.jpg) | 51846703 → 51846704 → 51846705 → 51846706 |

10 组可在修正后的同一序列清单中逐张连读，其中 6 组的原图编号与来源阅片方向相反，上表已按来源方向列出。内侧半月板后根组的清单未分序列，所列四图之间有其他图，保留为跳图选层。[NC Commons 的导入说明](https://nccommons.org/wiki/User%3AF%C3%A6/Radiopaedia)区分了图片 ID 与序列内的位置。这里核对的是公开阅片顺序，不能据此推断扫描层距或排除归档前的缺层。滑膜炎组为增强像，需留意与普通参考片的对比度差异。

### 可在原文核对的独立病例

| 来源 | 图序依据与观察目标 |
|---|---|
| [Hash，图 19](https://pmc.ncbi.nlm.nih.gov/articles/PMC3548666/figure/fig19-1941738112468416/) | 内侧半月板后根复杂放射状撕裂。图注明确冠状位 A–C 由前向后连续，D 属于另一切面。这一病例不能补证上表后根组的层序。 |
| [Rocha de Faria 等，视频 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC7253781/) | 同一患者的外侧半月板旁囊肿与水平裂伴囊肿。约 01:36 的横轴位观察囊体，约 01:41 的冠状位观察半月板与囊体的关系。仅有胶片版面顺序。 |
| [Money 等，病例视频](https://pmc.ncbi.nlm.nih.gov/articles/PMC11752171/) | 前交叉韧带重建后 Cyclops 结节。约 02:15–02:19 的矢状位滚片可对照髁间窝前方。 |
| [Girgis 与 Carey，病例视频](https://pmc.ncbi.nlm.nih.gov/articles/PMC11959284/) | 股骨外侧髁全层软骨缺损。约 00:51–01:05 的冠状位滚片还标出了内侧病变，需区分两侧。 |

胶片排版和滚片顺序只代表作者的展示顺序，不能据此推断实际层距或排除跳层。公开版只链接这些来源，原文的使用条件各异。外侧副韧带中段部分撕裂、髌下皱襞增厚、髌前滑囊炎伴脓肿、髌骨内侧面软骨全层裂隙仍需确切分型的连续片段。

The links above identify source files and teaching examples. Ten groups contain adjacent views in corrected source stacks, six in reverse file-number order. The old root example skips entries. Its independent replacement, Fig. 19 A–C, is explicitly sequential. Stack order alone cannot establish scanner spacing. The video and film examples retain presentation order. No images from these links are bundled here.

## 复验 / Verification

构建会逐组核对上表的选层类别、镜像方向和图号顺序。该检查能拦截未经同步更新的清单改动。真实层序仍需在来源中独立核对。

Public data stay outside private import paths. Adding a case requires an individual data source, sequence evidence, reuse terms, three pairs of image landmarks, two separate pointers, per-layer captions and an unambiguous coverage category. Preserve the original still if the clinical subtype differs. See [tests/pairs.py](../tests/pairs.py) for actual pixel, control, local import and mobile checks and [tests/release.py](../tests/release.py) for mismatch and duplicate rejection.
