# Privacy and security · 隐私与安全

请始终在仓库外保管个人资料。公开问题和讨论只使用内置病例或合成数据。不要提交原片、链接、密码、截图、浏览历史、日志或临时文件。若发现隐私泄漏，请停止分发并通过仓库的私密漏洞报告渠道告知维护者，避免在公开区再次暴露。若尚未启用私密报告，请先联系维护者建立私密渠道，只说明问题类别。

Use only public or synthetic data in tickets. For a vulnerability or unintended disclosure, stop distributing the affected build. Use GitHub private vulnerability reporting when enabled, or ask a maintainer for a private channel without disclosing sensitive details. Include the affected build, browser and a minimal synthetic reproduction.

## Local processing

- The offline file has no backend, remote scripts, analytics or application storage. Links to source papers open a separate site only on request. Browser extensions, the operating system, synced folders and third-party copies are outside this design.
- Only open files you are entitled to use. Source filenames are used for local ordering. Imported images and annotations are held in memory. Clearing a study releases application references. This is not a guarantee of secure erasure. Identifying text embedded in pixels is still visible.
- `tools/check.py` verifies a curated file list and media digests. Pattern checks cannot detect every secret or identify people in images. Review the actual files and the complete Git history before publishing. Ignoring a path does not remove earlier commits.
- Keep deployment limited to the generated HTML. The manual Pages workflow runs from the main branch only. Apply branch protection and review workflow changes before enabling it.
