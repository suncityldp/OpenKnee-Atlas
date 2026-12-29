# 让智能体协助导入 · Agent-assisted import

## 用户怎么做

1. 在爱膝点「让 AI 帮我导入」。按手头资料选「从京通或云胶片开始」或「从本机文件开始」。复制框内指令，交给能操作浏览器或本机文件的可信智能体。这个按钮只复制文字。
2. **从京通开始**时，请自己在官方页面核对就诊人、登录和完成授权。可让有权限的智能体协助选择检查、保存可导出的资料并导入。平台没有下载功能时，请先明确可获得的内容。只有经本人同意且平台允许，才能保存指定切片。详见[京通取片教程](JINGTONG.md)。
3. **已有文件**时，只指定获准的文件或单次检查目录。智能体可以直接使用爱膝的文件选择器，或使用下面的本机工具。没有文件访问权限的聊天助手无法代操作。
4. 让智能体汇报 A、B 两栏的文件类型、序列数、层数、缺失情况和实际显示结果。确认方向和日期仍需对照原检查。只读到几张截图时，不能当成完整检查。关闭浏览器会释放当前工作区。

爱膝不托管 AI 服务，也不将检查发送至 AI。你选择的第三方智能体可能把屏幕或对话发送到云端。先了解它的隐私政策及权限范围，不向公开讨论区、工单或仓库提交任何个人资料。

## Local agent tool

Use a trusted source checkout and Python 3.10+. Request access only to the studies named by the person. Keep files outside this repository, preferably in a private directory with a neutral name. Paths can be visible in shell history and process listings. Never put a sharing password, QR content, patient name or cloud link on a command line.

Build once in the project directory. Playwright is optional for ordinary manual imports. Install it only when the operator has authorized that dependency. When Chrome or Edge is already installed, pass `--browser chrome` or `--browser msedge`. The default browser is Playwright Chromium, available through `python -m playwright install chromium`.

```sh
python tools/build.py
python tools/check.py
python -m pip install playwright==1.65.2
python tools/agent_import.py --browser chrome --first "../studies/A" --second "../studies/B"
```

Use only `--first` for a single visit. A folder selection is one level deep and limited to recognized file extensions. Pass individual files explicitly for extensionless DICOM. Do not mix studies, sides or unrelated files in one folder. The tool accepts local paths only. It never signs into Jingtong or follows a sharing link.

The tool verifies the generated HTML against the local sources, opens a fresh offline browser context and uses the same two file inputs as the user. It checks a displayed slice of each series and prints a JSON summary with format and slice count. It leaves the interactive window open until closed. `--check-only` runs headlessly and closes immediately after validation. Background browser profiles and temporary files are created in a temporary directory under `.aixi-runtime` beside the source checkout. Normal shutdown removes that temporary session. A system crash can leave temporary artifacts. This script does not anonymize pixels or erase source files.

A successful import confirms decoding and a displayed frame. It does not confirm patient identity, acquisition completeness, laterality, registration, image quality or a diagnosis. If access is unavailable, report the missing capability and continue with the manual route. Do not bypass authentication, viewer restrictions or sharing expiration.

For a synthetic test use `python tests/agent_import.py`. Set the environment variable `ATLAS_BROWSER` to match the installed browser when required.
