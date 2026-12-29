# 本地影像导入 / Local image import

[京通、医院与手机取片](JINGTONG.md) · [智能体协助导入](AGENT-IMPORT.md)

## 使用范围

在一次导入中只选择同一次检查的影像文件。导入器直接读取浏览器提供的文件内容，按格式分组。若任一文件解析失败，本批次会整体拒绝。请去掉 DICOMDIR 索引、报告、压缩包和其他无关文件后重试。

| 格式 | 支持范围 | 分层与显示 |
| --- | --- | --- |
| DICOM Part 10 | 有 DICM 标记、文件元信息及序列 UID。支持未压缩的 Explicit / Implicit VR Little Endian、单帧 8 或 16 位 MONOCHROME1/2 | 按检查、序列、回波编号和时间位置分组。按图像位置在切面法向上的投影排列，缺少几何信息时使用实例号。处理有效位数、符号位、线性缩放、灰阶反转及 LINEAR 窗宽窗位。 |
| NIfTI-1 | 单文件 `.nii` 或 `.nii.gz`。支持大小端、二维与三维标量、8/16/32 位有符号或无符号整数、32/64 位浮点 | 每个文件单独成为一组。按原始第三维顺序翻层，应用线性缩放，使用 sform 或 qform 估计主切面。 |
| PNG、JPEG | 静态 PNG 和常用 JPEG 图片 | 按浏览器解码后的尺寸分组，同组按文件名中的数字排序。使用原始颜色，无窗宽窗位。拼图作为一张图片显示。 |

- 不支持压缩、封装像素、多帧、彩色 DICOM、自定义 LUT、非 LINEAR 显示函数、NIfTI 配对文件或多时间点体数据。可在原工作站导出标准未压缩单帧 DICOM。浏览器不支持 gzip 流时，请先将 `.nii.gz` 本地解压。
- 每批最多 1,024 个文件。原始文件和解压后文件各自合计最多 256 MiB，总像素上限 67,108,864。每个体数据最多 8,192 层，每帧最长边 8,192 像素、总计最多 16,777,216 像素。RAM 占用包括中间解码缓冲区和浮点像素，可能超过文件大小，低内存设备建议分批导入。
- 切面名称来自法向的主轴估计。明显斜切或缺少方向信息时显示未知。按原生像素网格读取，未按物理层距重采样或统一左右方向，没有自动配准、病灶定位或针对导入序列的诊断功能。两次检查的同一层号不保证是相同的解剖位置。
- 只在浏览器内存中解码。模块不发送网络请求，不写入本地存储，不返回患者字段、UID、文件名或绝对路径。文件名只在本地参与排序。**像素中仍可能印有个人信息**，请勿将自己的影像、截图或日志作为公开示例上传。释放影像引用不等于保证内存已安全擦除。

## Browser API

Load `src/importer.js` as a classic script. It exposes `KneeImport` on the window object. The parser runs in memory with browser built-ins, without network access, persisted data or third-party codecs.

```js
let series = []
try {
  series = await KneeImport.read(fileInput.files)
  const first = series[0]
  await first.draw(canvas, 0, first.window, first.level)
} catch (err) {
  statusElement.textContent = KneeImport.message(err, 'en')
} finally {
  fileInput.value = ''
}

// When leaving this study
for (const item of series) item.dispose()
series = []
canvas.width = canvas.height = 0
```

| Member | Meaning |
| --- | --- |
| `KneeImport.read(files)` | Accepts a FileList or iterable of File objects. Returns a Promise of series. Rejects the whole batch if any file fails. |
| `KneeImport.message(error, lang)` | Safe display message for `'zh'` (default) or `'en'`. Native error details stay private. |
| `kind`, `plane` | DICOM, NIfTI or Image. Estimated plane is sagittal, coronal, axial or unknown. |
| `width`, `height`, `count` | Native pixel grid and frame count. |
| `min`, `max`, `window`, `level` | Scaled pixel extrema and initial display controls for grayscale data. DICOM uses the first ordered slice's window when supplied. |
| `await item.draw(canvas, index, width, center)` | Zero-based frame index. Last two values are optional and ignored for Image. Resizes and redraws the supplied 2D canvas. |
| `item.dispose()` | Releases the pixel array references or closes the decoded bitmaps. Further drawing raises CLOSED. Clear any canvas showing the study separately. |

Use a single study per batch. DICOM input requires uncompressed little-endian single-frame grayscale Part 10 files. Multi-frame series, compressed pixel streams, custom LUTs and non-linear windowing are unsupported. NIfTI-1 accepts single-file 2D and 3D scalar images, optionally gzip-compressed, in storage order. PNG and JPEG images are grouped by decoded dimensions, with numeric filename ordering. Only static images are supported.

Limits per batch are 1,024 files, 256 MiB before and after decompression and 67,108,864 pixels in total. The maximum side and depth are 8,192 each, with at most 16,777,216 pixels per frame. Decoding uses more memory than the file size. Avoid large batches on low-memory devices.

**The reader does not anonymize burned-in text.** No automatic registration, standardized left-right orientation, physical aspect correction, segmentation or diagnosis is provided. Equal slice numbers across studies may show different locations. Keep private images and screenshots out of public repositories.

## Verification and references

Open [the offline tests](../tests/importer.html) directly in a recent Chromium browser. Synthetic DICOM, NIfTI, PNG and JPEG fixtures are generated in memory. A successful run sets `document.body.dataset.result` to `pass`. The test page blocks network connections through its content security policy.

- [DICOM PS3.5 §7 · Data set encoding](https://dicom.nema.org/medical/dicom/current/output/chtml/part05/chapter_7.html)
- [DICOM PS3.3 §C.7.6.2 · Image plane](https://dicom.nema.org/medical/dicom/current/output/chtml/part03/sect_C.7.6.2.html)
- [DICOM PS3.3 §C.11.2 · VOI transformation](https://dicom.nema.org/medical/dicom/current/output/chtml/part03/sect_C.11.2.html)
- [NIfTI-1 field definitions](https://nifti.nimh.nih.gov/nifti-1/documentation/nifti1fields.html)
- [NIfTI-1 coordinate systems](https://nifti.nimh.nih.gov/nifti-1/documentation/nifti1fields/nifti1fields_pages/qsform.html)
