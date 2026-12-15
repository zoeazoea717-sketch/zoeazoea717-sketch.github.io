(() => {
  "use strict";

  // Physical glass interiors measured on the approved 1440 × 810 plate.
  const panes = [
    {x:197, y:319, w:704, h:175, start:0, units:260},
    {x:912, y:319, w:332, h:175, start:260, units:122}
  ];
  function screenPoint(x,y){
    const px=x*3,py=y*3;
    const pane=panes.find(p=>px>=p.x && px<p.x+p.w && py>=p.y && py<p.y+p.h);
    if(!pane)return null;
    return {x:pane.start+(px-pane.x)*pane.units/pane.w,y:(py-pane.y)*72/pane.h};
  }
  Dario.titlePanes=panes;
  Dario.titleScreenPoint=screenPoint;
  const controls={open:[175,7,80,57],codex:[262,1,119,33],settings:[262,36,119,33]};
  const inside=(x,y,[l,t,w,h])=>x>=l && y>=t && x<l+w && y<t+h;
  const slots=Dario.rosterSlots=Array.from({length:4},(_,i)=>[260+52*i,212,49,37]);
  const clickable=Dario.titleClickable=id=>["open","settings","codex","prev","next"].includes(id) || /^role[1-4]$/.test(id);
  class TitleState {
    constructor(){
      this.slot=0;
      this.motion=true;
      this.warp=true;
      this.time=0;
      this.reset();
    }
    reset(){
      this.modal=null;
      this.launch=null;
      this.pointer=null;
      this.pan={x:0,y:0};
      this.hover=null;
      this.ripple=0;
      this.wavePoint=null;
      this.glitch=0;
    }
    offset(depth){
      return {x:Math.round(this.pan.x*depth),y:Math.round(this.pan.y*depth)};
    }
    hit(x,y){
      if(this.modal || this.launch!==null)return null;
      if(inside(x,y,[58,218,23,23]))return "prev";
      if(inside(x,y,[226,218,23,23]))return "next";
      for(let i=0;i<slots.length;i++)if(inside(x,y,slots[i]))return "role"+(i+1);
      const d=this.offset(5),screen=screenPoint(x-d.x,y-d.y);
      if(screen){
        for(const [name,box] of Object.entries(controls))if(inside(screen.x,screen.y,box))return name;
        return "screen";
      }
      const h=this.offset(4),hx=x-h.x,hy=y-h.y;
      if(hy<110 && (Math.abs(hx-240)<73 || ((hx-93)/74)**2+((hy-81)/51)**2<1 ||
          ((hx-387)/74)**2+((hy-81)/51)**2<1))return "hologram";
      return null;
    }
    point(point,audio){
      this.pointer=point;
      const next=point?this.hit(point.x,point.y):null;
      if(next!==this.hover && clickable(next))audio.play("menuHover");
      this.hover=next;
    }
    select(delta,audio){
      if(this.modal || this.launch!==null)return;
      const count=Dario.characters.all.length;
      this.slot=(this.slot+delta+count)%count;
      audio.play("menuStep");
    }
    activate(id,audio){
      if(this.modal || this.launch!==null)return;
      if(id==="prev" || id==="next")this.select(id==="prev"?-1:1,audio);
      if(id==="settings" || id==="codex"){this.modal=id;audio.play("menuStep");}
      if(/^role[1-4]$/.test(id))this.select(Number(id.slice(-1))-1-this.slot,audio);
      if(id==="open"){this.launch=0;audio.play("menuOpen");}
    }
    get selected(){return Dario.characters.all[this.slot];}
    update(dt,game){
      if(this.motion)this.time+=dt;
      const p=this.warp && !this.modal && this.launch===null ? this.pointer : null;
      const blend=1-Math.exp(-dt*13);
      this.pan.x+=((p?Dario.clamp((p.x-240)/240,-1,1):0)-this.pan.x)*blend;
      this.pan.y+=((p?Dario.clamp((p.y-135)/135,-1,1):0)-this.pan.y)*blend;
      this.point(this.pointer,game.audio);
      const overScreen=p && ["screen","settings","codex","open"].includes(this.hover);
      if(overScreen)this.wavePoint={...p};
      this.ripple+=((overScreen?1:0)-this.ripple)*blend;
      this.glitch+=((p && this.hover==="hologram"?1:0)-this.glitch)*blend;
      if(this.launch!==null){
        this.launch+=dt;
        if(this.launch>=.8 || game.reduced){
          const marketTime=this.time;
          this.reset();
          game.start(marketTime,this.selected);
        }
      }
    }
    get zoom(){
      const t=Dario.clamp(((this.launch??0)-.12)/.68,0,1);
      return t*t*(3-2*t);
    }
    get darioFrame(){return Math.floor(this.time*1.55)%4;}
    get windFrame(){return Math.floor(this.time*3.1)%4;}
  }
  Dario.titleControls=controls;
  Dario.TitleState=TitleState;
})();
