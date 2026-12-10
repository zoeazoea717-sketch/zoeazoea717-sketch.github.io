(() => {
  const preference = 'zoea.language';
  const english = {
    previewOriginal: '[Original]',
    previewTabs: 'Select a preview image',
    home: 'ZOEA home',
    homeSignal: 'The ZOEA wordmark and rolling terrain made of amber characters on a slightly curved CRT display',
    platforms: 'Social links',
    douyin: 'Douyin',
    xiaohongshu: 'Xiaohongshu',
    enter: 'Enter the portfolio',
    archive: 'ZOEA portfolio',
    backHome: 'Return to ZOEA home',
    navigation: 'Portfolio navigation',
    projects: 'Projects',
    about: 'About',
    aboutHeading: 'About ZOEA',
    portfolio: 'Portfolio',
    portfolioTitle: 'Portfolio · ZOEA',
    archiveSignal: 'Amber CRT content',
    aboutContent: 'About ZOEA',
    bio: 'Hi, I’m ZOEA. I create 3D assets and build environments in Unreal Engine. Outside work I shoot film, develop workflow plugins and game mods, and work on my own games.',
    commissions: 'Custom Models & Environments',
    commissionsCopy: 'For custom models or environments, send me a message using the social links at the top. A reference image, a visual direction or a target date is a good place to start.',
    courses: 'UE & Modeling Courses',
    coursesCopy: 'I offer one-to-one classes in Chinese on Unreal Engine environment building and 3D asset production. Select the QQ icon below to scan the code and ask about lessons.',
    contact: 'Contact',
    showQq: 'Show QQ contact QR code',
    qqCode: 'QQ contact QR code',
    qqScanNote: 'SCAN // UE & Modeling Course Inquiry',
    closeQq: 'Close QR code',
    categories: 'Project categories',
    works: 'Works',
    publicWorks: 'Public works',
    dragonGirlTitle: 'Dragon Girl',
    dragonGirlTag: 'Pixel Art',
    dragonGirlKind: 'ChatGPT Companion',
    dragonGirlInstall: 'Installation guide',
    dragonGirlDownload: 'Download ZIP',
    privateArchive: 'Private archive',
    privateArchiveLocked: '[LOCKED] Private archive',
    worksLocked: 'Archive access',
    worksPassword: 'Access password',
    worksUnlock: 'Unlock',
    worksAccessHint: 'The encrypted archive is open to invited visitors. To request a passphrase, contact me through the social links at the top or on the About page.',
    contactAuthor: 'Go to About →',
    resume: 'Résumé',
    workProjects: 'Work projects',
    workProjectsStatus: 'Archiving',
    workProjectsEmpty: 'Main project bay — archiving.',
    schoolProjects: 'University work',
    playFilm: 'Play film',
    lockArchive: 'Lock archive',
    chooseProject: 'Choose a project',
    viewOriginal: 'View original ↗',
    zoomOriginal: 'Enlarge image',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    zoomCanvas: 'Full-size artwork. Drag to pan, scroll or pinch to zoom.',
    backToArtwork: 'Back to artwork ↙',
    previousFrame: 'Previous image',
    nextFrame: 'Next image',
    closeOriginal: 'Close image',
    downloadSelections: 'Download selected pages · Chinese PDF',
    projectInfo: 'Project details',
    hideInfo: 'Hide details',
    accessNotice: 'Access notice',
    accessRetry: 'Try again',
    worksMissing: 'Enter your access password.',
    keyGuide: 'Tab / arrows to select · Enter to open · Esc to go back',
    worksIncorrect: 'Incorrect password. Try again.',
    worksArchiveUnavailable: 'Could not load the archive. Please try again.',
    worksPasswordUnavailable: 'Open the site over HTTPS to unlock the archive.',
    tools: 'Tools',
    programs: 'Programs',
    backToTools: 'Back to tools',
    videoDownloader: 'Web Video Downloader',
    shellexName: 'ShellEx Studio',
    shellexCredit: 'NirSoft · Original ShellExView ↗',
    shellexIntro: 'ShellEx Studio groups Windows context menu entries and other shell extensions by publisher. To find which app added an entry, press Ctrl+K to search by name, publisher or file type. Open its details to find the DLL and registry entry.',
    shellexViewer: 'ShellEx Studio · v1.0.1',
    shellexExample: 'Example screens · v1.0.1',
    shellexList: 'Browse extensions by publisher',
    shellexListAlt: 'The sample list separates third-party and Microsoft extensions and shows their names, types and enabled states.',
    shellexDetail: 'Inspect an extension',
    shellexDetailAlt: 'The inspector shows the CLSID, DLL path and associated file types for the 7-Zip extension.',
    shellexManage: 'Switch between 64-bit and 32-bit extensions, enable or disable several at once, and export the list as CSV or JSON. Before disabling Microsoft components, the app shows your selection for confirmation.',
    shellexInstall: 'The installer includes the .NET desktop runtime. You can browse with a standard account. Changing an extension’s state requires administrator approval. Open the bundled ShellExView 2.01 from the toolbar.',
    downloaderCredit: 'yt-dlp project ↗',
    downloaderIntro: 'A desktop downloader built on yt-dlp. Paste one URL or a batch of links and choose a local folder. The queue resolves each link and saves the files.',
    downloaderFormats: 'Save the best available quality, choose an MP4 container or extract the audio as MP3.',
    downloaderPlatforms: 'Windows x64 · macOS 14+ (Apple silicon)',
    downloaderMacIntro: 'The native Mac version is now available. Preview links, queue downloads, save MP4 video or extract MP3 audio.',
    downloaderInstall: 'On Windows, run the x64 installer. On Mac, open the DMG and drag Web Video Downloader into Applications. Both versions include the download and conversion tools.',
    downloaderMacSigning: 'The Mac installer has not been notarized by Apple. macOS may show a warning on first launch.',
    downloaderMacDownload: 'Download for Mac',
    downloaderWindowsDownload: 'Download for Windows',
    downloaderWindowsBaidu: 'Windows on Baidu Netdisk',
    filmScanHelper: 'Film Scan Helper',
    filmExample: 'Scan comparison · v2.6',
    filmViewer: 'Black-and-white scan comparison · v2.6',
    openFilmBefore: 'Enlarge the camera negative',
    openFilmAfter: 'Enlarge the automatic output sample',
    previewClose: 'Close',
    openAssetPreview: 'Open large preview',
    gwentExample: 'Interface capture · v3.0-beta',
    gwentViewer: 'Gwent Finder · v3.0-beta (offline)',
    gwentOverview: 'Missing cards by region',
    gwentOverviewAlt: 'The sample collection has 128 card types. The 84 missing types are counted by region.',
    gwentDetail: 'Blood and Wine · Toussaint filter',
    gwentDetailAlt: 'Selecting Blood and Wine and Toussaint shows the 10 card types missing from this region.',
    downloaderExample: 'Windows interface · v1.1.0',
    downloaderViewer: 'Web Video Downloader · Windows v1.1.0',
    downloaderInput: 'Batch URL input',
    downloaderInputAlt: 'Two public video links have been recognized. The same window offers a destination folder and output format.',
    downloaderFormat: 'Choose an output format',
    downloaderFormatAlt: 'The open format menu offers best quality, MP4 video and MP3 audio.',
    filmBefore: 'Camera negative',
    filmAfter: 'Automatic output · v2.2 sample',
    filmBeforeAlt: 'Camera scan of balconies on negative film, with the holder visible above and below the frame',
    filmAfterAlt: 'The same balconies in positive, cropped to exclude the film holder',
    fileDetails: 'File Details',
    fileGeneral: 'General',
    fileName: 'Filename',
    fileVersion: 'Version',
    filmScanVersion: 'v2.6.3 public beta',
    fileRequires: 'Runtime environment',
    fileDescription: 'Description',
    filmScanIntro: 'A Photoshop batch-processing plugin for camera scans of 35 mm black-and-white negatives. Select a roll folder to straighten frames, crop the film holder, invert the negatives and set black and white points.',
    filmScanOutput: 'Process RAW or JPEG files and export finished JPEGs or editable, layered PSDs. Add a film border, generate a roll overview or fine-tune individual frames.',
    filmScanInstall: 'The same ZIP supports Windows and macOS. Unzip it and quit Photoshop. On Windows, run Install.bat. On Mac, copy FilmScanHelper to the Plug-ins folder beside Photoshop.app, then reopen Photoshop.',
    filmScanFeedback: 'The v2.6.3 public beta improves the preview color controls on narrow panels and fixes the PSD option alignment and text color. Report issues through the social links at the top.',
    filmScanBaiduLegacy: 'Baidu Netdisk · Older v2.6 ↗',
    backToPlugins: 'Back to Plugins',
    gwentFinder: 'Gwent Finder',
    gwentVersion: 'v3.0-beta (offline)',
    gwentSystem: 'Windows x64 · The Witcher 3 Next-Gen 5.01',
    gwentIntro: 'An offline save tool for completing the Gwent collection in The Witcher 3. Read your latest local save, search missing cards by name, filter by region or expansion, and export the list. Covers the base game, Hearts of Stone and Blood and Wine.',
    gwentOffline: 'Exit the game, unzip the package and run the EXE. Add one card or one of each missing type. The tool creates a separate manual save and keeps the original. Load the copy in the game. No companion mod or console is required.',
    gwentFeedback: 'v3.0-beta (offline) passes save read-back checks. In-game loading still needs verification. Try one card first and keep your original save. Quest and achievement progress may not update. Report issues through the social links at the top.',
    backToMods: 'Back to MOD',
    githubDownload: 'Download via GitHub ↗',
    baiduDownload: 'Download via Baidu ↗',
    mute: 'Mute',
    enableSound: 'Turn on sound',
    disableSound: 'Turn off sound'
  };
  const buttons = [...document.querySelectorAll('.crt-language, .archive-language')];
  const entries = [
    ...[...document.querySelectorAll('[data-i18n]')].map(element=>({
      key:element.dataset.i18n, chinese:element.textContent,
      update:value=>{element.textContent=value;}
    })),
    ...[...document.querySelectorAll('[data-i18n-alt]')].map(element=>({
      key:element.dataset.i18nAlt, chinese:element.alt,
      update:value=>{element.alt=value;}
    })),
    ...[...document.querySelectorAll('[data-i18n-label]')].map(element=>({
      key:element.dataset.i18nLabel, chinese:element.getAttribute('aria-label'),
      update:value=>{element.setAttribute('aria-label',value);}
    }))
  ];
  let language = 'zh-CN';
  try {
    if (localStorage.getItem(preference)==='en') language = 'en';
  } catch {
    // Language switching is available even when storage is disabled.
  }

  function text(key,chinese) {
    return language==='en' ? english[key] ?? chinese : chinese;
  }

  function apply() {
    document.documentElement.lang = language;
    for (const entry of entries) entry.update(text(entry.key,entry.chinese));
    const nextCode = language==='en' ? 'CN' : 'EN';
    const nextTitle = language==='en' ? 'Switch to Chinese' : '切换到英文';
    for (const button of buttons) {
      const label = button.querySelector('.crt-language-label');
      if (label) label.textContent = nextCode;
      else button.textContent = nextCode;
      button.title = nextTitle;
      button.setAttribute('aria-label',nextTitle);
    }
  }

  window.zoeaLocale = {text};
  apply();
  for (const button of buttons) {
    button.hidden = false;
    button.addEventListener('click',()=>{
      language = language==='en' ? 'zh-CN' : 'en';
      try {
        localStorage.setItem(preference,language);
      } catch {
        // Keep the current choice for this visit.
      }
      apply();
      document.dispatchEvent(new Event('zoea-language-change'));
    });
  }
})();
