// NEON APEX — Open World Phase 1
// Original 3D free-roam prototype, designed for GitHub Pages static hosting.
let THREE = null, PBR = null, BODY = null, root, renderer, scene, camera, clock, raf = 0, resizeHandler;
let player, traffic = [], pedestrians = [], trafficSignals = [], buildings = [], mapCtx, held = Object.create(null), smoothSteer = 0, suspensionClock = 0;
let speed = 0, fuel = 100, rpm = 900, gear = 1, manual = false, firstPerson = false, headlights = false;
let weather = "clear", worldSeconds = 14 * 3600 + 15 * 60, paused = false, active = false;
let sunLight, hemiLight, rainPoints, rainVelocities, fogNoiseGroup, fogNoiseUniforms = [], facadeMaps = null, cityRoadMaterial = null, notifyTimer = 0, lastUi = 0;
const CITY = 840, ROAD_GAP = 100, ROAD_WIDTH = 18, WORLD_EDGE = 414, TRAFFIC_ROUTE = 3200;
const buildingBounds = [], gasStation = { x: 24, z: 28 }, garagePoint = { x: -34, z: 28 };
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
function rand(seed) { const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function announce(message) {
  const box = $("na-world-toast"); if (!box) return;
  box.textContent = message; box.classList.add("show");
  clearTimeout(notifyTimer); notifyTimer = setTimeout(() => box.classList.remove("show"), 2300);
}
function createUI() {
  root = document.createElement("section"); root.id = "na-openworld";
  root.innerHTML = `
    <div class="na-world-top"><div><b>NEON APEX</b><span> / FREE ROAM · NIGHT CITY</span></div>
      <div class="na-world-top-actions"><button id="na-world-camera">CAM: 3RD</button><button id="na-world-lights">LIGHTS: OFF</button><button id="na-world-exit" class="danger">SALIR ✕</button></div></div>
    <canvas id="na-world-view"></canvas>
    <div class="na-world-hud"><div class="na-world-speed"><strong id="na-world-speed">000</strong><small>KM/H</small><span id="na-world-gear">AT · 1</span></div>
      <div class="na-world-data"><div><label>RPM</label><b id="na-world-rpm">900</b></div><div><label>FUEL</label><b id="na-world-fuel">100%</b></div><div><label>TIME</label><b id="na-world-time">14:15</b></div></div></div>
    <div class="na-world-map"><canvas id="na-world-map" width="160" height="160"></canvas><span>NIGHT CITY · LIVE MAP</span></div>
    <div class="na-world-left"><label>WEATHER <select id="na-world-weather"><option value="clear">CLEAR</option><option value="rain">RAIN</option><option value="fog">FOG</option></select></label>
      <label>DRIVE <select id="na-world-transmission"><option value="auto">AUTOMATIC</option><option value="manual">MANUAL</option></select></label>
      <div class="na-world-hint">WASD / ARROWS · SPACE HANDBRAKE · C CAMERA · H LIGHTS · E INTERACT · R/F GEARS</div></div>
    <div class="na-world-bottom"><button id="na-world-left">◀</button><button id="na-world-brake">BRAKE</button><button id="na-world-gas" class="accelerate">ACCEL</button><button id="na-world-right">▶</button><button id="na-world-interact">E · USE</button></div>
    <div id="na-world-toast" class="na-world-toast"></div>
    <div id="na-world-pause" class="na-world-pause"><div><h2>PAUSED</h2><p>Tu ciudad te espera.</p><button id="na-world-resume">CONTINUAR</button><button id="na-world-exit2">VOLVER AL MENÚ</button></div></div>
  `;
  const style = document.createElement("style"); style.id = "na-openworld-style";
  style.textContent = `
    #na-openworld{position:fixed;inset:0;z-index:60;background:#030711;color:#effaff;font-family:Arial,sans-serif;overflow:hidden}
    #na-world-view{position:absolute;inset:0;width:100%;height:100%;display:block}
    .na-world-top{position:absolute;z-index:4;top:0;left:0;right:0;min-height:62px;padding:12px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;background:linear-gradient(180deg,#040814ed,#04081488,transparent)}
    .na-world-top b{font-size:20px;letter-spacing:3px;background:linear-gradient(90deg,#00e5ff,#7a7aff,#ff5abf);color:transparent;background-clip:text}
    .na-world-top span{font-size:9px;letter-spacing:2px;color:#a8bed6}
    .na-world-top-actions{display:flex;gap:7px;flex-wrap:wrap;justify-content:flex-end}
    #na-openworld button,#na-openworld select{border:1px solid #6b94c477;border-radius:4px;background:#071528dd;color:#eaf7ff;padding:9px 11px;font-size:10px;font-weight:800;letter-spacing:1px;cursor:pointer;backdrop-filter:blur(8px)}
    #na-openworld button:hover{border-color:#00e5ff;color:#00e5ff}#na-openworld button.danger{border-color:#ff5a9a88;color:#ffc6db}
    .na-world-hud{position:absolute;z-index:3;top:78px;left:18px;display:flex;gap:14px;align-items:flex-start}
    .na-world-speed,.na-world-data{background:#050d1cbb;border:1px solid #5b85bb55;backdrop-filter:blur(8px);padding:10px 13px;border-radius:5px}
    .na-world-speed strong{font-size:43px;line-height:1;color:#00e5ff;text-shadow:0 0 18px #00dfff66}.na-world-speed small{margin-left:5px;color:#bdcfe3;font-size:10px}
    .na-world-speed span{display:block;color:#ff73c7;font-size:9px;margin-top:5px;letter-spacing:1px}
    .na-world-data{display:flex;gap:15px}.na-world-data div{display:flex;flex-direction:column;gap:5px}
    .na-world-data label{font-size:8px;letter-spacing:2px;color:#91aac6}.na-world-data b{font-size:13px;color:#eaf7ff}
    .na-world-map{position:absolute;z-index:3;right:16px;top:78px;width:174px;padding:7px;background:#050d1cce;border:1px solid #9a6cff66;border-radius:6px;backdrop-filter:blur(8px)}
    .na-world-map canvas{width:160px;height:160px;display:block}.na-world-map span{display:block;text-align:center;color:#a8bdd8;font-size:8px;letter-spacing:2px;padding:5px}
    .na-world-left{position:absolute;z-index:3;left:18px;bottom:22px;display:flex;gap:9px;align-items:flex-end;flex-wrap:wrap;max-width:min(650px,70vw)}
    .na-world-left label{display:flex;flex-direction:column;gap:5px;color:#a9bfd9;font-size:8px;letter-spacing:2px}.na-world-left select{min-width:110px}
    .na-world-hint{width:100%;padding:8px 10px;background:#040b17ad;color:#a6bad2;font-size:8px;letter-spacing:1px;border-left:2px solid #00e5ff88}
    .na-world-bottom{position:absolute;z-index:4;right:18px;bottom:22px;display:flex;gap:7px;align-items:center}.na-world-bottom button{min-width:54px;min-height:49px}
    .na-world-bottom button.accelerate{border-color:#a6ff4d;color:#d4ff9d;background:#17301ecc}
    .na-world-toast{position:absolute;z-index:8;left:50%;top:23%;transform:translate(-50%,-10px);opacity:0;pointer-events:none;background:#071a2aee;border:1px solid #00e5ff;padding:11px 18px;border-radius:5px;color:#eaffff;font-size:12px;letter-spacing:1px;transition:opacity .2s,transform .2s;max-width:90vw;text-align:center}
    .na-world-toast.show{opacity:1;transform:translate(-50%,0)}
    .na-world-pause{position:absolute;z-index:10;inset:0;display:none;place-items:center;background:#02050bd9;backdrop-filter:blur(9px)}.na-world-pause.show{display:grid}
    .na-world-pause>div{width:min(360px,90vw);padding:28px;background:#0b1528;border:1px solid #9a6cff;text-align:center;box-shadow:0 0 40px #795cff33}
    .na-world-pause h2{font-size:38px;letter-spacing:4px;margin:0;color:#00e5ff}.na-world-pause p{color:#a6bad0}.na-world-pause button{display:block;width:100%;margin-top:9px}
    @media(max-width:700px){
      .na-world-top{padding:9px 10px;align-items:flex-start}.na-world-top b{font-size:16px}.na-world-top span{display:none}.na-world-top-actions{gap:4px}.na-world-top-actions button{padding:8px 7px!important;font-size:8px!important}
      .na-world-hud{top:68px;left:9px;gap:6px;flex-direction:column}.na-world-speed,.na-world-data{padding:7px 9px}.na-world-speed strong{font-size:31px}.na-world-data{gap:10px}.na-world-data b{font-size:11px}
      .na-world-map{top:68px;right:8px;width:112px;padding:4px}.na-world-map canvas{width:104px;height:104px}.na-world-map span{font-size:6px}
      .na-world-left{left:9px;bottom:86px;max-width:53vw;gap:5px}.na-world-left select{min-width:92px;padding:7px!important;font-size:8px!important}.na-world-hint{font-size:7px;line-height:1.4}
      .na-world-bottom{left:8px;right:8px;bottom:12px;justify-content:space-between;gap:4px}.na-world-bottom button{min-width:0;flex:1;min-height:54px;padding:8px 3px!important;font-size:9px!important}
    }
    @media(max-height:500px){.na-world-map{display:none}.na-world-hud{top:60px}.na-world-left{bottom:12px;max-width:48vw}.na-world-bottom{bottom:12px;right:10px;left:auto;width:48vw}.na-world-hint{display:none}}
  `;
  document.getElementById("na-openworld-style")?.remove(); document.head.appendChild(style); document.body.appendChild(root);
  mapCtx = $("na-world-map").getContext("2d");
  $("na-world-exit").onclick = () => window.NAConfirm ? window.NAConfirm("Volverás al menú principal. La sesión de conducción libre terminará.", close, "¿SALIR DEL MUNDO ABIERTO?") : close();
  $("na-world-exit2").onclick = () => window.NAConfirm ? window.NAConfirm("Volverás al menú principal. La sesión de conducción libre terminará.", close, "¿SALIR DEL MUNDO ABIERTO?") : close();
  $("na-world-resume").onclick = () => { paused = false; window.NAAudio?.startMusic();window.NAAudio?.startEngine();$("na-world-pause").classList.remove("show"); };
  $("na-world-camera").onclick = toggleCamera; $("na-world-lights").onclick = toggleLights;
  $("na-world-weather").onchange = e => setWeather(e.target.value);
  $("na-world-transmission").onchange = e => { manual = e.target.value === "manual"; gear = 1; announce(manual ? "CAJA MANUAL · R/F PARA CAMBIAR" : "CAMBIO AUTOMÁTICO"); };
  $("na-world-interact").onclick = interact;
  bindHold("na-world-gas", "gas"); bindHold("na-world-brake", "brake");
  bindHold("na-world-left", "left"); bindHold("na-world-right", "right");
}
function bindHold(id, key) {
  const el = $(id);
  el.onpointerdown = e => { e.preventDefault(); held[key] = true; };
  el.onpointerup = el.onpointerleave = el.onpointercancel = () => held[key] = false;
}
function toggleCamera() { firstPerson = !firstPerson; $("na-world-camera").textContent = firstPerson ? "CAM: 1ST" : "CAM: 3RD"; announce(firstPerson ? "CÁMARA INTERIOR" : "CÁMARA EXTERIOR"); }
function toggleLights() {
  headlights = !headlights; $("na-world-lights").textContent = headlights ? "LIGHTS: ON" : "LIGHTS: OFF";
  if (player?.userData.lamps) player.userData.lamps.forEach(l => l.intensity = headlights ? 3.2 : 0);
}
function createProceduralFog() {
  fogNoiseGroup = new THREE.Group();
  fogNoiseUniforms = [];
  const geometry = new THREE.PlaneGeometry(1, 1);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTint: { value: new THREE.Color(0x9eacc2) },
      uOpacity: { value: 0.19 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uTint;
      uniform float uOpacity;
      vec2 hash22(vec2 p) {
        p = vec2(dot(p, vec2(127.1,311.7)), dot(p, vec2(269.5,183.3)));
        return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f*f*(3.0-2.0*f);
        return mix(mix(dot(hash22(i), f), dot(hash22(i+vec2(1.0,0.0)), f-vec2(1.0,0.0)), u.x),
                   mix(dot(hash22(i+vec2(0.0,1.0)), f-vec2(0.0,1.0)), dot(hash22(i+vec2(1.0,1.0)), f-vec2(1.0,1.0)), u.x), u.y) * 0.5 + 0.5;
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.55;
        for (int i=0; i<4; i++) { v += a * noise(p); p = p*2.03 + 17.1; a *= 0.5; }
        return v;
      }
      void main() {
        vec2 p = (vUv - 0.5) * vec2(3.2, 1.45);
        float edge = 1.0 - smoothstep(0.20, 0.72, length((vUv-0.5)*vec2(1.0,1.55)));
        float n = fbm(p*3.1 + vec2(uTime*0.018, -uTime*0.009));
        float wisps = smoothstep(0.34, 0.76, n + 0.12*sin(p.x*4.0 + uTime*0.025));
        float alpha = edge * wisps * uOpacity;
        gl_FragColor = vec4(uTint, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  for (let i=0; i<22; i++) {
    const cloud = new THREE.Mesh(geometry, material.clone());
    const angle = rand(i+810)*Math.PI*2;
    const distance = 28 + rand(i+830)*155;
    cloud.userData.offset = new THREE.Vector3(Math.cos(angle)*distance, 2+rand(i+850)*13, Math.sin(angle)*distance);
    cloud.scale.set(48+rand(i+870)*85, 16+rand(i+890)*24, 1);
    cloud.rotation.z = (rand(i+910)-0.5)*0.22;
    cloud.renderOrder = 2;
    fogNoiseGroup.add(cloud);
    fogNoiseUniforms.push(cloud.material.uniforms);
  }
  fogNoiseGroup.visible = weather === "fog";
  scene.add(fogNoiseGroup);
}
function updateProceduralFog(time) {
  if (!fogNoiseGroup || !player) return;
  fogNoiseGroup.visible = weather === "fog";
  if (!fogNoiseGroup.visible) return;
  fogNoiseUniforms.forEach(u => { u.uTime.value = time * 0.001; });
  fogNoiseGroup.children.forEach(cloud => {
    cloud.position.copy(player.position).add(cloud.userData.offset);
    cloud.quaternion.copy(camera.quaternion);
  });
}
function setWeather(mode) {
  weather = mode; if (!scene) return;
  if (mode === "fog") { scene.fog = new THREE.FogExp2(0x8996b0, .0034); rainPoints.visible = false; if (fogNoiseGroup) fogNoiseGroup.visible = true; }
  else if (mode === "rain") { scene.fog = new THREE.FogExp2(0x111d2a, .0022); rainPoints.visible = true; if (fogNoiseGroup) fogNoiseGroup.visible = false; }
  else { scene.fog = new THREE.FogExp2(0x07101d, .00165); rainPoints.visible = false; if (fogNoiseGroup) fogNoiseGroup.visible = false; }
  if(cityRoadMaterial){
    const wet=mode==="rain";
    cityRoadMaterial.roughness=wet?.3:.94;
    cityRoadMaterial.metalness=wet?.18:.01;
    cityRoadMaterial.clearcoat=wet?.82:.12;
    cityRoadMaterial.clearcoatRoughness=wet?.08:.48;
  }
  announce(mode === "rain" ? "LLUVIA ACTIVADA" : mode === "fog" ? "NIEBLA ACTIVADA" : "CIELO DESPEJADO");
}
function material(color, roughness = .8, metalness = .08, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }); }
function addBox(parent, x, y, z, w, h, d, mat, cast = true, receive = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = receive; parent.add(mesh); return mesh;
}
function makeFacadeMaps(){
  if(facadeMaps)return facadeMaps;
  const makeCanvas=()=>{const canvas=document.createElement("canvas");canvas.width=256;canvas.height=256;return canvas;};
  const colorCanvas=makeCanvas(),normalCanvas=makeCanvas(),roughCanvas=makeCanvas();
  const colorCtx=colorCanvas.getContext("2d"),normalCtx=normalCanvas.getContext("2d"),roughCtx=roughCanvas.getContext("2d");
  colorCtx.fillStyle="#a99b88";colorCtx.fillRect(0,0,256,256);
  normalCtx.fillStyle="rgb(128,128,255)";normalCtx.fillRect(0,0,256,256);
  roughCtx.fillStyle="rgb(218,218,218)";roughCtx.fillRect(0,0,256,256);
  const cell=32;
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){
    const seed=row*37+col*71+17,v=rand(seed),x=col*cell,y=row*cell;
    const shade=Math.round(185+v*52);
    colorCtx.fillStyle="rgb("+shade+","+Math.round(shade*.94)+","+Math.round(shade*.84)+")";
    colorCtx.fillRect(x+1,y+1,cell-2,cell-2);
    colorCtx.fillStyle="rgba(255,255,255,.07)";colorCtx.fillRect(x+2,y+2,cell-4,2);
    colorCtx.fillStyle="rgba(40,34,27,.09)";colorCtx.fillRect(x+1,y+cell-3,cell-2,2);
    normalCtx.fillStyle="rgb(128,128,244)";normalCtx.fillRect(x,y,cell,1);normalCtx.fillRect(x,y,1,cell);
    roughCtx.fillStyle="rgb("+Math.round(198+v*42)+","+Math.round(198+v*42)+","+Math.round(198+v*42)+")";
    roughCtx.fillRect(x+1,y+1,cell-2,cell-2);
  }
  for(let i=0;i<380;i++){
    const x=rand(i+821)*256,y=rand(i+911)*256,r=.3+rand(i+1001)*1.1;
    colorCtx.fillStyle=i%2?"rgba(45,39,32,.08)":"rgba(255,255,255,.08)";
    colorCtx.beginPath();colorCtx.arc(x,y,r,0,Math.PI*2);colorCtx.fill();
  }
  const texture=(canvas,colorSpace=false)=>{
    const map=new THREE.CanvasTexture(canvas);
    map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(2.5,2.5);
    map.anisotropy=Math.min(8,renderer?.capabilities?.getMaxAnisotropy?.()||4);
    map.userData.sharedPbr=true;
    if(colorSpace)map.colorSpace=THREE.SRGBColorSpace;
    return map;
  };
  facadeMaps={map:texture(colorCanvas,true),normalMap:texture(normalCanvas),roughnessMap:texture(roughCanvas)};
  return facadeMaps;
}
function makeRoad(x, z, width, length, alongX, mat) {
  const xSize=alongX?length:width,zSize=alongX?width:length;
  const geometry=new THREE.PlaneGeometry(xSize,zSize),uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*xSize/12,uv.getY(i)*zSize/12);
  uv.needsUpdate=true;
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, .025, z); mesh.receiveShadow = true; scene.add(mesh);
}
function createBuilding(x, z, w, d, h, seed) {
  const group = new THREE.Group();
  const palette = [0x8999a2,0xa49b8b,0x7f9797,0x9c8b96,0x879d98,0xa4a8a6,0xa18470,0x7f9bb0];
  const facade=makeFacadeMaps();
  const bodyMat = new THREE.MeshPhysicalMaterial({color:palette[Math.floor(rand(seed) * palette.length)],map:facade.map,normalMap:facade.normalMap,roughnessMap:facade.roughnessMap,normalScale:new THREE.Vector2(.24,.24),roughness:.68,metalness:.08,clearcoat:.18,clearcoatRoughness:.48});
  const stone=new THREE.MeshStandardMaterial({color:0xb2a28a,map:facade.map,normalMap:facade.normalMap,roughnessMap:facade.roughnessMap,normalScale:new THREE.Vector2(.18,.18),roughness:.86,metalness:.025}), trimColors=[0x2d9d9a,0x337cca,0xd18c42,0x9b5cff,0xc45c67];
  const neon=trimColors[Math.floor(rand(seed+12)*trimColors.length)];
  const trim=new THREE.MeshStandardMaterial({color:neon,roughness:.42,metalness:.16,emissive:neon,emissiveIntensity:.22});
  const darkGlass=new THREE.MeshPhysicalMaterial({color:0x14283a,roughness:.17,metalness:.32,transparent:true,opacity:.78,clearcoat:1});
  addBox(group,0,h/2,0,w,h,d,bodyMat);
  addBox(group,0,.38,0,w+.8,.76,d+.8,stone);
  addBox(group,0,h+.22,0,w+1.3,.45,d+1.3,material(0x172338,.72,.24));
  addBox(group,0,h*.64,d/2+.04,w*.82,.18,.1,trim,false,false);
  addBox(group,0,h*.64,-d/2-.04,w*.82,.18,.1,trim,false,false);
  addBox(group,0,3.65,d/2+.12,w*.86,.28,.16,trim,false,false);
  addBox(group,-w*.47,h*.51,d/2+.11,.22,h*.88,.2,stone);
  addBox(group,w*.47,h*.51,d/2+.11,.22,h*.88,.2,stone);
  addBox(group,0,h+.7,0,.24,.55,.24,material(0x26374a,.38,.7),false,false);

  // Repeated facade panels are instanced so extra architecture does not explode draw calls.
  const shopWidth=w*.78/3, facadeDummy=new THREE.Object3D();
  const shopPanels=new THREE.InstancedMesh(new THREE.BoxGeometry(shopWidth*.86,2.55,.12),darkGlass,3);
  let panelIndex=0;
  for(let i=-1;i<=1;i++){
    facadeDummy.position.set(i*shopWidth,2.05,d/2+.13);facadeDummy.rotation.set(0,0,0);facadeDummy.updateMatrix();
    shopPanels.setMatrixAt(panelIndex++,facadeDummy.matrix);
  }
  shopPanels.instanceMatrix.needsUpdate=true;shopPanels.receiveShadow=false;group.add(shopPanels);
  const shopFrames=new THREE.InstancedMesh(new THREE.BoxGeometry(.11,2.82,.14),stone,4);
  panelIndex=0;
  for(let i=-2;i<=1;i++){
    facadeDummy.position.set((i+.5)*shopWidth,2.05,d/2+.205);facadeDummy.updateMatrix();
    shopFrames.setMatrixAt(panelIndex++,facadeDummy.matrix);
  }
  shopFrames.instanceMatrix.needsUpdate=true;group.add(shopFrames);
  addBox(group,0,3.48,d/2+.23,w*.88,.24,.55,material(0x26354a,.42,.3),false,false);
  addBox(group,0,3.72,d/2+.24,w*.88,.07,.58,trim,false,false);
  addBox(group,0,1.05,d/2+.22,1.25,2.1,.18,darkGlass,false,false);

  const win = new THREE.MeshStandardMaterial({color:0x142945,emissive:0x264f70,emissiveIntensity:.22,roughness:.28,metalness:.22});
  const rows=Math.min(7,Math.floor(h/10)), maxWindows=Math.max(1,rows*3);
  const windowInstances=new THREE.InstancedMesh(new THREE.BoxGeometry(w*.14,2.7,.08),win,maxWindows);
  const sillInstances=new THREE.InstancedMesh(new THREE.BoxGeometry(w*.14+.2,.12,.16),stone,maxWindows);
  let windowCount=0,sillCount=0;
  for(let row=0;row<rows;row++) for(let col=-1;col<=1;col++){
    if(rand(seed+row*9+col*4)<.2) continue;
    const wx=col*w*.28,wy=5+row*8;
    facadeDummy.position.set(wx,wy,d/2+.052);facadeDummy.rotation.set(0,0,0);facadeDummy.updateMatrix();
    windowInstances.setMatrixAt(windowCount++,facadeDummy.matrix);
    facadeDummy.position.set(wx,wy-1.42,d/2+.105);facadeDummy.updateMatrix();
    sillInstances.setMatrixAt(sillCount++,facadeDummy.matrix);
    if(rand(seed+row*23+col*7)>.9){
      addBox(group,wx,wy+1.5,d/2+.16,w*.19,.12,.42,material(0x202c3b,.48,.52),false,false);
      addBox(group,wx,wy+.65,d/2+.29,w*.2,.08,.08,trim,false,false);
    }
  }
  windowInstances.count=windowCount;sillInstances.count=sillCount;
  windowInstances.instanceMatrix.needsUpdate=true;sillInstances.instanceMatrix.needsUpdate=true;
  windowInstances.receiveShadow=false;group.add(windowInstances,sillInstances);
  // Slim facade pilasters, a roof parapet and a small rooftop utility housing.
  for(const side of [-1,1]){
    addBox(group,side*w*.49,h*.51,0,.18,h*.94,.22,stone,false,false);
    addBox(group,side*w*.49,h+.28,0,.34,.16,d+.5,trim,false,false);
  }
  addBox(group,0,h+.62,0,w*.45,.45,d*.38,material(0x243347,.7,.16),false,false);
  scene.add(group); group.position.set(x,0,z);
  buildingBounds.push({x,z,w:w+3,d:d+3}); buildings.push(group);
}
function createStreetLight(x,z,flip=1) {
  const g=new THREE.Group(), pole=material(0x202d42,.5,.65);
  addBox(g,0,5,0,.35,10,.35,pole,false,false); addBox(g,.9*flip,9.7,0,2.1,.22,.25,pole,false,false);
  const glow=new THREE.MeshStandardMaterial({color:0x8beeff,emissive:0x00cfff,emissiveIntensity:2.2});
  const bulb=new THREE.Mesh(new THREE.BoxGeometry(1.8,.16,.55),glow); bulb.position.set(1.7*flip,9.6,0); g.add(bulb);
  scene.add(g); g.position.set(x,0,z);
}
function makeLabel(text,color) {
  const canvas=document.createElement("canvas"); canvas.width=512; canvas.height=128;
  const c=canvas.getContext("2d"); c.fillStyle="#071426";c.fillRect(0,0,512,128);
  c.strokeStyle="#"+color.toString(16).padStart(6,"0");c.lineWidth=6;c.strokeRect(4,4,504,120);
  c.font="bold 48px Arial";c.textAlign="center";c.textBaseline="middle";c.fillStyle="#fff";c.fillText(text,256,64);
  const texture=new THREE.CanvasTexture(canvas), sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true}));
  sprite.scale.set(18,4.5,1); return sprite;
}
function createService(x,z,kind) {
  const g=new THREE.Group(), color=kind==="gas"?0xffc34d:0xa56bff;
  addBox(g,0,2.1,0,20,4.2,12,material(kind==="gas"?0x14283a:0x171b35));
  addBox(g,0,4.45,0,22,.5,14,material(0x101827,.5,.45));
  const sign=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.8});
  addBox(g,0,5.2,-5.8,8,.65,.12,sign,false,false);
  if(kind==="gas") for(const xOff of [-7,7]){addBox(g,xOff,.9,8,2.4,1.8,1.5,material(0x252e43),false,false);addBox(g,xOff,1.85,8,1.3,.18,.8,sign,false,false);}
  scene.add(g);g.position.set(x,0,z);
  const label=makeLabel(kind==="gas"?"NOVA FUEL":"APEX GARAGE",color);label.position.set(x,9,z);scene.add(label);
  buildingBounds.push({x,z,w:24,d:16});
}
function createCar(color, trafficCar=false, trafficVariant=0) {
  const g=new THREE.Group();
  const paint=new THREE.MeshPhysicalMaterial({color,roughness:.19,metalness:.6,clearcoat:1,clearcoatRoughness:.075,emissive:color,emissiveIntensity:.018});
  const dark=material(0x101827,.58,.24), trim=material(trafficCar?0x8795a7:0x9deaff,.24,.72);
  const wheelMat=material(0x080b12,.99,.005), rimMat=new THREE.MeshPhysicalMaterial({
    color:localStorage.getItem("na-wheelStyle")==="neon"?0x58eaff:(trafficCar?0xa9b8cb:0x9deaff),
    roughness:.13,metalness:.94,clearcoat:.6,clearcoatRoughness:.09
  });
  const wheelMatMaps=wheelMat;
  const wheels=[];
  function addWheelSet(width,length,radius,wheelbase,detailed=true){
    for(const side of [-1,1]) for(const front of [true,false]){
      const z=front?wheelbase:-wheelbase;
      const wg=new THREE.Group();
      wg.position.set(side*width*.58,radius,z);wg.userData.front=front;g.add(wg);
      const tire=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,.36,28),wheelMat);
      tire.rotation.z=Math.PI/2;wg.add(tire);
      const rim=new THREE.Mesh(new THREE.CylinderGeometry(radius*.55,radius*.55,.385,24),rimMat);
      rim.rotation.z=Math.PI/2;wg.add(rim);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(radius*.22,radius*.22,.4,16),trim);
      hub.rotation.z=Math.PI/2;wg.add(hub);
      if(detailed){
        const lip=new THREE.Mesh(new THREE.TorusGeometry(radius*.49,.02,7,28),rimMat);
        lip.rotation.y=Math.PI/2;lip.position.x=side*.19;wg.add(lip);
        const spokeGeo=new THREE.CylinderGeometry(.022,.03,radius*.48,8);
        for(let n=0;n<5;n++){
          const a=n*Math.PI*2/5,spoke=new THREE.Mesh(spokeGeo,rimMat);
          spoke.position.set(side*.19,Math.cos(a)*radius*.24,Math.sin(a)*radius*.24);
          spoke.rotation.x=a;wg.add(spoke);
        }
      }
      wheels.push(wg);
    }
  }

  if(!trafficCar){
    const selected=Math.max(0,Math.min(11,Number(localStorage.getItem("na-car")||0)));
    const size=BODY.getKartBodySize(selected);
    const trims=[0xfff36a,0xffd15c,0xffdf55,0x6cf8ff,0x63dfff,0xffd45e,0x76fff0,0x3e7d42,0xfff36a,0x8d5cff,0x5dfff1,0x00e5ff];
    trim.color.setHex(trims[selected]);
    const bodyGroup=BODY.createKartBody(THREE,{
      width:size.width,length:size.length,index:selected,wheelRadius:.53,wheelBase:size.length*.34,
      bodyMat:paint,accentMat:trim,darkMat:dark,
      lampMat:material(0xeaffff,.18,.12,{emissive:0x9ceeff,emissiveIntensity:2}),
      rearLampMat:material(0xff426a,.22,.06,{emissive:0xff174b,emissiveIntensity:1.55})
    });
    const pattern=localStorage.getItem("na-kartPattern")||"stripe";
    if(pattern==="classic")bodyGroup.userData.rearWing.visible=false;
    if(pattern==="wing")bodyGroup.userData.rearWing.scale.x=1.16;
    g.add(bodyGroup);

    const seatMat=new THREE.MeshPhysicalMaterial({color:0x121a2a,roughness:.86,metalness:.025,clearcoat:.08,clearcoatRoughness:.72});
    const seat=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.42,4,9),seatMat);seat.position.set(0,.98,-.25);seat.scale.set(1,.8,1.08);g.add(seat);
    const seatBack=new THREE.Mesh(new THREE.CapsuleGeometry(.3,.4,4,9),seatMat);seatBack.position.set(0,1.14,-.5);seatBack.scale.set(1,.84,.48);g.add(seatBack);
    const suitColors=[0x00b8dc,0xff5d9c,0x483eaa,0x218b50,0xf18a32,0xe9f3ff,0x9b542b,0x33394d];
    const helmetColors=[0xffdf54,0x8d5bff,0x53e7ff,0xffd35d,0x34445e,0xff66bd,0x79d85e,0xffe45e];
    const pilotIndex=Math.max(0,Math.min(7,Number(localStorage.getItem("na-pilot")||0)));
    const suitMat=material(suitColors[pilotIndex],.64,.08);
    const torso=new THREE.Mesh(new THREE.SphereGeometry(.43,20,16),suitMat);
    torso.scale.set(.9,1.22,.78);torso.position.set(0,1.37,-.25);g.add(torso);
    const helmet=new THREE.Mesh(new THREE.SphereGeometry(.38,20,16),new THREE.MeshPhysicalMaterial({color:helmetColors[pilotIndex],roughness:.2,metalness:.3,clearcoat:1}));
    helmet.position.set(0,1.91,-.28);g.add(helmet);
    const visor=new THREE.Mesh(new THREE.SphereGeometry(.3,18,12),new THREE.MeshPhysicalMaterial({color:0x5deaff,roughness:.12,metalness:.48,transparent:true,opacity:.76,clearcoat:1}));
    visor.scale.set(1,.42,.3);visor.position.set(0,1.88,.04);g.add(visor);
    const steeringWheel=new THREE.Mesh(new THREE.TorusGeometry(.24,.045,8,24),new THREE.MeshPhysicalMaterial({color:0xbdeeff,roughness:.14,metalness:.92,clearcoat:.45}));
    steeringWheel.position.set(0,1.17,.48);steeringWheel.rotation.x=.72;g.add(steeringWheel);
    addWheelSet(size.width,size.length,.53,size.length*.34);
    const lamps=[];
    for(const x of [-.68,.68]){
      const lamp=new THREE.SpotLight(0x9ceeff,0,48,Math.PI/7,.45,1.2);
      lamp.position.set(x,.92,1.55);lamp.target.position.set(x,.1,24);g.add(lamp,lamp.target);lamps.push(lamp);
    }
    const decal=localStorage.getItem("na-decal-color")||0x00e5ff;
    if(pattern==="stripe") {
      const decalMat=material(decal,.28,.65,{emissive:decal,emissiveIntensity:.22});
      for(const side of [-1,1]){
        const curve=new THREE.CatmullRomCurve3([
          new THREE.Vector3(side*size.width*.11,.79,-size.length*.12),
          new THREE.Vector3(side*size.width*.14,.81,size.length*.12),
          new THREE.Vector3(side*size.width*.18,.77,size.length*.4)
        ]);
        const stripe=new THREE.Mesh(new THREE.TubeGeometry(curve,16,.018,5,false),decalMat);g.add(stripe);
      }
    }
    g.userData={wheels,lamps,paint:color,trafficCar:false,steeringWheel,pilotIndex,selectedKart:selected,seatMat,wheelMat:wheelMatMaps,bodyGroup,bodyMat:paint};
    scene.add(g);return g;
  }

  // Compact SUVs, city hatchbacks and robust crossovers form varied autonomous traffic.
  const trafficProfiles=[
    {w:2.28,l:4.05,h:.48,idx:1},{w:2.18,l:3.72,h:.42,idx:6},
    {w:2.35,l:4.25,h:.58,idx:7},{w:2.12,l:3.85,h:.4,idx:4},
    {w:2.38,l:4.35,h:.62,idx:10},{w:2.2,l:3.95,h:.47,idx:9}
  ];
  const profile=trafficProfiles[trafficVariant%trafficProfiles.length];
  const bodyGroup=BODY.createKartBody(THREE,{
    width:profile.w,length:profile.l,index:profile.idx,wheelRadius:.5,wheelBase:profile.l*.33,detailLevel:"traffic",
    bodyMat:paint,accentMat:trim,darkMat:dark,
    lampMat:material(0xf4fbff,.18,.1,{emissive:0x9ceeff,emissiveIntensity:1.8}),
    rearLampMat:material(0xff426a,.22,.05,{emissive:0xff174b,emissiveIntensity:1.45})
  });
  bodyGroup.userData.rearWing.visible=false;g.add(bodyGroup);
  const glass=new THREE.MeshPhysicalMaterial({color:0x64b9d1,metalness:.28,roughness:.12,transparent:true,opacity:.68,clearcoat:1,clearcoatRoughness:.05});
  const cabin=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),glass);
  cabin.scale.set(profile.w*.38,profile.h,profile.l*.255);cabin.position.set(0,.99,-profile.l*.025);cabin.castShadow=false;g.add(cabin);
  const roof=new THREE.Mesh(new THREE.SphereGeometry(1,18,12),paint);
  roof.scale.set(profile.w*.31,.11,profile.l*.19);roof.position.set(0,1.39,-profile.l*.035);g.add(roof);
  const frameMat=material(0x182535,.4,.55);
  for(const side of [-1,1]){
    const pillar1=new THREE.CatmullRomCurve3([
      new THREE.Vector3(side*profile.w*.32,.75,profile.l*.19),
      new THREE.Vector3(side*profile.w*.31,1.28,profile.l*.08),
      new THREE.Vector3(side*profile.w*.29,1.43,-profile.l*.17)
    ]);
    const pillar2=new THREE.CatmullRomCurve3([
      new THREE.Vector3(side*profile.w*.29,1.43,-profile.l*.17),
      new THREE.Vector3(side*profile.w*.31,1.27,-profile.l*.27),
      new THREE.Vector3(side*profile.w*.34,.77,-profile.l*.35)
    ]);
    for(const curve of [pillar1,pillar2]){
      const bar=new THREE.Mesh(new THREE.TubeGeometry(curve,12,.035,6,false),frameMat);g.add(bar);
    }
  }
  addWheelSet(profile.w,profile.l,.5,profile.l*.33,false);
  const lamps=[];
  for(const x of [-profile.w*.31,profile.w*.31]){
    const light=new THREE.SpotLight(0xbdeeff,0,75,Math.PI/7,.4,1.2);
    light.position.set(x,1.02,profile.l*.48);light.target.position.set(x,.1,25);g.add(light,light.target);lamps.push(light);
  }
  const steeringWheel=new THREE.Mesh(new THREE.TorusGeometry(.3,.05,8,20),dark);
  steeringWheel.position.set(0,1.24,profile.l*.13);g.add(steeringWheel);
  g.userData={wheels,lamps,paint:color,trafficCar:true,steeringWheel,bodyGroup,bodyMat:paint};
  scene.add(g);return g;
}
function createRain(){
  const count=850,positions=new Float32Array(count*3);rainVelocities=new Float32Array(count);
  for(let i=0;i<count;i++){positions[i*3]=(rand(i+8)-.5)*180;positions[i*3+1]=rand(i+18)*70+5;positions[i*3+2]=(rand(i+28)-.5)*180;rainVelocities[i]=45+rand(i+38)*45;}
  const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(positions,3));
  rainPoints=new THREE.Points(geo,new THREE.PointsMaterial({color:0xb9e8ff,size:.16,transparent:true,opacity:.62,depthWrite:false}));
  rainPoints.visible=false;scene.add(rainPoints);
}
function ringPoint(progress,lane=0){
  const s=((progress%TRAFFIC_ROUTE)+TRAFFIC_ROUTE)%TRAFFIC_ROUTE,side=800,leg=Math.floor(s/side),t=(s%side)/side,v=lerp(-400,400,t);
  if(leg===0)return{x:v,z:-400+lane,yaw:Math.PI/2};
  if(leg===1)return{x:400-lane,z:v,yaw:0};
  if(leg===2)return{x:-v,z:400-lane,yaw:-Math.PI/2};
  return{x:-400+lane,z:-v,yaw:Math.PI};
}
function buildSidewalksAndCrosswalks(){
  const sidewalkMat=material(0x858b8e,.94,.015), curbMat=material(0xb0a38f,.82,.04);
  for(let i=-4;i<=4;i++){
    const p=i*ROAD_GAP;
    for(const side of [-1,1]){
      makeRoad(p+side*11.5,0,4.6,CITY,false,sidewalkMat);
      makeRoad(0,p+side*11.5,4.6,CITY,true,sidewalkMat);
      addBox(scene,p+side*9.18,.12,0,.32,.18,CITY,curbMat,false,false);
      addBox(scene,0,.12,p+side*9.18,CITY,.18,.32,curbMat,false,false);
    }
  }
  const stripeCount=9*9*4*7;
  const stripeGeo=new THREE.BoxGeometry(ROAD_WIDTH-2,.045,.48);
  const stripeMat=new THREE.MeshStandardMaterial({color:0xe9eceb,roughness:.88,metalness:.02});
  const stripes=new THREE.InstancedMesh(stripeGeo,stripeMat,stripeCount);
  const dummy=new THREE.Object3D();let index=0;
  for(let ix=-4;ix<=4;ix++) for(let iz=-4;iz<=4;iz++){
    const x=ix*ROAD_GAP,z=iz*ROAD_GAP;
    for(const side of [-1,1]) for(let n=0;n<7;n++){
      dummy.position.set(x,.075,z+side*12+(n-3)*.95);
      dummy.rotation.set(0,0,0);dummy.updateMatrix();stripes.setMatrixAt(index++,dummy.matrix);
      dummy.position.set(x+side*12+(n-3)*.95,.075,z);
      dummy.rotation.y=Math.PI/2;dummy.updateMatrix();stripes.setMatrixAt(index++,dummy.matrix);
    }
  }
  stripes.count=index;stripes.instanceMatrix.needsUpdate=true;scene.add(stripes);
}
function createTrafficSignal(x,z,yaw=0){
  const g=new THREE.Group(),pole=material(0x263343,.55,.58),housing=material(0x111a26,.48,.4);
  const red=material(0xff455e,.26,.12,{emissive:0xff1738,emissiveIntensity:.05});
  const amber=material(0xffc44e,.28,.1,{emissive:0xffa51b,emissiveIntensity:.05});
  const green=material(0x55e58d,.3,.08,{emissive:0x18b95b,emissiveIntensity:.05});
  addBox(g,0,3.2,0,.16,6.4,.16,pole,false,false);
  addBox(g,0,5.25,.04,.48,1.28,.42,housing,false,false);
  const bulbs=[];
  for(const [i,mat] of [red,amber,green].entries()){
    const lamp=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),mat);
    lamp.position.set(0,5.67-i*.39,.27);g.add(lamp);bulbs.push(mat);
  }
  g.position.set(x,0,z);g.rotation.y=yaw;g.userData={bulbs,phase:rand(x*2+z*3)*6};scene.add(g);trafficSignals.push(g);
}
function updateTrafficSignals(){
  const time=clock?.elapsedTime||0;
  for(const signal of trafficSignals){
    const t=(time+signal.userData.phase)%18;
    const active=t<8?2:t<10?1:0;
    signal.userData.bulbs.forEach((mat,index)=>{mat.emissiveIntensity=index===active?1.55:.035;});
  }
}
function buildCity(){
  const worldScene=scene;
  const groundMat=material(0x101b28,.99,.005);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(CITY,CITY),groundMat);
  const groundUv=ground.geometry.attributes.uv;
  for(let i=0;i<groundUv.count;i++)groundUv.setXY(i,groundUv.getX(i)*CITY/14,groundUv.getY(i)*CITY/14);
  groundUv.needsUpdate=true;
  ground.rotation.x=-Math.PI/2;ground.position.y=-.12;ground.receiveShadow=true;scene.add(ground);
  const roadMat=new THREE.MeshPhysicalMaterial({color:0x1b2533,roughness:.94,metalness:.01,clearcoat:.12,clearcoatRoughness:.48}),lineMat=new THREE.MeshStandardMaterial({color:0x8a9db2,emissive:0x26374a,emissiveIntensity:.15});
  cityRoadMaterial=roadMat;
  PBR?.loadPbrMaps(THREE,"asphalt",1,1,renderer?.capabilities?.getMaxAnisotropy?.()||4).then(maps=>{
    if(scene!==worldScene)return;
    PBR.applyPbrMaps(groundMat,maps);groundMat.color.setHex(0x8795a7);
    PBR.applyPbrMaps(roadMat,maps);roadMat.color.setHex(0xb9c2ce);
  });
  for(let i=-4;i<=4;i++){
    const p=i*ROAD_GAP;makeRoad(p,0,ROAD_WIDTH,CITY,false,roadMat);makeRoad(0,p,ROAD_WIDTH,CITY,true,roadMat);
    for(let v=-400;v<=400;v+=28){addBox(scene,p,.045,v,.18,.025,9,lineMat,false,false);addBox(scene,v,.045,p,9,.025,.18,lineMat,false,false);}
  }
  buildSidewalksAndCrosswalks();
  let seed=12;
  for(let ix=-4;ix<4;ix++)for(let iz=-4;iz<4;iz++){
    const bx=(ix+.5)*ROAD_GAP,bz=(iz+.5)*ROAD_GAP;
    if(Math.abs(bx)<70&&Math.abs(bz)<70)continue;
    const count=1+Math.floor(rand(seed++)*2);
    for(let j=0;j<count;j++){
      const ox=(rand(seed++)-.5)*44,oz=(rand(seed++)-.5)*44,w=19+rand(seed++)*17,d=19+rand(seed++)*17,h=22+rand(seed++)*72;
      createBuilding(bx+ox,bz+oz,w,d,h,seed++);
    }
  }
  for(let p=-350;p<=350;p+=100){createStreetLight(p,-10,1);createStreetLight(p,10,-1);createStreetLight(-10,p,-1);createStreetLight(10,p,1);}
  for(let ix=-4;ix<=4;ix+=2)for(let iz=-4;iz<=4;iz+=2){
    createTrafficSignal(ix*ROAD_GAP+11.5,iz*ROAD_GAP-11.5,0);
  }
  createPedestrians();
  createService(gasStation.x,gasStation.z,"gas");createService(garagePoint.x,garagePoint.z,"garage");
}
function createPedestrian(x,z,axis,yaw,phase,color){
  const npc=new THREE.Group();
  const suit=material(color,.76,.025), skin=material(0xe4b48d,.82,.015), dark=material(0x202b3c,.72,.12);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.16,14,10),skin);head.position.y=1.58;npc.add(head);
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.18,.42,3,7),suit);torso.position.y=1.18;npc.add(torso);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(.165,12,8),dark);hair.scale.set(1,.52,1);hair.position.set(0,1.68,-.025);npc.add(hair);
  const armPivots=[],legPivots=[];
  for(const side of [-1,1]){
    const arm=new THREE.Group();arm.position.set(side*.23,1.37,0);
    const armMesh=new THREE.Mesh(new THREE.CapsuleGeometry(.065,.31,2,6),suit);armMesh.position.y=-.2;arm.add(armMesh);npc.add(arm);armPivots.push(arm);
    const leg=new THREE.Group();leg.position.set(side*.105,.91,0);
    const legMesh=new THREE.Mesh(new THREE.CapsuleGeometry(.073,.34,2,6),dark);legMesh.position.y=-.22;leg.add(legMesh);
    const shoe=new THREE.Mesh(new THREE.SphereGeometry(.085,10,7),dark);shoe.scale.set(1,.5,1.5);shoe.position.set(0,-.43,.04);leg.add(shoe);
    npc.add(leg);legPivots.push(leg);
  }
  npc.position.set(x,0,z);npc.rotation.y=yaw;
  npc.userData={axis,distance:0,direction:phase%2?1:-1,phase,origin:new THREE.Vector3(x,0,z),armPivots,legPivots};
  scene.add(npc);pedestrians.push(npc);
}
function createPedestrians(){
  pedestrians=[];
  const palette=[0x315e86,0xc06d43,0x4d7864,0x8c79b5,0xb4a06a,0x3d5367,0x9c5e74,0x5b8b91];
  for(let i=0;i<9;i++){
    const road=(i-4)*ROAD_GAP,side=i%2?1:-1;
    const z=-315+((i*5)%8)*88;
    const x=-325+((i*7)%8)*82;
    createPedestrian(road+side*11.5,z,new THREE.Vector3(0,0,1),side>0?Math.PI:0,i,palette[i%palette.length]);
    createPedestrian(x,road-side*11.5,new THREE.Vector3(1,0,0),side>0?Math.PI/2:-Math.PI/2,i+1,palette[(i+3)%palette.length]);
  }
}
function updatePedestrians(dt){
  for(const npc of pedestrians){
    const data=npc.userData;
    data.distance+=data.direction*dt*1.05;
    if(data.distance>19){data.distance=19;data.direction=-1;}
    if(data.distance< -19){data.distance=-19;data.direction=1;}
    npc.position.copy(data.origin).addScaledVector(data.axis,data.distance);
    const phase=clock.elapsedTime*6+data.phase,step=Math.sin(phase)*.48;
    data.legPivots[0].rotation.x=step;data.legPivots[1].rotation.x=-step;
    data.armPivots[0].rotation.x=-step*.58;data.armPivots[1].rotation.x=step*.58;
    npc.position.y=Math.abs(Math.sin(phase*2))*.025;
  }
}
function updateTraffic(dt){
  for(const item of traffic){
    item.progress+=item.cruise*dt;item.lane=Math.sin(item.progress*.006+item.phase)*1.8;const p=ringPoint(item.progress,item.lane);
    item.mesh.position.set(p.x,0,p.z);item.mesh.rotation.y=p.yaw;
    item.mesh.userData.wheels.forEach((w,j)=>{
      w.rotation.x+=item.cruise*dt*1.5;
      if(w.userData.front)w.rotation.y=Math.sin(item.progress*.008+item.phase)*.025;
      w.position.y=.5+Math.sin(item.progress*.12+j)*.006;
    });
    if(item.mesh.userData.bodyGroup)item.mesh.userData.bodyGroup.position.y=Math.sin(item.progress*.035+item.phase)*.009;
    if(player.position.distanceTo(item.mesh.position)<3.4&&Math.abs(speed)>5&&item.hitCooldown<=0){speed*= -.32;item.hitCooldown=1.1;window.NAAudio?.sfx("hit");announce("CONTACTO CON TRÁFICO · REDUCE LA VELOCIDAD");}item.hitCooldown=Math.max(0,(item.hitCooldown||0)-dt);
  }
}
function updatePlayer(dt){
  if(paused)return;
  const accel=held.gas&&fuel>0?24:0,braking=held.brake?42:0;
  const drifting=held.handbrake&&Math.abs(speed)>8;
  if(accel)speed+=accel*dt;
  else if(braking)speed-=Math.sign(speed||1)*braking*dt;
  else speed*=Math.max(0,1-dt*(held.handbrake?3.2:1.05));
  speed=clamp(speed,-13,52);if(held.handbrake)speed*=Math.max(0,1-dt*.7);
  const steerInput=(held.left?1:0)-(held.right?1:0);
  smoothSteer=lerp(smoothSteer,steerInput,1-Math.exp(-dt*7.5));
  const steer=smoothSteer;
  if(player.userData.steeringWheel)player.userData.steeringWheel.rotation.z=-steer*.58;
  if(Math.abs(speed)>.3)player.rotation.y+=steer*dt*(1.45*clamp(Math.abs(speed)/18,.2,1.1))*Math.sign(speed);
  const forward=new THREE.Vector3(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y)),old=player.position.clone();
  player.position.addScaledVector(forward,speed*dt);player.position.y=0;
  let hit=false;
  for(const b of buildingBounds)if(Math.abs(player.position.x-b.x)<b.w/2+1.4&&Math.abs(player.position.z-b.z)<b.d/2+1.4){hit=true;break;}
  if(Math.abs(player.position.x)>WORLD_EDGE||Math.abs(player.position.z)>WORLD_EDGE)hit=true;
  if(hit){player.position.copy(old);speed*= -.16;window.NAAudio?.sfx("hit");announce("OBSTÁCULO · CUIDA LA CONDUCCIÓN");}
  suspensionClock+=dt*(4.2+Math.abs(speed)*.18);
  player.userData.wheels.forEach((w,i)=>{
    w.rotation.x+=speed*dt*.9;
    w.rotation.y=w.userData.front?-steer*.16:0;
    w.position.y=.53+Math.sin(suspensionClock+i*Math.PI)*(.009+Math.abs(speed)*.00022);
  });
  if(player.userData.bodyGroup){
    player.userData.bodyGroup.position.y=Math.sin(suspensionClock)*(.012+Math.abs(speed)*.0002);
    player.userData.bodyGroup.rotation.x=held.brake?.012:held.gas?-.009:0;
  }
  player.rotation.z=-steer*.028+(drifting?-steer*.04:0);
  window.NAAudio?.updateEngine(speed,!!held.gas,drifting,false);
  if(player.userData.steeringWheel)player.userData.steeringWheel.rotation.z=-steer*.48;
  if(fuel>0&&Math.abs(speed)>.2)fuel=Math.max(0,fuel-(.0018+Math.abs(speed)*.000035)*dt*(held.gas?1.7:.65));
  if(fuel<=0)speed*=Math.max(0,1-dt*2.5);
  if(manual)rpm=850+Math.abs(speed)*86/gear;
  else{gear=clamp(Math.floor(Math.abs(speed)/10)+1,1,6);rpm=850+(Math.abs(speed)%10)*245;}
  rpm=clamp(rpm,850,7200);
}
function updateCamera(dt){
  const yaw=player.rotation.y,forward=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));
  const lookTarget=camera.userData.naLookTarget||(camera.userData.naLookTarget=new THREE.Vector3());
  if(firstPerson){
    const seat=player.position.clone().add(new THREE.Vector3(0,1.62,0)).addScaledVector(forward,-.55);
    const firstLook=seat.clone().addScaledVector(forward,35);
    camera.position.lerp(seat,1-Math.exp(-dt*9));
    lookTarget.lerp(firstLook,1-Math.exp(-dt*10));camera.lookAt(lookTarget);
  }else{
    const followDistance=9.8+Math.min(1.8,Math.abs(speed)*.025);
    const followHeight=4.15+Math.min(.9,Math.abs(speed)*.018);
    const target=player.position.clone().add(new THREE.Vector3(0,followHeight,0)).addScaledVector(forward,-followDistance);
    const look=player.position.clone().add(new THREE.Vector3(0,1.15,0)).addScaledVector(forward,5.8+Math.min(2,Math.abs(speed)*.035));
    camera.position.lerp(target,1-Math.exp(-dt*5.2));
    lookTarget.lerp(look,1-Math.exp(-dt*7.5));camera.lookAt(lookTarget);
  }
  const desiredFov=firstPerson?65:65+Math.min(4,Math.abs(speed)*.05);
  camera.fov=lerp(camera.fov,desiredFov,1-Math.exp(-dt*2.4));camera.updateProjectionMatrix();
}
function updateWorldLighting(dt){
  worldSeconds=(worldSeconds+dt*85)%86400;
  const hour=worldSeconds/3600,daylight=clamp((Math.sin((hour-6)/12*Math.PI)+.12)/1.1,0,1);
  const dusk=clamp(1-Math.abs(hour-18.15)/2.35,0,1);
  const dawn=clamp(1-Math.abs(hour-6.25)/1.55,0,1);
  const golden=Math.max(dusk,dawn*.72);
  const night=new THREE.Color(0x07101d),day=new THREE.Color(0x9ec8ed),warmSky=new THREE.Color(0xf19a69);
  const sky=new THREE.Color().lerpColors(night,day,daylight);
  sky.lerp(warmSky,golden*.7);
  scene.background.copy(sky);
  if(weather==="fog")scene.fog.color.set(0x9c8179).lerp(sky,.28);else scene.fog.color.copy(sky);
  hemiLight.color.set(0x9ab8e8).lerp(new THREE.Color(0xffd6b4),golden);
  hemiLight.groundColor.set(0x101927).lerp(new THREE.Color(0x593a34),golden);
  hemiLight.intensity=.3+daylight*.9+golden*.28;
  sunLight.color.set(0x8db7ff).lerp(new THREE.Color(0xffa366),golden);
  sunLight.intensity=.12+daylight*1.65+golden*.42;
  const angle=hour/24*Math.PI*2;
  const sunHeight=25+daylight*150-golden*24;
  sunLight.position.set(Math.cos(angle)*150,sunHeight,Math.sin(angle)*120);
  sunLight.target.position.set(player?.position.x||0,0,player?.position.z||0);
  const mins=Math.floor(worldSeconds/60),hh=String(Math.floor(mins/60)).padStart(2,"0"),mm=String(mins%60).padStart(2,"0");
  if($("na-world-time"))$("na-world-time").textContent=hh+":"+mm;
}
function updateRain(dt){
  if(!rainPoints?.visible)return;
  const p=rainPoints.geometry.attributes.position;
  for(let i=0;i<rainVelocities.length;i++){
    const y=p.array[i*3+1]-rainVelocities[i]*dt;
    p.array[i*3+1]=y<0?55+rand(i+Math.floor(worldSeconds))*20:y;p.array[i*3]-=speed*dt*.08;
  }
  rainPoints.position.set(player.position.x,0,player.position.z);p.needsUpdate=true;
}
function updateMap(){
  if(!mapCtx||!player)return;
  const c=mapCtx,w=160,scale=w/(CITY+30);c.clearRect(0,0,w,w);c.fillStyle="#07111d";c.fillRect(0,0,w,w);c.strokeStyle="#4e6382";c.lineWidth=Math.max(1,ROAD_WIDTH*scale);
  for(let i=-4;i<=4;i++){const p=w/2+i*ROAD_GAP*scale;c.beginPath();c.moveTo(p,0);c.lineTo(p,w);c.stroke();c.beginPath();c.moveTo(0,p);c.lineTo(w,p);c.stroke();}
  c.fillStyle="#ffca62";c.beginPath();c.arc(w/2+gasStation.x*scale,w/2-gasStation.z*scale,3,0,Math.PI*2);c.fill();
  c.fillStyle="#a76bff";c.beginPath();c.arc(w/2+garagePoint.x*scale,w/2-garagePoint.z*scale,3,0,Math.PI*2);c.fill();
  c.fillStyle="#00e5ff";c.shadowColor="#00e5ff";c.shadowBlur=10;c.beginPath();c.arc(w/2+player.position.x*scale,w/2-player.position.z*scale,4,0,Math.PI*2);c.fill();c.shadowBlur=0;
  for(const t of traffic){c.fillStyle="#ff5d7d";c.fillRect(w/2+t.mesh.position.x*scale-1,w/2-t.mesh.position.z*scale-1,2,2);}
}
function updateUI(t){
  if(t-lastUi<90)return;lastUi=t;
  $("na-world-speed").textContent=String(Math.round(Math.abs(speed)*3.6)).padStart(3,"0");
  $("na-world-rpm").textContent=Math.round(rpm).toLocaleString("es-ES");$("na-world-fuel").textContent=Math.round(fuel)+"%";
  $("na-world-gear").textContent=(manual?"MT":"AT")+" · "+(speed< -1?"R":gear);updateMap();
}
function interact(){
  if(!active||!player)return;
  const gd=Math.hypot(player.position.x-gasStation.x,player.position.z-gasStation.z);
  const wd=Math.hypot(player.position.x-garagePoint.x,player.position.z-garagePoint.z);
  if(gd<25){fuel=100;announce("NOVA FUEL · DEPÓSITO LLENO");}
  else if(wd<25){speed=0;announce("APEX GARAGE · VEHÍCULO LISTO");}
  else announce("ACÉRCATE A NOVA FUEL O APEX GARAGE PARA INTERACTUAR");
}
function keyDown(e){
  if(!active)return;
  if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();
  if(e.code==="Escape"){$("na-world-pause").classList.toggle("show");paused=!paused;if(paused){window.NAAudio?.stopEngine();window.NAAudio?.stopMusic();}else{window.NAAudio?.startMusic();window.NAAudio?.startEngine();}return;}
  if(e.code==="KeyC")toggleCamera();if(e.code==="KeyH")toggleLights();if(e.code==="KeyE")interact();
  if(e.code==="KeyM"){manual=!manual;$("na-world-transmission").value=manual?"manual":"auto";gear=1;announce(manual?"CAJA MANUAL":"CAJA AUTOMÁTICA");}
  if(e.code==="KeyR"&&manual)gear= Math.min(6,gear+1);if(e.code==="KeyF"&&manual)gear=Math.max(1,gear-1);
  if(e.code==="ArrowUp"||e.code==="KeyW")held.gas=true;if(e.code==="ArrowDown"||e.code==="KeyS")held.brake=true;
  if(e.code==="ArrowLeft"||e.code==="KeyA")held.left=true;if(e.code==="ArrowRight"||e.code==="KeyD")held.right=true;if(e.code==="Space")held.handbrake=true;
}
function keyUp(e){
  if(["ArrowUp","KeyW"].includes(e.code))held.gas=false;if(["ArrowDown","KeyS"].includes(e.code))held.brake=false;
  if(["ArrowLeft","KeyA"].includes(e.code))held.left=false;if(["ArrowRight","KeyD"].includes(e.code))held.right=false;if(e.code==="Space")held.handbrake=false;
}
function openWorld(){
  if(active)return;
  window.dispatchEvent(new Event("na:world-loading"));
  if(!window.WebGL2RenderingContext){window.dispatchEvent(new Event("na:world-failed"));alert("Este navegador necesita WebGL 2 para abrir el mundo 3D.");return;}
  active=true;paused=false;speed=0;fuel=100;gear=1;smoothSteer=0;suspensionClock=0;worldSeconds=14*3600+15*60;held=Object.create(null);firstPerson=false;headlights=false;
  createUI();
  try{
    if(!THREE)throw new Error("No se ha cargado el motor 3D.");
    scene=new THREE.Scene();scene.background=new THREE.Color(0x07101d);scene.fog=new THREE.FogExp2(0x07101d,.00135);
    camera=new THREE.PerspectiveCamera(65,window.innerWidth/window.innerHeight,.1,1200);
    const quality=document.documentElement.dataset.quality||"standard";
    renderer=new THREE.WebGLRenderer({canvas:$("na-world-view"),antialias:quality==="high"&&window.innerWidth>700,powerPreference:"high-performance"});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,quality==="low"?.85:quality==="high"?1.5:1.15));renderer.setSize(window.innerWidth,window.innerHeight,false);
    renderer.shadowMap.enabled=quality==="high"&&window.innerWidth>850;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
    hemiLight=new THREE.HemisphereLight(0x9ab8e8,0x101927,1.2);scene.add(hemiLight);
    sunLight=new THREE.DirectionalLight(0x8db7ff,1.4);sunLight.position.set(-80,120,70);sunLight.castShadow=renderer.shadowMap.enabled;
    sunLight.shadow.mapSize.set(1024,1024);sunLight.shadow.radius=3;sunLight.shadow.bias=-0.00018;sunLight.shadow.normalBias=0.025;sunLight.shadow.camera.left=-110;sunLight.shadow.camera.right=110;sunLight.shadow.camera.top=110;sunLight.shadow.camera.bottom=-110;
    scene.add(sunLight);scene.add(sunLight.target);
    facadeMaps=makeFacadeMaps();
    buildCity();createRain();player=createCar(localStorage.getItem("na-color")||0x00cfff,false);player.position.set(0,0,-5);
    camera.position.set(0,4.2,-14.8);camera.lookAt(0,1.15,.8);camera.userData.naLookTarget=new THREE.Vector3(0,1.15,.8);
     const selectedPlayer=player;
     Promise.all([PBR?.loadPbrMaps(THREE,"rubber",2,1,renderer.capabilities.getMaxAnisotropy()),PBR?.loadPbrMaps(THREE,"leather",2,2,renderer.capabilities.getMaxAnisotropy())]).then(([rubberMaps,leatherMaps])=>{
       if(player!==selectedPlayer||!active)return;
       if(rubberMaps){PBR.applyPbrMaps(player.userData.wheelMat,{normalMap:rubberMaps.normalMap,roughnessMap:rubberMaps.roughnessMap,bumpMap:rubberMaps.bumpMap,bumpScale:.055});player.userData.wheelMat.normalScale?.set(.2,.2);}
       if(leatherMaps){PBR.applyPbrMaps(player.userData.seatMat,{normalMap:leatherMaps.normalMap,roughnessMap:leatherMaps.roughnessMap,bumpMap:leatherMaps.bumpMap,bumpScale:.022});player.userData.seatMat.normalScale?.set(.2,.2);}
     });
    for(let i=0;i<12;i++){const colors=[0xff3d6e,0xb6c4dc,0xffb33e,0x9a6bff,0x80e8b3,0x4ab6bd],mesh=createCar(colors[i%colors.length],true,i);traffic.push({mesh,progress:i*(TRAFFIC_ROUTE/12),cruise:13+(i%4)*2,phase:i*1.7,lane:0,hitCooldown:0});}
    clock=new THREE.Clock();createProceduralFog();setWeather("clear");updateWorldLighting(0);
    resizeHandler=()=>{if(!active||!renderer)return;camera.aspect=window.innerWidth/window.innerHeight;camera.updateProjectionMatrix();const q=document.documentElement.dataset.quality||"standard",ratio=q==="low"?.85:q==="high"?1.5:1.15;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,ratio));renderer.shadowMap.enabled=q==="high"&&window.innerWidth>850;sunLight.castShadow=renderer.shadowMap.enabled;renderer.setSize(window.innerWidth,window.innerHeight,false);};
    window.addEventListener("resize",resizeHandler);window.addEventListener("keydown",keyDown);window.addEventListener("keyup",keyUp);
    window.NAAudio?.startMusic();window.NAAudio?.startEngine();announce("MUNDO ABIERTO · EXPLORA NIGHT CITY");window.dispatchEvent(new Event("na:world-loaded"));raf=requestAnimationFrame(loop);
  }catch(error){console.error("NEON APEX open world:",error);window.dispatchEvent(new Event("na:world-failed"));announce("No se pudo iniciar el mundo 3D. Comprueba WebGL y la conexión.");setTimeout(close,2400);}
}
function loop(t){
  if(!active||!renderer)return;raf=requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.045);
  if(!paused){updatePlayer(dt);updateTraffic(dt);updatePedestrians(dt);updateTrafficSignals();updateWorldLighting(dt);updateRain(dt);updateCamera(dt);updateProceduralFog(t);if(player.userData.lamps)player.userData.lamps.forEach(l=>l.intensity=headlights?3.2:0);updateUI(t);}
  renderer.render(scene,camera);
}
function close(){
  if(!active)return;window.NAAudio?.stopEngine();window.NAAudio?.stopMusic();active=false;paused=false;cancelAnimationFrame(raf);
  window.removeEventListener("resize",resizeHandler);window.removeEventListener("keydown",keyDown);window.removeEventListener("keyup",keyUp);
  if(renderer){renderer.dispose();scene?.traverse(obj=>{if(obj.geometry)obj.geometry.dispose();if(obj.material){const mats=Array.isArray(obj.material)?obj.material:[obj.material];mats.forEach(m=>{if(m.map&&!m.map.userData?.sharedPbr)m.map.dispose();m.dispose();});}});}
  root?.remove();document.getElementById("na-openworld-style")?.remove();fogNoiseGroup?.traverse(obj=>{obj.geometry?.dispose();if(obj.material)obj.material.dispose();});fogNoiseGroup=null;fogNoiseUniforms=[];cityRoadMaterial=null;root=renderer=scene=camera=player=rainPoints=null;traffic=[];pedestrians=[];trafficSignals=[];buildings=[];buildingBounds.length=0;held=Object.create(null);smoothSteer=0;suspensionClock=0;
}

window.addEventListener("na:graphics", event => {
  if (!renderer) return;
  const quality = event.detail?.quality || document.documentElement.dataset.quality || "standard";
  const ratio = quality === "low" ? .85 : quality === "high" ? 1.8 : 1.35;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ratio));
  renderer.shadowMap.enabled = quality !== "low" && window.innerWidth > 700;
  if (sunLight) sunLight.castShadow = renderer.shadowMap.enabled;
  renderer.setSize(window.innerWidth, window.innerHeight, false);
});
window.addEventListener("na:open-world",()=>openWorld());
document.addEventListener("DOMContentLoaded",()=>{
  const launch=document.getElementById("openWorld");
  if(launch)launch.addEventListener("click",()=>{
    if(!THREE){window.dispatchEvent(new Event("na:world-loading"));const wait=setInterval(()=>{if(THREE){clearInterval(wait);openWorld();}else if(window.NAOpenWorldReady===false){clearInterval(wait);window.dispatchEvent(new Event("na:world-failed"));alert("No se pudo cargar el motor 3D. Revisa tu conexión a Internet.");}},120);setTimeout(()=>{if(!THREE){clearInterval(wait);window.dispatchEvent(new Event("na:world-failed"));alert("El motor 3D tardó demasiado en cargar. Reintenta con conexión estable.");}},12000);}
    else openWorld();
  });
});
Promise.all([
  import("https://cdn.jsdelivr.net/npm/three@0.185.0/build/three.module.js"),
  import("./pbr-textures.js"),
  import("./kart-body.js")
]).then(([module,pbr,body])=>{THREE=module;PBR=pbr;BODY=body;window.NAOpenWorldReady=true;})
  .catch(error=>{console.error("Three.js / PBR no pudo cargarse",error);window.NAOpenWorldReady=false;window.dispatchEvent(new Event("na:world-failed"));});
