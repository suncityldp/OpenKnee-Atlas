# 从京通把膝关节 MRI 带到爱膝

不需要自己的检查也能看图。打开爱膝，在「伤情库」搜索报告里的词，比如“半月板后角”“骨质边缘稍变尖”“骨挫伤”或“关节积液”。选一条资料，先读病例图下方的说明，再对照结构参考和全膝位置。两张图可能来自不同方向、序列和个体。

## 在北京查片

1. 微信或支付宝打开「京通」小程序。常见入口是「健康服务 → 影像查询」，见[北京市卫健委发布的医院说明](https://wjw.beijing.gov.cn/xwzx_20031/jcdt/202603/t20260312_4555364.html)。若入口名称不同，也可在「预约挂号」中找「医疗影像」，见[北大医院密云医院指引](https://www.pkufh.com/Html/News/Articles/67584.html)。
2. 选择就诊人，在官方页面自行完成验证。按医院、检查日期、膝关节侧别和 MR 项目核对。选择影像详情，确认能看到切片。院方小程序或报告单的扫码入口也可能提供数字影像。
3. 以当次检查的实际选项为准。[三环肿瘤医院分享教程](https://shhospital.com.cn/Html/News/Articles/651.html)介绍了「检查分享」生成二维码和访问密码的方式。拿到分享码只能说明可授权查看。能否另存原始 DICOM，取决于平台和医院。

## 拿到的是什么

| 手头的资料 | 在爱膝中的操作 |
|---|---|
| 可保存的 DICOM 序列 | 保存至个人设备上仓库之外的目录，按检查日期和侧别分开。ZIP 先解压，排除 DICOMDIR、报告及阅读器。选择同一次检查的图像文件。 |
| 已有 NIfTI | 选择单文件 .nii 或 .nii.gz。请核对切面和方向，爱膝按原始像素排列显示。 |
| 手机中只有阅片页面 | 先找院方是否提供影像下载。若平台允许，逐张保存清晰的 JPEG 或 PNG。保留完整关节、方向和层号，排除个人信息，按顺序编号。截图只包含选到的层面，不能恢复完整序列或调窗。 |
| 分享二维码或授权页面 | 通过官方入口打开。可以本人完成验证，再让[受信任的智能体](AGENT-IMPORT.md)协助操作。请勿把验证码、取片凭据或二维码贴到公共页面。 |
| 报告、PDF、二维码截图 | 影像浏览器即使能显示一张报告或二维码图片，也无法由此还原原片。可先看资料库，向影像科咨询原片获取方式。 |

## 导入与检查

- 打开「导入 MRI」。可先点「试用公开片」练习。退出示例后再选自己的文件。练习使用 [Baka 等人公开的两张论文插图](CASES.md)，并非完整序列。
- 手机用系统文件选择器，电脑可多选或拖入文件。有一次检查就只填第一栏。两次检查分别放入两栏，较早的放第一栏。
- 核对序列数、图像数、切面与膝盖侧别。按需选择序列、前后翻层。灰度原片可调窗。若有同号标记可手动对照，不能假定两个序列同一层号就是同一位置。
- 单批最多 1,024 个文件且不超过 256 MiB。遇到不支持的压缩、多帧或彩色 DICOM，可询问医院能否另行导出未压缩、小端、单帧灰度文件。详见[支持范围](IMPORT.md)。
- 退出前点清除。手动导入不上传到爱膝服务器。影像中的个人信息、系统下载、分享授权和浏览器外的副本不会随清除自动删除。

## Other hospitals and languages

The same import flow works with images obtained through authorized hospital portals or physical media. In Beijing, use 京通 in WeChat or Alipay and find 健康服务 → 影像查询 or 预约挂号 → 医疗影像. Choose your visit and verify your identity yourself. A sharing code opens an authorized viewer, and export availability varies. Prefer original files. Screenshots are individual images only. This project has no account integration with Jingtong.
