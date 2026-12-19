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
    backToPreview: 'Back to preview ↙',
    dragonGirlTitle: 'Dragon Girl',
    dragonGirlTag: 'ChatGPT Pixel Pet',
    dragonGirlKind: '9 moves · 16 gaze angles',
    gwentSubject: 'Witcher 3',
    gwentTask: 'Find cards',
    filmSubject: 'B&W film',
    filmTask: 'Invert roll',
    downloaderSubject: 'Batch save',
    downloaderTask: 'Video + MP3',
    shellexSubject: 'Menu items',
    shellexTask: 'Trace DLLs',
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
    games: 'Games',
    gameCartridges: 'Game cartridges',
    shortDario: 'The Big Short: Short Dario',
    playShortDario: 'Play The Big Short – Short Dario v1.11.1 in a new tab',
    programs: 'Programs',
    backToTools: 'Back to tools',
    backToWorks: 'Back to works',
    backToArchive: 'Back to archive',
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
    downloaderLimitLabel: "Limitations",
    downloaderLimit: "On Windows with a VPN, the downloader cannot save a YouTube video if YouTube requires verification and the app cannot read your browser session.",
    downloaderVpnHeading: "Downloading YouTube videos on Windows with a VPN",
    downloaderVpn: "You may be able to play the video while signed in to YouTube in Edge and see its title in the app. YouTube can still ask to verify the download without showing a prompt in Edge.",
    downloaderPublic: "1. Check that the downloader can reach YouTube through your VPN. A browser extension may cover only the browser. For a public video, set Browser cookies to None and click Start download.",
    downloaderEdge: "2. If YouTube asks for verification, sign in to YouTube in Edge and play the video. Save your work and quit Edge without signing out. Select Edge under Browser cookies, click Check browser to confirm it has closed, then retry.",
    downloaderFirefox: "3. If the app still cannot read Edge cookies, sign in to YouTube in a regular Firefox window and play the video. Quit Firefox, select Firefox under Browser cookies and retry. If YouTube still requires verification, the app cannot download this video for now.",
    downloaderMacHelp: "Browser access on Mac",
    downloaderBuild: "Version and installation",
    downloaderIntro: "Paste one link per line for batch downloads or add a playlist. Preview public titles for YouTube videos and Shorts without using browser cookies.",
    downloaderEngine: "Includes yt-dlp 2026.12.12 and FFmpeg. If the app cannot read cookies, you can retry a public link once without them.",
    downloaderAccess: "On Windows, pasting or clearing a link no longer leaves duplicate controls on screen.",
    downloaderPlatforms: 'Windows 10/11 x64 · macOS 14+ (Apple silicon)',
    downloaderAudio: 'Choose Best quality or MP4 and check Include MP3 to save an MP3 alongside each video. Existing MP3s are skipped. For audio only, choose MP3.',
    downloaderInstall: "Under Browser cookies, choose a browser signed in to YouTube. Click Access… and then Request Access. Allow access when prompted and retry. If the Edge switch turns off after an update, open the downloader in Files & Folders, remove only its old Edge permission and request access again in the app.",
    downloaderMacSigning: 'Run the x64 installer on Windows. This build was tested in Wine. On Mac, open the DMG and drag the app into Applications. The Mac app is ad hoc signed and has not been notarized by Apple.',
    downloaderMacDownload: 'Download for Mac',
    downloaderWindowsDownload: 'Download for Windows',
    downloaderWindowsBaidu: 'Older Windows build',
    filmScanHelper: 'Film Scan Helper',
    filmExample: 'Scan comparison',
    filmViewer: 'Black-and-white scan comparison',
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
    downloaderExample: 'Download options on Windows and Mac',
    downloaderViewer: 'Web Video Downloader · Download options',
    downloaderInput: 'Windows · Best quality + MP3',
    downloaderInputAlt: 'Windows in light mode with Best quality selected and Include MP3 checked.',
    downloaderFormat: 'macOS · MP4 + MP3',
    downloaderFormatAlt: 'Mac in dark mode with MP4 selected and Include MP3 checked.',
    filmBefore: 'Camera negative',
    filmAfter: 'Automatic output · v2.2 sample',
    filmBeforeAlt: 'Camera scan of balconies on negative film, with the holder visible above and below the frame',
    filmAfterAlt: 'The same balconies in positive, cropped to exclude the film holder',
    fileDetails: 'File Details',
    fileGeneral: 'General',
    fileName: 'Filename',
    fileVersion: 'Version',
    filmScanVersion: 'v3.0.1 public beta',
    fileRequires: 'Runtime environment',
    fileDescription: 'Description',
    filmScanIntro: 'Convert a roll of camera-scanned 35 mm black-and-white negatives to positives in Photoshop. Choose a folder, select Soft, Standard or Rich, then start the batch. The plugin sets black and white points for each frame and straightens and crops it when it detects the film holder.',
    filmScanOutput: 'If a RAW file and a JPEG share a name, only the RAW file is processed. Each frame gets its own JPEG. Enable film borders to add a bordered JPEG and a contact sheet of up to 42 frames. For further editing, save layered PSDs with adjustable tone curves.',
    filmScanUpdate: 'In v3.0.1, film names and contact sheet colors stay readable in narrow panels. The plugin also records the Photoshop version in roll.json for troubleshooting.',
    filmScanInstall: 'Windows and macOS use the same ZIP. Quit Photoshop and unzip the file. If upgrading, move the old plugin out of Plug-ins as a backup. On Windows, run Install.bat. On Mac, copy FilmScanHelper into the Plug-ins folder inside the Photoshop application folder. Restart Photoshop and open the panel from the Plugins menu.',
    filmScanFeedback: 'Running a roll again overwrites output files with matching names. Save retouched copies separately. To report a problem, message me through the social links above.',
    filmScanDownload: 'Download v3.0.1 · ZIP',
    filmScanBaidu: 'Baidu Netdisk · Code 8kpc',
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
    const dario = document.querySelector('.game-cartridge[data-disk-id="FC-01"]');
    if (dario) {
      const query = new URLSearchParams(dario.search);
      query.set('lang',language==='en' ? 'en' : 'zh');
      dario.search = query.toString();
    }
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
