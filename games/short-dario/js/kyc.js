(() => {
  "use strict";
  const identities = {
    claude: { name: "Claude", sheet: "selfieClaude", subject:"cameraClaude", eyes:[0.489, 0.49, 0.49] },
    gpt: { name: "GPT", sheet: "selfieGpt", subject:"cameraGpt", eyes:[0.58, 0.57, 0.58] },
    deepseek: { name: "DeepSeek", sheet: "selfieDeepseek", subject:"cameraDeepseek", eyes:[0.57, 0.56, 0.57] },
    gemini: { name: "Gemini", sheet: "selfieGemini", subject:"cameraGemini", eyes:[0.54, 0.55, 0.56] },
    disguise: { name: "Claude", sheet: "selfieDisguise", subject:"cameraDisguise", eyes:[0.58, 0.56, 0.56], altered: true }
  };
  const pool = Object.keys(identities);
  const target = profile => profile === "deepseek" ? "disguise" : profile;
  const pick = xs => xs[Math.floor(Math.random()*xs.length)];
  function inspect(card, profile) {
    const id = target(profile), spec = identities[id];
    if (card.flag !== "US") return "地区受限！";
    if (card.avatar !== id) return "头像不符！";
    if (card.name !== spec.name || !!card.altered !== !!spec.altered) return "姓名核验失败！";
    return "";
  }
  const catalog = pool.flatMap(avatar => ["US","CN"].flatMap(flag =>
    pool.map(id => ({avatar, flag, name:identities[id].name, altered:!!identities[id].altered}))));

  function deal(profile, count = 2 + Math.floor(Math.random()*3)) {
    if (![2,3,4].includes(count)) throw new RangeError("Expected two to four KYC cards");
    const good = catalog.find(card => inspect(card,profile) === "");
    const remaining = catalog.filter(card => card !== good);
    const cards = [good];
    while (cards.length < count) {
      const singleErrors = remaining.filter(c =>
        Number(c.avatar !== good.avatar) + Number(c.flag !== good.flag)
        + Number(c.name !== good.name || c.altered !== good.altered) === 1);
      const card = pick(Math.random() < .4 ? singleErrors : remaining);
      cards.push(card);
      remaining.splice(remaining.indexOf(card),1);
    }
    for(let i=cards.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];}
    const columns = count === 4 ? 2 : count;
    const spacing = columns === 2 ? 64 : 54;
    return cards.map((card,i) => {
      const homeX = ui.center.x + (i%columns - (columns-1)/2)*spacing - ui.cardW/2;
      const homeY = count === 4 ? 129 + Math.floor(i/2)*50 : 155;
      // Equal fall offsets and velocities preserve the gap between rows during the deal.
      return {...card, homeX, homeY, x:homeX, y:homeY-232, vy:70, settled:false};
    });
  }
  const ui = {left:303, width:174, cardW:50, cardH:46, cardClip:{x:308,y:61,w:164,h:167}, upload:{x:339,y:94,w:102,h:32},
    camera:{x:308,y:48,w:164,h:133}, center:{x:390,y:109}, portraitSize:126,
    prev:{x:318,y:193,w:34,h:30}, next:{x:428,y:193,w:34,h:30}, shutter:{x:390,y:209,r:18}};
  const onShutter = (x,y) => Math.hypot(x-ui.shutter.x,y-ui.shutter.y)<=ui.shutter.r;
  function captureStatus(k) {
    if (!k.locked) return "position";
    if (pool[k.subject] !== target(k.profile)) return "identity";
    return k.expression !== 0 ? "expression" : "ready";
  }

  function initialOffset() {
    return {x:(Math.random()<.5?-1:1)*(28+Math.random()*25),y:Math.random()*50-25};
  }
  function round(profile, count) {
    return {profile, cards:deal(profile,count), step:"drag", drag:null, note:"", errorUntil:0, wait:0,
      subject:pool.indexOf(pick(pool.filter(id=>id!==target(profile)))), expression:0, expressionTime:0, offset:initialOffset(), faceDrag:null, attempts:3, lastSnap:-Infinity, locked:false};
  }
  Object.assign(Dario,{kycRules:{identities,pool,target,inspect,deal,round,onShutter,captureStatus}, KYC_UI:ui});
})();
