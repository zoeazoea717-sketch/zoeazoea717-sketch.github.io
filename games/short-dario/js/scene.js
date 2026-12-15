(() => {
  "use strict";

  // Larger values are closer. Occupants and cover share a camera plane.
  // Keep the original relative horizontal travel between desks (2.32px)
  // and the counter (2.60px), with the nearest plane inside 8px of overscan.
  const planes = { skyline: .10, room: .27, rearCover: .36, midCover: .65, front: .975 };
  function planeMatrix(z, camX, camY) {
    return {scale:1, shear:0, x:-camX*8*z, y:-camY*3.5*z};
  }
  function project(x, y, z, camX, camY) {
    const m = planeMatrix(z, camX, camY);
    return { x: m.x + x*m.scale + y*m.shear, y: m.y + y*m.scale };
  }

  const props = [];
  function pass(z, kind, lane) {
    props.push({ z, kind, lane });
  }
  // Anchor at the footprint. Height determines native-aspect width at draw time.
  function prop(z, plane, asset, x, foot, height, mirror = false) {
    props.push({ z, kind: "prop", plane, asset, x, foot, height, mirror });
  }

  pass(0, "sky");
  pass(.06, "units", "air");
  pass(.08, "units", "boss");
  pass(.20, "room");
  pass(.40, "units", "far");
  // Office v03: a continuous, low rear wall and a clear aisle on either side of the lectern.
  for (const x of [138.8, 341.2]) {
    prop(.43, "rearCover", "partitionFar", x, 160, 22.3);
  }
  prop(.44, "rearCover", "podiumCenter", 240, 162, 40);
  // The aisle runs in front of the lectern and behind the freestanding rack ends.
  pass(.445, "units", "mid");
  prop(.45, "rearCover", "serverFar", 92, 167, 52);
  prop(.45, "rearCover", "serverFar", 388, 167, 52, true);

  prop(.62, "midCover", "serverMid", 31, 176, 79);
  prop(.62, "midCover", "serverMid", 449, 176, 79, true);
  for (const x of [123, 357]) {
    prop(.64, "midCover", "partitionMid", x, 173, 28);
  }
  prop(.65, "midCover", "partitionMid", 70, 186, 34);
  prop(.65, "midCover", "partitionMid", 369, 186, 32);
  for (const mirror of [false,true]) {
    prop(.66, "midCover", "officeDesk", mirror ? 392 : 88, 193, 45, mirror);
    prop(.67, "midCover", "fileCabinet", mirror ? 451 : 29, 189, 44, mirror);
  }

  pass(.83, "units", "near");
  prop(.93, "front", "frontCounter", 240, 225.5, 42);
  // Only solid desks clip lower bodies; the central aisle exposes the full walking sprite.
  // Art outside the solid panel (end bevels and the contact shadow) is excluded.
  // Each ambush travels with its own prop and draws just behind its top surface.
  const hornPerches = [];
  function addPerches(group, asset, drawZ, positions, height, burial) {
    pass(drawZ, "perches", group);
    for (const [propX,x] of positions) {
      const owner = props.find(p => p.asset===asset && p.x===propX);
      const lip = owner.foot-owner.height;
      hornPerches.push({group, x, zone:"mid", plane:owner.plane, lip, bottom:lip+burial,
        height, width:height*128/176, owner});
    }
  }
  addPerches("rackFar","serverFar",.448,[[92,94],[388,386]],61,15);
  addPerches("rackMid","serverMid",.615,[[31,52],[449,428]],67,16);
  addPerches("deskBack","partitionMid",.637,[[123,145],[357,335]],73,17);
  addPerches("deskFront","partitionMid",.648,[[70,108],[369,372]],76,18);

  const panels = {
    partitionFar: { aspect:750/81, lane:"far" }, partitionMid: { aspect:535/154, lane:"mid" },
    frontCounter: { aspect:1610/127, lane:"near" },
    // For freestanding racks, close the opaque plinth above the floor. The original
    // artwork itself occludes the actors behind its stepped and sloping upper edges.
    serverFar: { aspect:320/294, lane:"far", plinth:14 },
    serverMid: { aspect:425/337, lane:"mid", plinth:14 }
  };
  function coverBandsFor(offset) {
    const coverBands = {};
    for (const lane of ["far", "mid", "near"]) {
      const rows = props.filter(p => panels[p.asset]?.lane === lane).map(p => {
        const panel = panels[p.asset], radius = p.height * panel.aspect / 2 - (panel.plinth ? 2 : 1);
        return { left:p.x-radius, right:p.x+radius, lip:p.foot-(panel.plinth ?? p.height-1)+offset(p) };
      }).filter(row=>Number.isFinite(row.lip));
      const edges = [...new Set(rows.flatMap(r => [r.left,r.right]))].sort((a,b) => a-b);
      coverBands[lane] = [];
      for (let i=1; i<edges.length; i++) {
        const left=edges[i-1], right=edges[i], middle=(left+right)/2;
        const lip=Math.min(...rows.filter(r => r.left<middle && middle<r.right).map(r => r.lip));
        if (!Number.isFinite(lip)) continue;
        const last = coverBands[lane][coverBands[lane].length-1];
        if (last && last.right === left && last.lip === lip) last.right = right;
        else coverBands[lane].push({ left, right, lip });
      }
    }
    return coverBands;
  }
  const coverBands=coverBandsFor(()=>0);
  // Use the same native-aspect silhouette envelope and draw order as the scene.
  const rackCover = {};
  for (const lane of ["far","mid","near"]) {
    const unitsZ = props.find(p => p.kind === "units" && p.lane === lane).z;
    rackCover[lane] = props.filter(p => p.z > unitsZ && panels[p.asset]?.plinth).map(p => {
      const half = p.height * panels[p.asset].aspect / 2;
      return {owner:p, plane:p.plane, left:p.x-half, right:p.x+half, top:p.foot-p.height, bottom:p.foot};
    });
  }
  // Glass interiors in room-plane coordinates; posts and ticker stay above the overlay.
  const windowPanes=[[35,50,55,93],[97,50,286,93],[390,50,55,93]];
  Object.assign(Dario, { windowPanes, scenePlanes: planes, project, planeMatrix, coverBandsFor, coverBands, rackCover, hornPerches,
    SCENE_PROPS: Object.freeze(props.sort((a,b) => a.z-b.z)) });
})();

