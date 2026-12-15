(() => {
  "use strict";
  const t=window.DarioLocale?.t??(value=>value);
  const groups=[
    ["主角",[
      ["claudePortrait","Claude 娘","把估值写回现实。","钢笔可贯穿目标。每发扣周和 5H 各 2 点。留意周额度与 5H 刷新，机柜越少，刷新越慢。机柜全毁时停刷。验证成功后有 45% 概率追加一次复核。"],
      ["gptPortrait","GPT 娘","阿巴、阿巴…","每发扣周和 5H 各 0.6 点。对护盾保留六成伤害。连射每秒积累 28 污染，停火 0.3 秒后每秒清除 35。满值停射、减速 40% 持续 2.5 秒。大招穿上骑士甲，受击时三面盾轮流碎裂，清空污染，五秒内满速、免伤并免验证。"],
      ["deepseekPortrait","DeepSeek 娘","天黑了，开饭。","饭团喷子一次五粒，共扣 1.5 点模拟 API 余额，无周限和分时限额。昼夜一圈 15 秒。昼间射速降低 25%，夜间提高 45%。梁文“峰、谷”模式自动高速射击四秒，期间只需瞄准，零余额也能发动，完全免费。用橙假发、涂改 Claude 和美国旗验证。"],
      ["geminiPortrait","Gemini 娘","一胎118宝，用户把我宠上天","每发扣周和 5H 各 1.2 点。两只悬浮猫每 1.2 秒免费协射，各挡一次，八秒后复活。大招召回双猫，变成凶猛的大猫。六秒内体型、伤害、射速翻倍，各挡两次。"]
    ]],
    ["室内军团",[
      ["safety","安全传教士","一枚红章，就是一票否决。","侧移躲 BAN，趁投掷后瞄准露头。"],
      ["kyc","KYC 审核员","请先证明你是你。","避开蓝白表单。核验时战斗继续。错卡可退，自拍错满三次有 30% 概率封号，70% 重新发卡。"],
      ["shield","宪法护盾","宪法第一条：我有路权，你有义务绕行。","限制令落地封路四秒，先找另一侧空位。钢笔可以穿透，GPT 连射保留六成伤害，其余常规攻击只保留四成。"],
      ["runner","融资跑者","抱紧钞票，赶赴下一轮。","股价过 83 才出场，击倒有 35% 概率掉咖啡或电池，3.7 秒内点按拾取。"],
      ["agi","掩体喇叭","全场都能听见这轮融资。","声波推人。举起喇叭时打断，留意机柜顶。"],
      ["rate","429 限流","请求太多，请稍后再跑。","紫牌会同时降低移速和射速，提前横移。"]
    ]],
    ["天际线",[
      ["superman","超人达里奥","披风能飞，估值可不一定。","移动躲开红眼锁定，蓄力期可击落。"],
      ["boss","王冠巨型达里奥","屋顶由董事会接管。","股价达 $136 可提前登场，第 16 秒起保底。两种 Boss 随机出一个，沿预警空隙躲开巨章与横扫。"],
      ["bossPope","教皇巨型达里奥","安全教谕从天而降。","与王冠随机二选一。双侧圣柱封路，看地面预警，沿中央通道躲避。"]
    ]],
    ["连杀嘉宾",[
      ["tibo","TIBO","按下 RESET，一切重来。","补满周和 5H 额度，DeepSeek 补满模拟 API 余额。首次重置后每发消耗增加 25%，第二次起为 1.5 倍。",3],
      ["altman","山姆 奥特曼","一通电话，算力到位。","先修复机柜，全满时提供限时双倍射速。",2],
      ["kzg","神秘KZG","克劳德，你丫的！","喊完后，玩具锤随机敲倒一名达里奥，首领也不例外。场上空了就等下一名露头。",3],
      ["liang","梁文锋","嘘。价格战开始了。","八秒内所有角色的 Token 消耗降至四成，DeepSeek 的 API 费用也享受折扣。",3]
    ]]
  ];
  function button(text,act){
    const node=document.createElement("button");
    node.type="button";node.textContent=t(text);node.addEventListener("click",act);return node;
  }
  class TitlePanel {
    constructor(game,refresh){
      this.g=game;this.refresh=refresh;
      const id=n=>document.getElementById(n);
      this.box=id("title-dialog");this.content=id("dialog-content");this.heading=id("dialog-heading");
      this.content.addEventListener("click",e=>{
        if(e.target.closest("button") && this.g.title.modal==="codex")this.g.audio.play("menuStep");
      },true);
      this.box.addEventListener("close",()=>{this.g.title.modal=null;this.refresh();id("arena").focus();});
      this.box.addEventListener("click",e=>{
        const r=this.box.getBoundingClientRect();
        if(e.target===this.box && (e.clientX<r.left||e.clientX>=r.right||e.clientY<r.top||e.clientY>=r.bottom))this.box.close();
      });
      id("dialog-close").addEventListener("click",()=>this.box.close());
    }
    open(kind){
      this.heading.textContent=t(kind==="codex"?"图鉴 / CODEX":"设置 / SETTINGS");
      this.content.replaceChildren();
      if(kind==="codex"){this.peeled=false;this.group=0;this.item=0;this.teal=false;this.catalog();}
      else this.settings();
      this.box.showModal();
    }
    settings(){
      const g=this.g,s=g.title;
      const rows=[
        ["音效",()=>g.audio.enabled,()=>{g.audio.setEnabled(!g.audio.enabled);if(g.audio.enabled)g.audio.unlock();}],
        ["CRT 扫描线",()=>g.crt,()=>{g.crt=!g.crt;}],
        ["首页动效",()=>s.motion,()=>{s.motion=!s.motion;}],
        ["鼠标视差与扭曲",()=>s.warp,()=>{s.warp=!s.warp;}],
        ["减少闪光与震动",()=>g.reduced,()=>{g.reduced=!g.reduced;}]
      ];
      const list=document.createElement("div");list.className="config-list";
      for(const [name,get,flip] of rows){
        const node=button("",()=>{flip();g.savePreferences?.();g.audio.play("menuStep");sync();this.refresh();});
        const sync=()=>{node.textContent=t(name)+"　"+t(get()?"开":"关");node.setAttribute("aria-pressed",String(get()));};
        sync();list.append(node);
      }
      const help=document.createElement("p");help.className="keys-note";
      help.textContent="A D / ← →　移动或选人　 ·　 鼠标左键　射击　 ·　 空格 / 右键　大招（可按住空格等蓄满）　 ·　 R　结算后重开";
      this.content.replaceChildren(list);
      const soundtrack=document.createElement("label"),select=document.createElement("select");
      soundtrack.className="soundtrack";
      for(const [key,title] of Object.entries(Dario.musicChoices)){
        const option=document.createElement("option");
        option.value=key;option.textContent=t(title);select.append(option);
      }
      select.value=g.audio.choice;
      select.onchange=()=>{
        g.audio.choose(select.value);
        g.audio.preload();
        g.audio.play("menuStep");
        g.savePreferences?.();
      };
      soundtrack.append(t("战斗配乐"),select);
      this.content.append(soundtrack);
      for(const [key,title] of [["music","音乐"],["voice","语音"],["fx","音效与喜剧声"]]){
        const row=document.createElement("label"),range=document.createElement("input"),out=document.createElement("span");
        row.className="mix";range.type="range";range.min=0;range.max=100;range.step=5;
        range.value=Math.round(100*g.audio.mix[key]);out.textContent=range.value+"%";
        range.oninput=()=>{g.audio.setMix(key,Number(range.value)/100);out.textContent=range.value+"%";g.savePreferences?.();};
        range.onchange=()=>g.audio.play("menuStep");
        row.append(t(title),range,out);this.content.append(row);
      }
      if(g.touch)help.textContent="按住目标连射，滑动瞄准。方向键移动，按住大招可等到蓄满。额度用尽时点补仓，股价上涨 $2 换取 12 点额度。";
      else help.textContent+="　 ·　 E　额度耗尽时用股价 +$2 换取 12 点额度　 ·　 ESC　暂停　 ·　 T　玩法　 ·　 F　全屏";
      help.textContent=t(help.textContent);this.content.append(help);
    }
    sticker(caption,line){
      caption.className="claude-note";
      const ink=document.createElement("span");
      ink.className="ink";ink.setAttribute("aria-live","polite");
      caption.append(ink);
      const reveal=()=>{ink.textContent=t("达里奥是出生");caption.classList.add("peeled");};
      if(this.peeled){reveal();return;}
      let last=0,hits=0;
      const label=button(line,()=>{
        const now=performance.now();
        hits=now-last<=600?hits+1:1;last=now;
        const still=this.g.reduced || matchMedia("(prefers-reduced-motion: reduce)").matches || !label.animate;
        if(hits<3){
          if(!still)label.animate([
            {transform:"none"},{transform:"rotate("+(-1.3*hits)+"deg)"},{transform:"none"}
          ],{duration:190,easing:"ease-out"});
          return;
        }
        this.peeled=true;
        label.disabled=true;label.setAttribute("aria-hidden","true");
        reveal();
        if(still){label.remove();return;}
        // The right edge comes loose first. Keep the writing pinned to the card.
        ink.animate([
          {clipPath:"inset(0 0 0 100%)"},{clipPath:"inset(0 0 0 0)"}
        ],{duration:300,easing:"ease-out"});
        const fall=label.animate([
          {transform:"none"},
          {transform:"rotate(10deg)",offset:.22},
          {transform:"translate(1%,40%) rotate(18deg)",offset:.4},
          {transform:"translate(7%,180%) rotate(27deg)",opacity:1,offset:.67},
          {transform:"translate(14%,520%) rotate(40deg)",opacity:0}
        ],{duration:810,easing:"ease-in",fill:"forwards"});
        fall.onfinish=()=>label.remove();
      });
      label.className="quote-sticker";caption.append(label);
    }
    catalog(){
      const tabs=document.createElement("nav");tabs.className="codex-tabs";tabs.setAttribute("aria-label",t("档案分栏"));
      groups.forEach(([name],i)=>{
        const b=button(name,()=>{this.group=i;this.item=0;this.teal=false;this.catalog();this.content.querySelectorAll(".codex-tabs button")[i].focus();});
        b.setAttribute("aria-pressed",String(i===this.group));tabs.append(b);
      });
      const entries=groups[this.group][1], [key,label,line,hint,pose=0]=entries[this.item];
      const list=document.createElement("div");list.className="codex-list";
      entries.forEach((entry,i)=>{
        const b=button(entry[1],()=>{this.item=i;this.catalog();this.content.querySelectorAll(".codex-list button")[i].focus();});
        b.setAttribute("aria-pressed",String(i===this.item));list.append(b);
      });
      const card=document.createElement("article");card.className="codex-card";
      const portrait=document.createElement("canvas");portrait.width=224;portrait.height=224;portrait.setAttribute("aria-label",t(label));
      const c=portrait.getContext("2d");c.imageSmoothingEnabled=false;
      const id=this.group===1 && this.teal?key+"Teal":key,img=Dario.images[id];
      if(img){
        const w=img.naturalWidth/Dario.art[id].frames,h=img.naturalHeight;
        const visible=Dario.art[id].edgeGrip?141:h, scale=Math.min(216/w,216/visible);
        c.drawImage(img,pose*w,0,w,visible,(224-w*scale)/2,(224-visible*scale)/2,w*scale,visible*scale);
      }
      const copy=document.createElement("div"),h=document.createElement("h3"),caption=document.createElement("p"),body=document.createElement("p");
      h.textContent=t(label);body.textContent=t(hint);
      if(key==="claudePortrait")this.sticker(caption,line);
      else caption.textContent=t(line);
      copy.append(h,caption,body);
      if(this.group===1){
        const swap=button("换装　"+(this.teal?"青蓝 T 恤":"白衬衫"),()=>{this.teal=!this.teal;this.catalog();this.content.querySelector(".outfit-swap").focus();});
        swap.className="outfit-swap";swap.setAttribute("aria-pressed",String(this.teal));copy.append(swap);
      }
      card.append(portrait,copy);this.content.replaceChildren(tabs,list,card);
    }
  }
  Dario.TitlePanel=TitlePanel;
})();
