(() => {
  "use strict";

  // Only the static-site build advertises lossless network copies. The
  // local game and inspection table always read the canonical PNGs.
  const fastKeys=new Set((globalThis.document?.currentScript?.dataset?.lossless||"").split(" "));
  // Each horizontal sheet declares its frame count and pose order here.
  // HD and base variants of a key always share that layout.
  const single = (file, fallback) => ({ file, frames: 1, fallback });
  const sheet = (file, poses, fallback) => ({ file, frames: poses.length, poses, fallback });
  const hd = (file) => single("hd/" + file, file);
  const normalPoses = ["idle", "sad", "attack", "taunt", "cry", "collapse"];
  // Native 128×192 cells share the standing height within each enemy class.
  // Each row stores the head and body in source pixels for the corresponding pose.
  const registrations = {
    safety: [
      [176,18,14,54,55,29,65,45,121],
      [176,53,26,49,57,36,79,38,107],
      [176,21,13,55,55,42,64,32,122],
      [176,48,14,61,70,32,80,54,106],
      [198,31,15,55,62,33,73,54,113],
      [130,8,109,40,42,43,89,43,97],
      [176,57,25,49,58,41,79,32,107]
    ],
    kyc: [
      [176,23,14,53,55,28,65,51,121],
      [176,54,26,51,62,31,84,48,102],
      [176,23,13,54,54,28,63,50,123],
      [176,21,14,60,70,26,80,55,106],
      [176,45,34,43,55,36,86,54,102],
      [139,3,140,42,36,50,120,50,66],
      [176,19,14,58,55,30,65,57,121],
      [176,18,14,60,55,28,65,59,121],
      [176,20,14,57,55,30,65,63,121],
      [176,22,14,59,55,31,66,58,120],
      [176,70,27,50,60,27,83,50,103],
      [176,61,27,52,59,28,82,45,104],
      [176,69,27,50,59,31,82,46,104],
      [176,61,27,52,59,23,82,46,104],
      [176,52,25,51,59,31,80,38,106]
    ],
    rate: [
      [176,30,14,58,53,33,63,56,123],
      [176,52,26,53,68,32,90,54,96],
      [176,18,13,59,54,30,65,51,123],
      [176,5,21,61,75,27,92,38,94],
      [176,32,13,49,54,31,65,58,123],
      [137,7,129,45,43,51,109,50,77],
      [176,17,14,55,56,26,66,62,120],
      [176,19,14,54,56,37,66,55,120],
      [176,17,14,56,56,31,66,54,120],
      [176,24,14,55,55,37,65,49,121],
      [176,68,27,51,59,31,82,45,104],
      [176,57,27,52,59,30,82,46,104],
      [176,64,27,52,58,31,81,56,105],
      [176,57,27,52,59,30,82,47,104],
      [176,36,25,53,56,20,78,51,110]
    ],
    shield: [
      [176,23,14,56,54,31,64,63,122],
      [176,56,27,50,59,32,82,47,104],
      [176,17,13,59,52,37,61,39,125],
      [176,37,14,51,61,28,71,69,115],
      [176,29,13,54,55,24,65,66,123],
      [145,5,115,46,43,46,95,46,91],
      [176,19,14,54,54,27,64,57,122],
      [176,26,14,53,54,35,64,57,122],
      [176,14,14,57,55,29,65,56,121],
      [176,28,14,55,54,37,64,56,122],
      [176,65,27,56,59,24,82,43,104],
      [176,62,27,55,59,27,82,39,104],
      [176,59,27,55,59,24,82,34,104],
      [176,63,27,55,59,22,82,34,104],
      [176,60,25,51,59,36,80,41,106]
    ],
    runner: [
      [176,18,14,57,56,36,66,40,120],
      [176,55,26,50,58,30,80,30,106],
      [176,30,44,54,55,26,96,53,92],
      [176,42,14,54,66,26,76,50,110],
      [198,30,14,55,63,37,73,55,113],
      [133,4,116,43,42,42,96,57,90],
      [176,57,49,49,51,24,95,75,91],
      [176,58,41,50,56,34,93,40,93],
      [176,58,46,54,55,30,98,58,90],
      [176,61,42,48,51,32,89,39,97]
    ],
    agi: [
      [176,29,39,46,56,27,92,49,96],
      [176,26,44,49,55,30,97,49,91],
      [176,28,41,51,57,27,94,48,94],
      [176,33,49,47,57,28,102,49,86],
      [176,30,45,51,56,28,97,51,91],
      [176,12,46,52,55,37,96,51,92],
      [176,26,44,52,56,30,98,49,90]
    ]
  };
  const enemy = (key, fileKey = key) => {
    const boxes = registrations[key].map(([referenceHeight, hx, hy, hw, hh, x, y, w, h]) => ({
      referenceHeight, head: [hx, hy, hw, hh], body: [x, y, w, h]
    }));
    const [x,y,w,h] = boxes[1].head;
    const patrol = ["kyc","shield","rate"].includes(key);
    const walking = patrol ? ["walk0","walk1","walk2","walk3","sadWalk0","sadWalk1","sadWalk2","sadWalk3"] : [];
    const poses = normalPoses.concat(key==="runner" ? ["run0","run1","run2","run3"] : walking);
    if (key !== "runner") poses.push("sadAttack");
    return { ...sheet("enemy_dario_" + fileKey + "_sheet.png", poses),
      patrol, directional:patrol || key==="runner", cell: [128, 192], boxes, sadFace: { eyeX: x + w / 2, eyeY: y + h * .55, hairY: y } };
  };
  const cameoTiming = {peek:.28, action:.72, climax:1.18, end:2.70};
  // The guest gets his own clock. Leave the existing three reward sequences intact.
  const kzgTiming = Object.freeze({peek:.27,action:.57,climax:1.78,end:3.20,drop:2.40,fall:.36,rebound:.34});
  const cameo = (name,poses,anchors={}) => ({
    ...sheet("cameo_"+name+"_sheet.png",poses),cell:[156,195],
    edgeGrip:{width:104,height:130,top:140,...anchors}
  });
  const fx = (name, frames) => ({ file: "arcade/fx_" + name + "_sheet.png", frames });

  const art = {
    claudeNote: {...sheet("title/claude_note.png",["cover","zh","en"]),cell:[344,56]},
    titleMark: {...single("title/big_short.png"),cell:[381,120]},
    wordmark: {...single("title/short_dario.png"),cell:[452,120]},
    quoteHit: {...sheet("arcade/quote_hit.png",["glint","strike","split","scatter"]),cell:[72,72]},
    deskItems: {...sheet("arcade/desk_items.png",["coffee","charge","bell","tokens"]),cell:[72,72]},
    titleHall: {...single("title/title_nasdaq_bg.png"),cell:[1440,810]},
    titleFrame: {...single("title/title_screen_frame.png"),cell:[1440,810]},
    titleDario: {...sheet("title/title_dario_evil_sheet.png",["smirk","grin","glint","watch"]),cell:[720,405]},
    titleClaude: {...sheet("title/title_claude_wind_sheet.png",["rest","lift","gust","settle"]),cell:[720,405]},
    titleMystery: {...sheet("title/title_mystery_ai_sheet.png",["rest","lift","gust","settle"]),cell:[720,405]},
    skyline: single("scene/skyline.png"),
    // First opaque scanline of each run of columns in the native 960 × 540 roof.
    // Checked directly against the locked alpha channel by the asset audit.
    roof: { ...single("scene/roof.png"), ridge:[
      [0,238],[30,242],[32,243],[35,244],[39,245],[43,246],[46,270],[88,274],[90,275],[93,265],
      [110,261],[146,265],[148,266],[151,267],[154,268],[158,269],[161,281],[180,285],[182,286],[186,287],
      [190,294],[201,290],[232,294],[234,288],[251,284],[288,288],[290,289],[293,290],[297,291],[300,289],
      [314,285],[343,289],[345,290],[349,291],[353,292],[354,281],[367,277],[394,281],[396,282],[399,283],
      [403,284],[406,289],[407,285],[430,289],[432,290],[436,291],[439,278],[453,274],[484,278],[486,279],
      [490,280],[492,238],[508,234],[542,238],[544,239],[547,240],[550,241],[554,242],[557,263],[562,259],
      [563,257],[566,256],[568,249],[576,248],[583,247],[584,254],[617,224],[618,221],[620,220],[621,219],
      [623,218],[624,217],[626,216],[627,215],[629,214],[630,213],[631,211],[632,210],[633,211],[634,212],
      [635,213],[636,214],[637,215],[639,216],[640,217],[641,218],[643,219],[644,220],[646,221],[647,224],
      [648,253],[672,273],[686,269],[722,273],[724,274],[727,275],[730,276],[734,277],[737,286],[743,282],
      [782,286],[784,287],[787,288],[791,289],[792,263],[805,259],[833,263],[835,264],[838,265],[842,266],
      [845,280],[858,276],[897,280],[899,281],[902,282],[906,283],[907,269],[927,265]
    ] },
    roomShell: { ...single("scene/room_shell.png"), cell:[1440,810] },
    podiumCenter: { ...sheet("scene/props/prop_podium_center.png", ["intact","damaged","broken"]), cell:[173,280] },
    partitionFar: { ...sheet("scene/props/prop_partition_far.png", ["intact","damaged","broken"]), cell:[750,81] },
    serverFar: { ...sheet("scene/props/prop_server_far.png", ["intact","damaged","critical","destroyed"]), cell:[320,294], diodes:{x:201, rows:[71,114,155,195,235], pair:[14,0]} },
    partitionMid: { ...sheet("scene/props/prop_partition_mid.png", ["intact","damaged","broken"]), cell:[535,196], panelRatio:154/196 },
    serverMid: { ...sheet("scene/props/prop_server_mid.png", ["intact","damaged","critical","destroyed"]), cell:[425,337], diodes:{x:276, rows:[73,97,121,145,169,194,218,242,266], pair:[0,6]} },
    officeDesk: { ...sheet("scene/props/prop_office_desk.png", ["intact","damaged","broken"]), cell:[160,144], screenGlow:[[70,25],[75,28]] },
    fileCabinet: { ...sheet("scene/props/prop_file_cabinet.png", ["intact","damaged","broken"]), cell:[120,160] },
    frontCounter: { ...sheet("scene/props/prop_front_counter.png", ["intact","damaged"]), cell:[1610,127] },
    windowDamage: { ...sheet("scene/props/prop_window_damage.png", ["crack","shatter","hole"]), cell:[480,240] },

    claudeIcon: hd("char_claude_portrait.png"),
    ...Object.fromEntries(["Claude","Gpt","Deepseek","Gemini","Disguise"].map(id => [
      "selfie"+id, { ...sheet("hd/char_"+id.toLowerCase()+"_kyc_selfie_sheet.png", ["front","tilt","grimace"]), cell:[240,240] }
    ])),
    cameraRoom: single("hd/kyc_camera_room.png"),
    ...Object.fromEntries(["Claude","Gpt","Deepseek","Gemini","Disguise"].map(id => [
      "camera"+id, { ...sheet("hd/char_"+id.toLowerCase()+"_camera_sheet.png", ["front","tilt","grimace"]), cell:[240,240] }
    ])),
    claudeBody: { ...sheet("char_claude_ots_sheet.png", ["idle0", "idle1", "idle2", "idle3", "run0", "run1", "run2", "run3", "run4", "run5", "run6", "run7", "recoil0", "recoil1", "hurt0", "hurt1"]), cell:[420,420] },
    claudePen: { ...sheet("weapon_claude_0deg.png", ["side", "diag", "front", "vertical"]), cell:[180,150] },
    kycPrint: {file:"enemy_dario_kyc_print_sheet.png",frames:15,cell:[128,192]},
    ratePrint: {file:"enemy_dario_429_print_sheet.png",frames:15,cell:[128,192]},
    safety: { ...enemy("safety"), release:[125,56], sadRelease:[121,84] },
    kyc: { ...enemy("kyc"), print:"kycPrint", release:[125,54], sadRelease:[117,103] },
    runner: enemy("runner"),
    agi: { ...enemy("agi"), directional:true, hemSpan:[23,94],
      hornTips:[[91,97],[90,100],[92,99],[96,105],[101,105],[102,72],[91,100]] },
    shield: { ...enemy("shield"), release:[125,64], sadRelease:[120,101] },
    rate: { ...enemy("rate", "429"), print:"ratePrint", release:[115,78], sadRelease:[115,104] },
    frogSpeech: { ...sheet("arcade/frog_speech.png",["shut","round","ah","ee"]), directional:true },
    frogPuffs: { ...sheet("arcade/frog_puffs.png",["tap","bloom","split","fade","kick","rise","trail","clear"]), directional:true },
    milkFrog: {
      ...sheet("arcade/boss_milk_frog.png",["straight","sideEye","crouch","hop","grin","roar",
        "bend","doubleOver","raise","hold","howl","call"]),
      cell:[256,384], directional:true, idleWidth:192, idleTop:21,
      // Pixel bounds of the redrawn exposures, before mirroring. In both
      // folded poses the face in the original artwork points to the left.
      boxes:[
        [55,32,149,112, 45,143,166,162], [55,32,149,112, 45,143,166,162],
        [59,60,146,105, 43,164,170,139], [55,71,149,106, 45,176,166,142],
        [53,33,145,116, 45,148,166,157], [33,31,137,112, 50,142,163,161],
        [39,68,136,119, 59,186,152,121], [28,104,123,120, 65,223,148,90],
        [44,31,143,119, 48,149,162,156], [51,31,127,120, 50,150,154,157],
        [35,30,135,110, 65,139,151,166], [48,33,145,118, 46,150,164,153]
      ].map(([x,y,w,h,...body])=>({head:[x,y,w,h],body}))
    },
    superman: {
      ...sheet("enemy_dario_superman_sheet.png",["fly0","fly1","hover","laserCharge","laserFire","throwBan","hurt","fall"]),
      cell:[192,192], referenceHeight:171, directional:true, release:[170,54],
      eyes:[[[137,70],[148,69]],[[137,70],[148,68]],[[107,35],[121,32]],[[137,49],[149,48]],
        [[138,63],[150,63]],[[95,42],[108,38]],[[87,43],[102,39]],[[75,139],[89,133]]],
      boxes:[
        {head:[105,48,46,47],body:[68,94,58,46]}, {head:[103,46,47,49],body:[68,95,59,48]},
        {head:[78,12,50,49],body:[96,66,51,52]}, {head:[105,22,48,49],body:[93,78,51,47]},
        {head:[105,25,46,60],body:[75,85,55,38]}, {head:[62,16,54,52],body:[73,77,49,48]},
        {head:[55,21,59,53],body:[82,81,55,46]}, {head:[49,109,50,52],body:[88,92,50,49]}
      ]
    },
    boss: {
      ...sheet("arcade/boss_megadario_sheet.png", ["idle", "attack", "cry", "collapse"]),
      idleWidth:114, idleTop:3,
      hitBoxes: [
        [[48,16,64,61],[45,68,89,57]],
        [[66,31,56,68],[42,71,90,54]],
        [[58,22,62,63],[47,75,91,49]],
        [[45,31,66,62],[45,79,84,38]]
      ]
    },
    bossExpression: {
      ...sheet("arcade/boss_megadario_expression_sheet.png", ["sad", "taunt"]),
      hitBoxes: [
        [[61,18,55,61],[48,68,82,58]],
        [[54,18,56,63],[46,70,83,57]]
      ],
      sadFace: { eyeX: 91, eyeY: 45, hairY: 18 }
    },
    bossPope: {
      ...sheet("arcade/boss_pope_dario_sheet.png", ["idle","attack","cry","collapse"]),
      release:[39,25],
      hitBoxes:[
        [[66,28,41,48],[55,72,67,54]],
        [[72,31,44,49],[53,73,68,53]],
        [[67,35,46,50],[52,79,82,47]],
        [[56,39,53,46],[43,79,86,47]]
      ]
    },
    bossPopeExpression: {
      ...sheet("arcade/boss_pope_dario_expression_sheet.png", ["sad","taunt"]),
      hitBoxes:[[[65,29,45,47],[53,72,77,54]],[[60,29,46,47],[49,72,79,54]]],
      sadFace:{eyeX:89,eyeY:48,hairY:28}
    },
    popeBarrier: { ...sheet("arcade/fx_pope_barrier_sheet.png", ["kindle","stream","flare","ebb"]), cell:[249,132], density:1.5 },
    darioA: hd("portrait_dario_a.png"),
    darioCry: { ...single("hd/portrait_dario_cry.png"), cell: [384, 384] },
    darioClosing: { ...sheet("hd/portrait_dario_closing_sheet.png", ["sweat","steady","toast"]), cell:[384,384] },
    winPaper: {
      ...single("hd/ui_win_newspaper_bg.png"), cell: [1440, 810],
      // Physical inner edges of the printed rule on the 1440 × 810 plate.
      photo: { x: 100 / 3, y: 264 / 3, w: 428 / 3, h: 428 / 3 },
      chart: { x: 217, y: 105, w: 225, h: 52 },
      quote: { x: 446, y: 90 }, dataX: [193, 253], dataY: 221,
      rating: { x: 309, y: 207, w: 138, h: 34 }
    },
    stockRating: { ...sheet("hd/ui_stock_rating_sheet.png", ["strongSell", "sell", "underperform", "shortRally", "hold", "strongBuy"]), cell: [414, 102] },
    openingBroadcast: {
      ...sheet("hd/cutscene_opening_broadcast_sheet.png", ["raise","strike","laugh","panic"]),
      cell:[720,405], podiumY:361, mirrorBridge:[394,135], bellContact:[235,194],
      raiseLenses:[[386,154],[412,142]]
    },
    broadcastBezel: single("hd/ui_broadcast_bezel.png"),
    darioOpening: {
      ...sheet("hd/cutscene_dario_opening_sheet.png",
        ["lift", "ring", "smile", "grin", "clap", "release"]),
      cell: [240, 240],
      ropeTips: [{ x: 190 / 240, y: 44 / 240 }, { x: 174 / 240, y: 128 / 240 }]
    },
    octo: { ...sheet("arcade/summon_claudecode_octo.png", ["reach", "plant", "stride", "push"]), cell: [112, 112] },
    kzg: cameo("kzg",["peek","stare","flush","shout"],{timing:kzgTiming}),
    mallet: {...single("arcade/kzg_mallet.png"),cell:[96,96]},
    tibo: cameo("tibo",["grip","peek","hover","press"],{label:{2:[24,125,42,11],3:[24,125,42,11]},buttonBounds:{2:[14,101,62,38],3:[14,107,61,32]}}),
    altman: cameo("altman",["grip","peek","call","snap"],{tip:[115,48]}),
    liang: cameo("liang",["peek","shush","surge","chad"],{burst:[76,48]}),
    ban: { ...single("proj_ban_stamp.png"), cell:[80,52] },
    popeEdict: { ...single("arcade/proj_pope_edict.png"), cell:[96,64] },
    popeBeam: { ...single("arcade/proj_pope_beam.png"), cell:[150,28] },
    wall: { ...single("proj_disclaimer_wall.png"), cell:[150,38], inkWidth:105 },
    redline: { ...single("proj_safety_redline.png"), cell:[150,24] },
    form: { ...single("proj_kyc_form.png"), cell:[88,60] },
    rateCard: { ...single("proj_429_card.png"), cell:[82,52] },
    bomb: { ...sheet("proj_agi_bomb.png",["ignite","expand","crest","disperse"]), cell:[144,144] },
    wallZone: { ...single("arcade/fx_wall_zone.png"), cell:[120,66] },
    wallBreak: { ...sheet("arcade/fx_wall_break_sheet.png",["crack","shatter","scatter","dust"]), cell:[120,66] },
    rateDebuff: { ...sheet("arcade/fx_429_debuff_sheet.png",["pulse0","pulse1","pulse2","pulse3"]), cell:[96,96] },
    bell: single("arcade/cutscene_bell.png"),
    podium: { ...single("arcade/cutscene_podium.png"), cell: [300, 120] },
    banned: single("arcade/ui_banned_stamp.png"),
    muzzle: fx("muzzle", 4),
    impact: fx("impact", 4),
    tears: fx("tears", 3),
    paper: fx("paper", 3),
    hazard: fx("hazard", 3),
    spark: fx("liang", 3)
  };

  for(const id of ["gpt","deepseek","gemini"]){
    art[id+"Body"]={...sheet("char_"+id+"_ots_sheet.png",art.claudeBody.poses),cell:[420,420]};
    art[id+"Pen"]={...sheet("weapon_"+id+"_0deg.png",art.claudePen.poses),cell:[180,150]};
    art["title"+id[0].toUpperCase()+id.slice(1)]={...sheet("title/title_"+id+"_wind_sheet.png",art.titleClaude.poses),cell:[720,405]};
  }
  for(const id of ["claude","gpt","deepseek","gemini"]){
    art[id+"Turn"]={...sheet("char_"+id+"_turn.png",["turn","in","rear","step"]),cell:[420,420]};
    art[id+"Portrait"]={...sheet("char_"+id+"_emotes.png",["idle","focus","hurt","ready"]),cell:[96,96]};
  }
  art.skillIcons={...sheet("skill_icons.png",["token","rice","star","clock"]),cell:[90,90]};
  art.gptGuard={...sheet("char_gpt_guard.png",["closed","lifting","open","raised"]),cell:[420,420]};
  art.vowBreak={...sheet("arcade/vow_break.png",["left","middle","right"].flatMap(id=>[1,2,3,4].map(f=>id+f))),cell:[168,168]};
  art.gptPlate={...sheet("char_gpt_plate.png",art.gptBody.poses),cell:[420,420]};
  art.gptPlateTurn={...sheet("char_gpt_plate_turn.png",art.gptTurn.poses),cell:[420,420]};
  art.surges={...sheet("arcade/surges.png",["armor","wave","star"].flatMap(kind=>[1,2,3,4].map(i=>kind+i))),cell:[240,240]};
  art.geminiFierce={...sheet("gemini_fierce.png",["blueRoar","blueLift","bluePounce","blueHiss","pinkRoar","pinkLift","pinkPounce","pinkHiss"]),cell:[120,120]};
  art.geminiMini={...sheet("gemini_pair.png",["blueIdle","blueLift","blueCast","blueWink","pinkIdle","pinkLift","pinkCast","pinkWink"]),cell:[120,120]};

  for (const type of ["safety","kyc","shield","runner","agi","rate"]) {
    const base = art[type];
    const key = type + "Teal";
    art[key] = { ...base, file:base.file.replace("_sheet.png","_teal_sheet.png") };
    base.tealAtlas = key;
  }

  window.Dario = {
    W: 480, H: 270, cameoTiming, kzgTiming,
    clamp: (value, min, max) => Math.max(min, Math.min(max, value)),
    art,
    images: Object.create(null),
    loadedFrames: Object.create(null),
    async loadArt(progress,showLobby) {
      let done=0;
      const total=Object.keys(art).length;
      const update=result=>{progress?.(++done,total);return result;};
      const title=key=>/^title|Portrait$|wordmark|^claudeNote$/.test(key);
      const load=entries=>Promise.all(entries.map(([key,spec])=>new Promise(resolve=>{

        const img = new Image();
        const files=[spec.file];
        if(fastKeys.has(key))files.unshift(spec.file.replace(/\.png$/,".webp"));
        if(spec.fallback)files.push(spec.fallback);
        let file=files.shift();
        const failed=()=>{
          if(!files.length){resolve(file);return;}
          file=files.shift();
          img.src="assets/"+file;
        };
        img.fetchPriority=title(key)?"high":"auto";
        img.onerror = failed;
        img.onload = () => {
          const w = img.naturalWidth, h = img.naturalHeight;
          const frames = spec.frames;
          if (!h || w % frames || (spec.cell && (w !== spec.cell[0] * frames || h !== spec.cell[1]))) return failed();
          this.images[key] = img;
          this.loadedFrames[key] = frames;
          resolve(null);
        };
        img.src = "assets/" + file;
      }).then(update))).then(results=>results.filter(Boolean));
      const entries=Object.entries(art);
      if(!showLobby)return load(entries);
      // A slow connection may take several seconds to load the full arena.
      // Publish the lobby as soon as the logo, layers and four portraits exist.
      const missing=await load(entries.filter(([key])=>title(key)));
      if(missing.length)return missing;
      showLobby();
      return load(entries.filter(([key])=>!title(key)));
    }
  };
})();
