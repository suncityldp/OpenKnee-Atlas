const jtLinks = [
  [
    'https://wjw.beijing.gov.cn/xwzx_20031/jcdt/202603/t20260312_4555364.html',
    '北京市卫健委 · 健康服务',
    'Beijing Health Commission',
  ],
  [
    'https://www.pkufh.com/Html/News/Articles/67584.html',
    '北大医院密云医院 · 医疗影像',
    'Peking University First Hospital',
  ],
  ['https://shhospital.com.cn/Html/News/Articles/651.html', '三环肿瘤医院 · 检查分享', 'Sanhuan Hospital'],
];
function assistButtons() {
  return (
    '<div class="flex helpLinks"><button class="teach">' +
    icon('info', 16) +
    tr('京通取片教程', 'Getting scans') +
    '</button><button class="assist">' +
    icon('agent', 17) +
    tr('让 AI 帮我导入', 'Ask an AI agent') +
    '</button></div>'
  );
}
function bindHelp() {
  all('.teach').forEach((b) => (b.onclick = () => guide('jing')));
  all('.assist').forEach((b) => (b.onclick = () => guide('agent')));
}
function guide(view) {
  const tabs = {
    jing: ['北京京通', 'Beijing Jingtong'],
    files: ['医院与本地文件', 'Local files'],
    agent: ['AI 智能体', 'AI agent'],
  };
  const step = (title, body) => '<li><b>' + title + '</b><p>' + body + '</p></li>';
  let content = '';
  if (view === 'jing') {
    content =
      '<ol class="steps">' +
      step(
        tr('找到影像查询', 'Find your studies'),
        tr(
          '在微信或支付宝打开「京通」小程序。先找「健康服务 → 影像查询」。有些版本在「预约挂号 → 医疗影像」。也可按医院报告单的指引扫码。',
          'Open 京通 in WeChat or Alipay. Try 健康服务 → 影像查询 or 预约挂号 → 医疗影像. Some hospitals also provide a code on the report.'
        )
      ) +
      step(
        tr('选对就诊人和检查', 'Select the right examination'),
        tr(
          '本人在官方页面完成验证，核对医院、日期、左膝或右膝，选择 MR / 磁共振，打开影像。只看到报告时，另找「查看影像」或医院自己的云胶片入口。',
          'Verify your identity on the official page. Check the hospital, date, knee side and MR exam. Open the images. If only a report appears, try the hospital’s own image portal.'
        )
      ) +
      step(
        tr('根据页面提供的功能取片', 'Use the options actually available'),
        tr(
          '有下载或导出功能时，优先保存 DICOM 序列。若只看到「检查分享」，生成的二维码和访问密码只能授权打开网页。需要原始序列时，可向医院影像科咨询如何获取。',
          'Where export is offered, prefer DICOM. 检查分享 creates a code for viewing the online study. Ask the imaging department for original files if download is unavailable.'
        )
      ) +
      step(
        tr('回到爱膝选择文件', 'Choose files in this viewer'),
        tr(
          '手机上从「文件」或相册选取已保存的影像。电脑上可直接拖入一组文件。每次检查分开放。若只有分享页，可点击上方「AI 智能体」查看委托方法。',
          'Select saved files on your device or drop them on the desktop viewer. Use separate slots for separate exams. For a shared viewer, see AI agent above.'
        )
      ) +
      '</ol><p class="quietNote">' +
      tr(
        '爱膝与京通没有账号连接。入口名称和可用功能以就诊医院及当前页面为准。请勿把分享码、密码或身份证信息发到公开渠道。',
        'This viewer is independent of Jingtong. Options vary by hospital. Keep codes, passwords and personal details private.'
      ) +
      '</p><div class="source">' +
      jtLinks.map((a) => link(a[0], a[1 + lang])).join(' · ') +
      '</div>';
  } else if (view === 'files') {
    content =
      '<ol class="steps">' +
      step(
        tr('医院公众号、小程序或光盘', 'Hospital mini app, portal or disc'),
        tr(
          '从医院官方入口寻找「报告查询」「数字影像」或「云胶片」。如果拿到压缩包，先在本机解压。选择同一次检查的序列文件，去掉 DICOMDIR、阅读器、PDF 和无关文件。',
          'Look for digital images or results on the official hospital portal. Unpack ZIPs locally. Select one study, excluding DICOMDIR, viewer software, reports and unrelated files.'
        )
      ) +
      step(
        tr('只有在线阅片或截图', 'Online viewing or screenshots only'),
        tr(
          '若平台允许，可在阅片页逐张保存清晰的 JPEG 或 PNG。尽量保留方向、层号和完整膝关节，避免姓名、条码和证件号。将截图按顺序编号。单张截图只能看这一层，不能调窗，也无法替代完整序列。',
          'If permitted, save clear JPEG or PNG images in slice order. Keep orientation and the full knee visible while excluding personal details. Screenshots have no adjustable window or missing slices.'
        )
      ) +
      step(
        tr('只有文字报告', 'Report only'),
        tr(
          '报告、二维码截图和网页链接无法还原成 MRI 序列。可先在伤情库搜索报告中的术语，例如「半月板后角」。',
          'Reports, QR screenshots and links cannot be reconstructed as MRI series. Search for a report term in the library while waiting for files.'
        )
      ) +
      step(
        tr('检查读入结果', 'Verify the imported study'),
        tr(
          '见到图像后，核对序列数、层数和左右方向。先翻层，再对灰度原片调窗。手工放置同号标记，不要按相同层号推断两期位置相同。退出时点「清除两次检查」。',
          'Verify series, slice counts and side. Navigate independently and adjust the display window for grayscale originals. Place pins manually. Equal slice numbers do not imply alignment. Clear both studies when done.'
        )
      ) +
      '</ol><p class="quietNote">' +
      tr(
        '若提示不支持压缩或多帧 DICOM，请向影像科咨询导出未压缩、小端、单帧灰度序列。每次选择最多 1,024 个文件且不超过 256 MiB。',
        'For unsupported compressed or multi-frame DICOM, request single-frame uncompressed little-endian grayscale files. Limit each selection to 1,024 files and 256 MiB.'
      ) +
      '</p>';
  } else {
    content =
      '<p>' +
      tr(
        '把下方指令交给你信任、能操作本机浏览器或文件的智能体。爱膝不内置云端 AI，也不会主动发送资料。',
        'Copy this instruction to a trusted agent with browser or local file access. This viewer does not contact a cloud AI service.'
      ) +
      '</p>' +
      '<div class="flex" id="promptTypes"><button data-kind="portal">' +
      tr('从京通或云胶片开始', 'Shared viewer') +
      '</button><button data-kind="disk">' +
      tr('从本机文件开始', 'Local files') +
      '</button></div>' +
      '<textarea id="agentText" readonly aria-label="' +
      tr('委托指令', 'Agent instructions') +
      '"></textarea><div class="row"><button id="copyPrompt" class="primary">' +
      tr('复制指令', 'Copy instructions') +
      '</button><span id="copyResult" role="status"></span></div>' +
      '<ol class="steps">' +
      step(
        tr('仅授权本次检查', 'Limit access'),
        tr(
          '在你信任的私密会话中说明要导入哪一次检查。最好自己打开京通授权页面并完成认证，再让智能体继续。云端助手可能收到页面内容，先了解其数据处理方式。',
          'Specify only the studies you wish to import. Open the authorized viewer and authenticate yourself. A cloud agent may receive page content. Check its data handling first.'
        )
      ) +
      step(
        tr('确认结果', 'Review the result'),
        tr(
          '确认爱膝中已显示正确侧别的切片，并核对每栏的文件类型、序列和层数。只有几张截图时，应明确告诉你实际拿到了几张。',
          'Verify the side, file type, series and slice counts in the viewer. If only screenshots were available, confirm how many were obtained.'
        )
      ) +
      '</ol>' +
      '<details><summary>' +
      tr('供本机智能体使用的工具', 'For a local agent') +
      '</summary><p>' +
      tr(
        '源码包中的 tools/agent_import.py 可在独立离线浏览器里将已获准的文件分别送入两个检查栏。依赖 Python 和 Playwright。只接受本机路径，不处理密码、网页或二维码。具体见 docs/AGENT-IMPORT.md。',
        'The source package includes tools/agent_import.py for authorized local files. It uses Python and Playwright to open a separate offline browser and load the studies. See docs/AGENT-IMPORT.md. No passwords, links or QR codes are accepted.'
      ) +
      '</p></details>';
  }
  dialog(
    tr('导入我的 MRI', 'Import my MRI'),
    '<div class="guide"><div class="flex guideTabs">' +
      Object.entries(tabs)
        .map(
          ([k, v]) =>
            '<button data-guide="' + k + '" aria-pressed="' + (view === k) + '">' + t(v) + '</button>'
        )
        .join('') +
      '</div>' +
      content +
      '<div class="guideActions"><button id="goLibrary">' +
      tr('先看公开伤情', 'Browse the library') +
      '</button><button class="primary" id="goUpload">' +
      tr('去选择文件', 'Go to file picker') +
      icon('next') +
      '</button></div></div>'
  );
  all('[data-guide]').forEach((b) => (b.onclick = () => guide(b.dataset.guide)));
  $('goUpload').onclick = () => {
    $('modal').close();
    if (section !== 'local') go('local');
    const b = document.querySelector('.pick') || $('slot0');
    b.scrollIntoView({ block: 'center' });
    b.focus();
  };
  $('goLibrary').onclick = () => {
    $('modal').close();
    resetLibrary();
    go('library');
  };
  if (view === 'agent') {
    function promptFor(kind) {
      const intro =
        kind === 'portal'
          ? tr(
              '请帮我把我指定的膝关节 MRI 从京通或医院云胶片导入爱膝。我会打开本人授权的检查页并完成身份验证。只使用该页允许的查看、保存或导出功能。优先获取原始 DICOM。若仅允许查看，先说明限制，只有经我同意且平台允许才保存指定切片截图。不要绕过验证，遇到需登录或验证码的步骤交给我。',
              'Help me import my selected knee MRI from Jingtong or my hospital viewer into OpenKnee Atlas. I will open the authorized study and authenticate. Use only supported options. Prefer DICOM. If view-only, explain the limitation. Save selected screenshots only with my approval and when permitted. Return control for authentication.'
            )
          : tr(
              '请把我指定的本机膝关节 MRI 文件或文件夹导入爱膝，不要扫描其他目录。',
              'Load only the local knee MRI files or folders I specify into OpenKnee Atlas. Do not search other locations.'
            );
      $('agentText').value =
        intro +
        tr(
          '核对侧别与日期。打开爱膝的「导入 MRI」，较早检查放第一栏，较晚放第二栏，只有一次就只填第一栏。可以直接操作文件选择器，或用源码包里的 tools/agent_import.py。避免覆盖已有检查。仅在本机处理，不向其他网站或公开仓库上传资料，不记录身份信息、访问码或密码。确认实际显示的影像，告诉我每栏的格式、序列数、层数及缺失情况。若不能操作本机或无法取片，请明确说明阻碍，别把报告或分享码当成原片。',
          ' Check knee side and exam dates. In Import MRI load the earlier study into A, the later into B. Use only A for one study. Use the file picker or tools/agent_import.py. Preserve existing work. Keep images local. Do not upload them, log personal details or record access codes. Verify display and report formats, series and slice counts and anything missing. Explain any access or file limitations. A report or sharing code is not an MRI.'
        );
      all('[data-kind]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.kind === kind));
      $('copyResult').textContent = '';
    }
    all('[data-kind]').forEach((b) => (b.onclick = () => promptFor(b.dataset.kind)));
    promptFor('portal');
    $('copyPrompt').onclick = async () => {
      const field = $('agentText'),
        note = $('copyResult');
      try {
        await navigator.clipboard.writeText(field.value);
        note.textContent = tr('已复制，不含个人资料', 'Copied, without personal data');
      } catch {
        field.focus();
        field.select();
        note.textContent = tr('已选中，请手动复制', 'Selected. Copy manually.');
      }
    };
  }
}
