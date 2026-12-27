// NEON APEX — original 3D arcade kart racing
// Three.js client-side game loop; no copyrighted characters or assets.
(async function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const canvas = $("game");
  if (!canvas) return;

  let T, PBR, BODY, renderer, scene, camera, clock;
  try {
    T = await import("https://cdn.jsdelivr.net/npm/three@0.185.0/build/three.module.js");
    PBR = await import("./pbr-textures.js");
    BODY = await import("./kart-body.js");
    renderer = new T.WebGLRenderer({ canvas, antialias: window.innerWidth>850, powerPreference: "high-performance" });
  } catch (error) {
    console.error("NEON APEX 3D engine could not start:", error);
    const msg = document.createElement("div");
    msg.className = "kart-engine-error";
    msg.innerHTML = "<b>NO SE PUDO INICIAR EL MOTOR 3D</b><span>Activa WebGL 2 y permite cargar Three.js desde Internet. Prueba con Chrome, Edge o Firefox actualizado.</span>";
    $("race").appendChild(msg);
    const startButton = $("start");
    if (startButton) startButton.disabled = true;
    return;
  }

  const V = T.Vector3;
  scene = new T.Scene();
  scene.background = new T.Color(0x71d8ed);
  scene.fog = new T.FogExp2(0x71d8ed, 0.0026);
  camera = new T.PerspectiveCamera(66, 1, .1, 1200);
  camera.position.set(0, 10, -18);
  const cameraRay = new T.Raycaster();
  const initialQuality=document.documentElement.dataset.quality||"standard";
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,initialQuality==="low"?.85:initialQuality==="high"?1.55:1.2));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.shadowMap.enabled = initialQuality==="high"&&window.innerWidth>850;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  clock = new T.Clock();

  scene.add(new T.HemisphereLight(0xffe0c3, 0x49302a, 1.9));
  const sun = new T.DirectionalLight(0xffb875, 3.5);
  sun.position.set(-145, 34, 68);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 3; sun.shadow.bias = -0.00018; sun.shadow.normalBias = 0.025;
  sun.shadow.camera.left = -180; sun.shadow.camera.right = 180;
  sun.shadow.camera.top = 180; sun.shadow.camera.bottom = -180;
  scene.add(sun);
  const fill = new T.DirectionalLight(0xffd0a1, .72);
  fill.position.set(85, 28, -85);
  scene.add(fill);

  const themes = {
    jungle: { name: "JUNGLA TROPICAL", sky: 0x70d7d0, fog: 0x70c7a2, ground: 0x3e9b56, road: 0x343b3c, curb: 0xffc64a, glow: 0x72ff7c, accent: 0x0d6b3a, water: 0x27c7d1 },
    temple: { name: "TEMPLO ANTIGUO", sky: 0x9bd5e7, fog: 0xc3b77b, ground: 0x8d9c58, road: 0x514b42, curb: 0xf6c55e, glow: 0xffd66b, accent: 0x9b713b, water: 0x4ab6bd },
    beach: { name: "PLAYA PARADISÍACA", sky: 0x80dfff, fog: 0xe9d9a1, ground: 0xe8d291, road: 0x55575a, curb: 0xfff1b1, glow: 0xff70bc, accent: 0x18b9ce, water: 0x27b7df },
    volcano: { name: "VOLCÁN DE LAVA", sky: 0x4a3654, fog: 0x6a3641, ground: 0x352d35, road: 0x29272d, curb: 0xff653e, glow: 0xff572f, accent: 0x9b2528, water: 0xf44b23 },
    future: { name: "CIUDAD FUTURISTA", sky: 0x70b6db, fog: 0x829dc0, ground: 0x53667d, road: 0x313947, curb: 0x5ef7ff, glow: 0x39e9ff, accent: 0x9d75ff, water: 0x4d83bb },
    neon: { name: "NEÓN NOCTURNO", sky: 0x11112e, fog: 0x25224b, ground: 0x171b35, road: 0x25283d, curb: 0x00e5ff, glow: 0xb25aff, accent: 0xff3fba, water: 0x272d64 },
    mountain: { name: "MONTAÑAS Y PUENTES", sky: 0x87c9e8, fog: 0xb4d5e0, ground: 0x668d65, road: 0x41494b, curb: 0xffd36a, glow: 0x8be7ff, accent: 0x527b62, water: 0x5aa5c6 }
  };
  const kartData = [
    { name:"COMETA MINI", max:42, accel:23, grip:12, width:1.9, length:2.9, body:0x00cfff, trim:0xfff36a },
    { name:"BOOMER X", max:44, accel:19, grip:10, width:2.1, length:3.25, body:0xff4c57, trim:0xffd15c },
    { name:"TURBO TIKI", max:39, accel:25, grip:12, width:2, length:2.85, body:0x29cf70, trim:0xffdf55 },
    { name:"RAPTOR R", max:43, accel:21, grip:11, width:2.05, length:3.15, body:0x9a62ff, trim:0x6cf8ff },
    { name:"CLOUD NINE", max:40, accel:21, grip:14, width:2.05, length:2.95, body:0xf0f6ff, trim:0x63dfff },
    { name:"MAGMA M8", max:45, accel:20, grip:9, width:2.15, length:3.2, body:0xf05a36, trim:0xffd45e },
    { name:"PIXEL POP", max:41, accel:24, grip:12, width:1.95, length:2.8, body:0xff61c5, trim:0x76fff0 },
    { name:"JUNGLE JET", max:40, accel:22, grip:15, width:2.1, length:3.05, body:0xb5e449, trim:0x3e7d42 },
    { name:"AQUA DASH", max:43, accel:23, grip:11, width:2, length:3.05, body:0x24b9e8, trim:0xfff36a },
    { name:"NOVA BUG", max:38, accel:26, grip:15, width:1.9, length:2.75, body:0xffb52e, trim:0x8d5cff },
    { name:"THUNDER KID", max:46, accel:18, grip:10, width:2.2, length:3.2, body:0x303b67, trim:0x5dfff1 },
    { name:"APEX KART", max:45, accel:24, grip:14, width:2.1, length:3.15, body:0xe9edf4, trim:0x00e5ff }
  ];
  const pilots = [
    {name:"KAI COMETA", suit:0x00b8dc, helmet:0xffdf54},
    {name:"PIXEL", suit:0xff5d9c, helmet:0x8d5bff},
    {name:"NOVA", suit:0x483eaa, helmet:0x53e7ff},
    {name:"TIKKI", suit:0x218b50, helmet:0xffd35d},
    {name:"BOLT", suit:0xf18a32, helmet:0x34445e},
    {name:"MIRA", suit:0xe9f3ff, helmet:0xff66bd},
    {name:"ROKO", suit:0x9b542b, helmet:0x79d85e},
    {name:"ZIG", suit:0x33394d, helmet:0xffe45e}
  ];
  const pilotColors = [0x00cfff,0xff4d6d,0x9d63ff,0xffc83d,0x39d783,0xff6fc8,0x66aaff,0xf4f5ff];
  const wheelStyles = ["SPORT", "NEÓN", "TODO TERRENO"];
  let trackGroup = null, player = null, racers = [], items = [], hazards = [], ramps = [], shortcuts = [], boostPads = [], sparks = [];
  let activeTrack = "jungle", activeTheme = themes.jungle, mode = "quick";
  let running = false, paused = false, gameOver = false, raf = 0, lastFrame = 0;
  let elapsed = 0, countdown = 3.4, totalProgress = 0, trackLength = 1, targetDistance = 1;
  let speed = 0, nitro = 100, lateral = 0, lateralVelocity = 0, driftCharge = 0, driftBoost = 0, jumpVelocity = 0, jumpHeight = 0, jumpCooldown = 0, turboAudioActive = false;
  let boostTimer = 0, shieldTimer = 0, heldItem = "", itemCooldown = 0, playerPos = 1, lastSpark = 0;
  let collisionCooldown = 0, suspensionClock = 0, cameraMode = 0, goTimer = 0, lastCountdownValue = 3, playerSlowTimer = 0, gamepadPrevButtons = [], cameraCollisionTimer = 0;
  const cameraSafePosition = new V();
  let raceLaps = 3, lapIndex = 0, lapStartTime = 0, lastLapTime = 0, nextCheckpointDistance = 0;
  let cupRound = 0, cupPoints = 0, bestLap = Number(localStorage.getItem("na-kart-best-lap") || 0);
  const deployedTraps = [];
  const input = { left:false, right:false, gas:false, brake:false, drift:false, nitro:false, jump:false, item:false, gamepadSteer:0, gamepadGas:false, gamepadBrake:false, gamepadDrift:false, gamepadNitro:false };
  const tmpUp = new V(0,1,0);
  const formatTime = n => {
    const m = Math.floor(n/60), s = (n%60).toFixed(2).padStart(5,"0");
    return String(m).padStart(2,"0")+":"+s;
  };
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const rand = (seed) => {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const material = (color, roughness=.62, metalness=0, extra={}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const addMesh = (parent, geometry, mat, x=0, y=0, z=0) => {
    const mesh = new T.Mesh(geometry, mat);
    mesh.position.set(x,y,z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  let sharedRubberMaps=null, sharedLeatherMaps=null;
  function applyKartSurfaceMaps(){
    const karts=[player,...racers.map(r=>r.mesh)].filter(Boolean);
    for(const kart of karts){
      if(sharedRubberMaps&&kart.userData.rubberMat){
        PBR.applyPbrMaps(kart.userData.rubberMat,{normalMap:sharedRubberMaps.normalMap,roughnessMap:sharedRubberMaps.roughnessMap,bumpMap:sharedRubberMaps.bumpMap,bumpScale:.055});
        kart.userData.rubberMat.normalScale?.set(.2,.2);
      }
      if(sharedLeatherMaps&&kart.userData.seatMat){
        PBR.applyPbrMaps(kart.userData.seatMat,{normalMap:sharedLeatherMaps.normalMap,roughnessMap:sharedLeatherMaps.roughnessMap,bumpMap:sharedLeatherMaps.bumpMap,bumpScale:.022});
        kart.userData.seatMat.normalScale?.set(.2,.2);
      }
    }
  }
  const maxKartAniso=renderer.capabilities.getMaxAnisotropy();
  PBR.loadPbrMaps(T,"rubber",2,1,maxKartAniso).then(m=>{sharedRubberMaps=m;applyKartSurfaceMaps();});
  PBR.loadPbrMaps(T,"leather",2,2,maxKartAniso).then(m=>{sharedLeatherMaps=m;applyKartSurfaceMaps();});
  const headingOf = tangent => Math.atan2(tangent.x,tangent.z);
  function pointOnTrack(progress, laneOffset=0) {
    const t = ((progress % trackLength) + trackLength) % trackLength / trackLength;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const side = new V().crossVectors(tan,tmpUp).normalize();
    p.addScaledVector(side,laneOffset);
    return { point:p, tangent:tan, side, t };
  }

  let curve = null;
  const basePoints = [
    [-68,0,42],[-54,1,77],[-16,0,96],[31,2,84],[67,0,53],
    [73,1,12],[88,0,-31],[57,4,-78],[12,1,-93],
    [-35,0,-81],[-78,3,-49],[-83,0,-4]
  ];
  function buildTrack(trackId) {
    activeTrack = trackId in themes ? trackId : "jungle";
    activeTheme = themes[activeTrack];
    if (trackGroup) {
      scene.remove(trackGroup);
      trackGroup.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material && !Array.isArray(o.material)) o.material.dispose();
      });
    }
    trackGroup = new T.Group();
    scene.add(trackGroup);
    const heights = {
      jungle:[0,1,0,1,0,0,2,0,0,0,1,0],
      temple:[0,0,1,0,0,0,1,1,0,0,0,0],
      beach:[0,0,0,0,0,0,0,0,0,0,0,0],
      volcano:[0,2,5,3,1,0,5,8,4,0,2,0],
      future:[0,0,1,0,0,0,0,0,0,0,0,0],
      neon:[0,0,0,0,0,0,0,0,0,0,0,0],
      mountain:[0,5,11,8,2,0,9,16,10,3,13,4]
    }[activeTrack];
    const points = basePoints.map((p,i) => new V(p[0],heights[i],p[2]));
    curve = new T.CatmullRomCurve3(points,true,"catmullrom",.22);
    trackLength = curve.getLength();
    targetDistance = trackLength * raceLaps;
    const sunsetSky=new T.Color(activeTheme.sky);
    if(activeTrack!=="neon")sunsetSky.lerp(new T.Color(0xf0a16f),activeTrack==="volcano"?.12:.24);
    scene.background.copy(sunsetSky);
    scene.fog.color.setHex(activeTheme.fog);
    if(activeTrack!=="neon")scene.fog.color.lerp(new T.Color(0xe4a078),.22);
    // Exponential depth fog fades distant scenery gradually instead of ending at a hard horizon.
    const fogDensity = { neon: 0.0038, jungle: 0.0031, temple: 0.0028, volcano: 0.0025, mountain: 0.0022, beach: 0.0019, future: 0.0024 }[activeTrack] || 0.0026;
    scene.fog.density = fogDensity;

    const trackBuildGroup=trackGroup;
    const groundMat=material(activeTheme.ground,.985,.005);
    const ground = addMesh(trackGroup,new T.PlaneGeometry(1100,1100),groundMat,0,-5,0);
    ground.rotation.x = -Math.PI/2;
    const terrainKey=activeTrack==="beach"?"sand":(["jungle","temple","mountain"].includes(activeTrack)?"forest":"asphalt");
    const terrainTint={jungle:0xc8d7b4,temple:0xb9a98b,beach:0xf8e6c6,volcano:0x80727a,future:0x9caabd,neon:0x77769b,mountain:0xb9c9b0}[activeTrack];
    PBR.loadPbrMaps(T,terrainKey,72,72,renderer.capabilities.getMaxAnisotropy()).then(maps=>{
      if(trackGroup!==trackBuildGroup)return;
      PBR.applyPbrMaps(groundMat,maps);groundMat.roughness=.985;groundMat.metalness=.005;groundMat.color.setHex(terrainTint);
    });
    if (activeTrack === "beach") {
      const sea = addMesh(trackGroup,new T.PlaneGeometry(600,600),material(activeTheme.water,.35,.08,{roughness:.24}),235,-3.8,20);
      sea.rotation.x = -Math.PI/2;
    }
    if (activeTrack === "volcano") {
      const lava = addMesh(trackGroup,new T.PlaneGeometry(360,220),new T.MeshStandardMaterial({color:0x661b20,emissive:0xff391c,emissiveIntensity:.72,roughness:.7}),-190,-3.7,-35);
      lava.rotation.x=-Math.PI/2;
    }

    const steps = 420, half = 10.5, verts = [], uvs = [], indices = [];
    const leftPts = [], rightPts = [];
    for (let i=0;i<=steps;i++) {
      const t=i/steps, p=curve.getPointAt(t), tan=curve.getTangentAt(t).normalize();
      const side=new V().crossVectors(tan,tmpUp).normalize();
      const l=p.clone().addScaledVector(side,-half), r=p.clone().addScaledVector(side,half);
      leftPts.push(l); rightPts.push(r);
      verts.push(l.x,l.y+.08,l.z,r.x,r.y+.08,r.z);
      uvs.push(0,t*24,1,t*24);
      if (i<steps) {
        const a=i*2,b=a+1,c=a+2,d=a+3;
        indices.push(a,b,c,b,d,c);
      }
    }
    const roadGeo=new T.BufferGeometry();
    roadGeo.setAttribute("position",new T.Float32BufferAttribute(verts,3));
    roadGeo.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));
    roadGeo.setIndex(indices); roadGeo.computeVertexNormals();
    const roadMat=material(activeTheme.road,.965,.015);
    const road=addMesh(trackGroup,roadGeo,roadMat);
    road.receiveShadow=true;
    PBR.loadPbrMaps(T,"asphalt",1,1,renderer.capabilities.getMaxAnisotropy()).then(maps=>{
      if(trackGroup!==trackBuildGroup){Object.values(maps).forEach(t=>t?.dispose?.());return;}
      PBR.applyPbrMaps(roadMat,maps);
      roadMat.roughness=.96;roadMat.metalness=.01;
      roadMat.color.setHex(activeTrack==="neon"?0xa8a5c7:0xd5d9de);
    });
    const edgeMat=material(activeTheme.glow,.32,.25,{emissive:activeTheme.glow,emissiveIntensity:activeTrack==="neon"?1.5:.34});
    const edgeLeft=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(leftPts),steps, .22, 7, false),edgeMat);
    const edgeRight=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rightPts),steps, .22, 7, false),edgeMat);
    trackGroup.add(edgeLeft,edgeRight);
    const curbMatA=material(activeTheme.curb,.55,.08), curbMatB=material(0xf5f5ee,.7,0);
    for(let i=0;i<steps;i+=5){
      const t=i/steps,p=curve.getPointAt(t),tan=curve.getTangentAt(t).normalize(),side=new V().crossVectors(tan,tmpUp).normalize(),angle=headingOf(tan);
      [-1,1].forEach((sgn)=>{
        const m=addMesh(trackGroup,new T.BoxGeometry(1.05,.23,2.1),Math.floor(i/5)%2?curbMatA:curbMatB);
        m.position.copy(p).addScaledVector(side,sgn*10.65);m.position.y+=.19;m.rotation.y=angle;
      });
      if(i%10===0){
        const line=addMesh(trackGroup,new T.BoxGeometry(.22,.045,4.2),material(0xf3f2d8,.9));
        line.position.copy(p);line.position.y+=.2;line.rotation.y=angle;
      }
    }
    const barrierMat=material(activeTrack==="volcano"?0x4b2830:0x435969,.45,.28);
    for(let i=0;i<steps;i+=10){
      const t=i/steps,p=curve.getPointAt(t),tan=curve.getTangentAt(t).normalize(),side=new V().crossVectors(tan,tmpUp).normalize(),angle=headingOf(tan);
      [-1,1].forEach(s=>{const rail=addMesh(trackGroup,new T.BoxGeometry(.65,1.15,4.6),barrierMat);rail.position.copy(p).addScaledVector(side,s*12.3);rail.position.y+=.8;rail.rotation.y=angle;});
    }
    buildScenery();
    buildTrackFeatures();
    buildRaceMarkers();
  }

  function buildRaceMarkers(){
    const start=pointOnTrack(0,0),line=new T.Group();
    line.position.copy(start.point);line.position.y+=.16;line.rotation.y=headingOf(start.tangent);trackGroup.add(line);
    const white=material(0xf5fbff,.55,.08,{emissive:0x9fefff,emissiveIntensity:.12});
    const dark=material(0x10182a,.65,.08);
    for(let i=0;i<16;i++)addMesh(line,new T.BoxGeometry(1.25,.1,.92),i%2?white:dark,-9.375+i*1.25,.05,0);
    [.25,.5,.75].forEach((t,index)=>{
      const p=curve.getPointAt(t),tan=curve.getTangentAt(t).normalize(),gate=new T.Group();
      gate.position.copy(p);gate.position.y+=.12;gate.rotation.y=headingOf(tan);trackGroup.add(gate);
      const tint=[0x48eaff,0xa77aff,0xff78cb][index];
      const m=material(tint,.25,.2,{emissive:tint,emissiveIntensity:.75});
      for(const x of [-9.7,9.7])addMesh(gate,new T.BoxGeometry(.24,3.8,.24),m,x,1.9,0);
      addMesh(gate,new T.BoxGeometry(19.6,.24,.28),m,0,3.8,0);
    });
  }

  function placeSide(t, sideSign, distance) {
    const p=curve.getPointAt(t),tan=curve.getTangentAt(t).normalize(),side=new V().crossVectors(tan,tmpUp).normalize();
    p.addScaledVector(side,sideSign*distance);
    return {p,tan,angle:headingOf(tan)};
  }
  function addPalm(parent,x,y,z,scale=1) {
    const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(scale);parent.add(g);
    const trunk=addMesh(g,new T.CylinderGeometry(.24,.48,6.6,7),material(0x79502d),0,3.3,0);
    trunk.rotation.z=.12;
    const leafMat=material(0x1e9149,.78,0,{side:T.DoubleSide});
    for(let i=0;i<7;i++){
      const leaf=addMesh(g,new T.ConeGeometry(.42,5.3,6),leafMat,0,6.6,0);
      leaf.rotation.z=Math.PI*.5 + i*Math.PI*2/7;
      leaf.rotation.x=.25*Math.sin(i);
    }
    addMesh(g,new T.SphereGeometry(.48,10,8),material(0x289c50),0,6.4,0);
  }
  function addTree(parent,x,y,z,scale=1,kind=0) {
    const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(scale);parent.add(g);
    const trunk=addMesh(g,new T.CylinderGeometry(.35,.52,5.4,7),material(kind===1?0x776044:0x765034),0,2.7,0);
    if(kind===1){
      for(let j=0;j<3;j++) addMesh(g,new T.ConeGeometry(2.9-j*.42,4.2,7),material(j%2?0x39734b:0x4a9253),0,4.6+j*1.6,0);
    }else{
      addMesh(g,new T.SphereGeometry(3.1,10,8),material(kind===2?0x397b48:0x25874b),0,6.0,0);
      addMesh(g,new T.SphereGeometry(2.1,10,8),material(0x57ae4f),1.1,7.3,.5);
    }
  }
  function addTemple(parent,x,y,z,scale=1) {
    const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(scale);parent.add(g);
    const stone=material(0xb69b69,.86), dark=material(0x715b47,.9);
    addMesh(g,new T.BoxGeometry(8,1.1,5),stone,0,.55,0);
    for(let xx of [-3,3]) for(let zz of [-1.6,1.6]) addMesh(g,new T.CylinderGeometry(.42,.52,5,8),stone,xx,3.6,zz);
    addMesh(g,new T.BoxGeometry(8.7,1.15,5.7),stone,0,6.2,0);
    addMesh(g,new T.ConeGeometry(4.2,3.1,4),dark,0,8.1,0);
  }
  function addBuilding(parent,x,y,z,scale=1,color=0x5e718f) {
    const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(scale);parent.add(g);
    const h=12+scale*7, w=6+scale*2, d=6+scale*2;
    addMesh(g,new T.BoxGeometry(w,h,d),material(color,.45,.28),0,h/2,0);
    const glass=material(0x8cf5ff,.22,.35,{emissive:0x1b8fae,emissiveIntensity:.35});
    for(let yv=2;yv<h-1;yv+=2.6){
      addMesh(g,new T.BoxGeometry(w+.05,.32,d+.06),glass,0,yv,0);
    }
    addMesh(g,new T.BoxGeometry(w+1,.35,d+1),material(0x26354f,.4,.35),0,h+.16,0);
  }
  function buildScenery() {
    const theme=activeTrack;
    const count=82;
    for(let i=0;i<count;i++){
      const t=(i+.23)/count, side=i%2?1:-1, distance=18+rand(i+8)*28, loc=placeSide(t,side,distance);
      const parent=trackGroup;
      if(theme==="jungle"){
        if(i%3===0)addPalm(parent,loc.p.x,loc.p.y,loc.p.z,.72+rand(i)*.55);
        else addTree(parent,loc.p.x,loc.p.y,loc.p.z,.75+rand(i)*.6,i%4===0?2:0);
        if(i%9===0){const ruin=addMesh(parent,new T.BoxGeometry(2.3,3.5,2.3),material(0x796c52),loc.p.x,loc.p.y+1.6,loc.p.z);ruin.rotation.y=rand(i)*2;}
      }else if(theme==="temple"){
        if(i%4===0)addTemple(parent,loc.p.x,loc.p.y,loc.p.z,.55+rand(i)*.25);
        else{addTree(parent,loc.p.x,loc.p.y,loc.p.z,1.05,i%3?1:0);if(i%3===0)addMesh(parent,new T.BoxGeometry(2,5,2),material(0xb99d69),loc.p.x,loc.p.y+2.5,loc.p.z);}
      }else if(theme==="beach"){
        if(i%2===0)addPalm(parent,loc.p.x,loc.p.y,loc.p.z,.85+rand(i)*.6);
        else{addMesh(parent,new T.DodecahedronGeometry(2.2,0),material(0xc0ad83),loc.p.x,loc.p.y+1,loc.p.z);if(i%5===0)addMesh(parent,new T.CylinderGeometry(1.2,.9,1,10),material(0xff7c9f),loc.p.x+3,loc.p.y+.6,loc.p.z);}
      }else if(theme==="volcano"){
        const rock=addMesh(parent,new T.DodecahedronGeometry(3+rand(i)*3,1),material(i%2?0x3d333b:0x594049),loc.p.x,loc.p.y+1,loc.p.z);rock.rotation.set(rand(i)*2,rand(i+2)*3,rand(i+5));
        if(i%5===0){const lava=addMesh(parent,new T.ConeGeometry(1.2,4,7),new T.MeshStandardMaterial({color:0xff5530,emissive:0xff3517,emissiveIntensity:1.6}),loc.p.x,loc.p.y+2,loc.p.z);lava.rotation.z=.2;}
      }else if(theme==="future"||theme==="neon"){
        addBuilding(parent,loc.p.x,loc.p.y,loc.p.z,.8+rand(i)*1.3,theme==="neon"?0x302c58:0x526d92);
        if(i%4===0){const pole=addMesh(parent,new T.CylinderGeometry(.13,.2,9,8),material(activeTheme.glow,.3,.2,{emissive:activeTheme.glow,emissiveIntensity:1.4}),loc.p.x+4,loc.p.y+4,loc.p.z);pole.rotation.z=.1;}
      }else{
        addTree(parent,loc.p.x,loc.p.y,loc.p.z,.8+rand(i)*.7,1);
        if(i%3===0){const b=addMesh(parent,new T.BoxGeometry(7,1.1,4),material(0x7d8f90),loc.p.x,loc.p.y+5,loc.p.z);b.rotation.y=loc.angle;}
        if(i%7===0)addMesh(parent,new T.ConeGeometry(8,13,7),material(0x78979c),loc.p.x+16,loc.p.y+7,loc.p.z-15);
      }
    }
    if(theme==="volcano"||theme==="mountain"){
      for(let i=0;i<13;i++){
        const x=(rand(i+90)-.5)*460,z=(rand(i+120)-.5)*460;
        const h=30+rand(i+130)*55;
        addMesh(trackGroup,new T.ConeGeometry(22+rand(i+140)*18,h,7),material(theme==="volcano"?0x463341:0x8da7a3),x,h/2-2,z);
        if(theme==="volcano"&&i%3===0)addMesh(trackGroup,new T.ConeGeometry(5,9,8),new T.MeshStandardMaterial({color:0xff5b28,emissive:0xff3b16,emissiveIntensity:1.7}),x,h-1,z);
      }
    }
    if(theme==="neon"||theme==="future"){
      const archMat=material(activeTheme.glow,.25,.25,{emissive:activeTheme.glow,emissiveIntensity:1.9});
      for(let i=0;i<16;i++){
        const p=curve.getPointAt(i/16),tan=curve.getTangentAt(i/16).normalize(),side=new V().crossVectors(tan,tmpUp).normalize(),ang=headingOf(tan);
        const arch=new T.Group();arch.position.copy(p);arch.rotation.y=ang;trackGroup.add(arch);
        addMesh(arch,new T.BoxGeometry(.55,8,.55),archMat,-9,4,0);
        addMesh(arch,new T.BoxGeometry(.55,8,.55),archMat,9,4,0);
        addMesh(arch,new T.BoxGeometry(18,.55,.55),archMat,0,8,0);
      }
    }
  }
  function buildTrackFeatures() {
    const rampMat=material(0x687d8b,.42,.3,{emissive:activeTheme.glow,emissiveIntensity:.2});
    [0.19,0.64].forEach((t,i)=>{
      const p=curve.getPointAt(t),tan=curve.getTangentAt(t).normalize(),ramp=addMesh(trackGroup,new T.BoxGeometry(9,1.05,9),rampMat,p.x,p.y+.35,p.z);
      ramp.rotation.y=headingOf(tan);ramp.rotation.x=.16;
      const strip=addMesh(trackGroup,new T.BoxGeometry(9.2,.12,1.1),material(activeTheme.curb,.3,.15,{emissive:activeTheme.curb,emissiveIntensity:.8}));
      strip.position.copy(p).add(new V(0,.92,0));strip.rotation.y=headingOf(tan);
      ramps.push({t,distance:t*trackLength,mesh:ramp});
    });
    [.27,.59,.88].forEach((t,i)=>{
      const lane=[0,-4.2,4.2][i],loc=pointOnTrack(t*trackLength,lane),group=new T.Group();
      group.position.copy(loc.point);group.position.y+=.2;group.rotation.y=headingOf(loc.tangent);trackGroup.add(group);
      const tint=[0x42eaff,0x9d68ff,0xff68ca][i];
      const glow=material(tint,.24,.25,{emissive:tint,emissiveIntensity:.85});
      const dark=material(0x13263d,.42,.3);
      addMesh(group,new T.BoxGeometry(7.2,.14,4.4),dark,0,0,0);
      for(let n=-2;n<=2;n++)addMesh(group,new T.BoxGeometry(.42,.12,3.65),glow,n*1.12,.1,0);
      addMesh(group,new T.BoxGeometry(7.4,.1,.2),glow,0,.12,-2.05);
      addMesh(group,new T.BoxGeometry(7.4,.1,.2),glow,0,.12,2.05);
      const arrows=[];
      for(let n=-1;n<=1;n++){const arrow=addMesh(group,new T.ConeGeometry(.34,.72,3),glow,n*1.8,.22,-.15);arrow.rotation.x=Math.PI/2;arrows.push(arrow);}
      boostPads.push({group,t,lane,distance:t*trackLength,glow,arrows,playerLap:-1,hits:new Set()});
    });
    const obstacleFractions=mode==="challenge"?[.075,.16,.28,.34,.47,.56,.69,.78,.9,.95]:[.105,.34,.47,.78,.9];
    obstacleFractions.forEach((t,i)=>{
      const lane=(i%2===0?-1:1)*(2.4+(i%3)*1.4),loc=pointOnTrack(t*trackLength,lane);
      const obj=addMesh(trackGroup,new T.CylinderGeometry(.8,1,1.7,8),material(i%2?0xff7e34:0xffd34d,.62,.1,{emissive:0x6c2410,emissiveIntensity:.25}),loc.point.x,loc.point.y+1,loc.point.z);
      obj.userData.baseY=loc.point.y+1;obj.userData.t=t;
      hazards.push({mesh:obj,t,lane,hit:false,lap:-1});
    });
    for(let i=0;i<11;i++){
      const t=(.075+i*.087)%1,lane=[-5,0,5][i%3],loc=pointOnTrack(t*trackLength,lane);
      const g=new T.Group();g.position.copy(loc.point);g.position.y+=2.7;trackGroup.add(g);
      const box=addMesh(g,new T.BoxGeometry(1.7,1.7,1.7),material([0x4deaff,0xffe25a,0xff78d3,0x8fff7a][i%4],.24,.3,{emissive:[0x159dbd,0x9b7018,0x9e2772,0x317d27][i%4],emissiveIntensity:.65}));
      const ring=addMesh(g,new T.TorusGeometry(1.25,.1,8,24),material(0xffffff,.25,.2,{emissive:0xffffff,emissiveIntensity:.5}));
      ring.rotation.x=Math.PI/2;
      items.push({group:g,box,active:true,t,lane,baseY:loc.point.y+2.7,respawn:0});
    }
    [.42,.82].forEach((t,i)=>{
      const lane=i===0?-7:7,loc=pointOnTrack(t*trackLength,lane),gate=new T.Group();gate.position.copy(loc.point);gate.position.y+=.15;gate.rotation.y=headingOf(loc.tangent);trackGroup.add(gate);
      const glowMat=material(activeTheme.glow,.22,.2,{emissive:activeTheme.glow,emissiveIntensity:1.55});
      addMesh(gate,new T.BoxGeometry(.42,5,.42),glowMat,-2.3,2.5,0);addMesh(gate,new T.BoxGeometry(.42,5,.42),glowMat,2.3,2.5,0);addMesh(gate,new T.BoxGeometry(5,.42,.42),glowMat,0,5,0);
      addMesh(gate,new T.BoxGeometry(2.4,.45,.28),material(0xffffff,.2,.1,{emissive:0xffffff,emissiveIntensity:.7}),0,5.8,0);
      shortcuts.push({t,lane,distance:t*trackLength,lap:-1,gate});
    });
  }

  function createKart(index, pilotIndex, isPlayer) {
    const data=kartData[index%kartData.length],group=new T.Group();
    const bodyMat=new T.MeshPhysicalMaterial({color:isPlayer?getPaint():data.body,roughness:.19,metalness:.58,clearcoat:1,clearcoatRoughness:.075});
    const accentMat=new T.MeshPhysicalMaterial({color:isPlayer?getTrim():data.trim,roughness:.22,metalness:.68,clearcoat:.78,clearcoatRoughness:.12,emissive:isPlayer?getTrim():data.trim,emissiveIntensity:.1});
    const darkMat=material(0x202431,.82,.08),rubber=material(0x101116,.985,.005),rimMat=new T.MeshPhysicalMaterial({color:getWheelColor(),roughness:.135,metalness:.94,clearcoat:.55,clearcoatRoughness:.1}),seatMat=new T.MeshPhysicalMaterial({color:0x121827,roughness:.86,metalness:.02,clearcoat:.08,clearcoatRoughness:.75});
    const w=data.width,l=data.length;
    const frontLampMat=material(0xeaffff,.2,.12,{emissive:0xb8f7ff,emissiveIntensity:1.65});
    const rearLampMat=material(0xff426a,.24,.05,{emissive:0xff123d,emissiveIntensity:1.35});
    const bodyGroup=BODY.createKartBody(T,{width:w,length:l,index:index%12,bodyMat,accentMat,darkMat,lampMat:frontLampMat,rearLampMat});
    group.add(bodyGroup);
    const seat=addMesh(group,new T.CapsuleGeometry(.34,.48,4,10),seatMat,0,.99,-.22);seat.scale.set(1,.78,1.08);
    const seatBack=addMesh(group,new T.CapsuleGeometry(.3,.42,4,10),seatMat,0,1.15,-.49);seatBack.scale.set(1,.82,.42);
    const driver=new T.Group();group.add(driver);
    const pilot=pilots[(isPlayer?getPilot():pilotIndex)%pilots.length];
    const suitMat=material(pilot.suit,.62,.12),helmetMat=new T.MeshPhysicalMaterial({color:pilot.helmet,roughness:.2,metalness:.34,clearcoat:1,clearcoatRoughness:.1});
    const visorMat=new T.MeshPhysicalMaterial({color:0x61eaff,roughness:.12,metalness:.45,transparent:true,opacity:.78,clearcoat:1});
    const torso=addMesh(driver,new T.SphereGeometry(.43,20,16),suitMat,0,1.35,-.25);torso.scale.set(.9,1.25,.78);
    addMesh(driver,new T.SphereGeometry(.16,12,10),material(0xffc28e,.78),0,1.72,-.25);
    const helmet=addMesh(driver,new T.SphereGeometry(.48,24,18),helmetMat,0,2.02,-.2);helmet.scale.set(1.05,.95,1.08);
    const visor=addMesh(driver,new T.SphereGeometry(.35,20,14),visorMat,0,1.99,.105);visor.scale.set(1,.48,.34);
    const shoulderL=addMesh(driver,new T.SphereGeometry(.23,14,10),suitMat,-.39,1.52,-.18);shoulderL.scale.set(1,.9,1);
    const shoulderR=addMesh(driver,new T.SphereGeometry(.23,14,10),suitMat,.39,1.52,-.18);shoulderR.scale.set(1,.9,1);
    const armL=addMesh(driver,new T.CapsuleGeometry(.105,.38,4,8),suitMat,-.43,1.28,.04);armL.rotation.z=-.42;
    const armR=addMesh(driver,new T.CapsuleGeometry(.105,.38,4,8),suitMat,.43,1.28,.04);armR.rotation.z=.42;
    const gloves=material(0x101827,.45,.25);addMesh(driver,new T.SphereGeometry(.12,12,8),gloves,-.49,1.08,.22);addMesh(driver,new T.SphereGeometry(.12,12,8),gloves,.49,1.08,.22);
    const wheelRim=addMesh(group,new T.TorusGeometry(.24,.045,8,24),material(0xbdeeff,.2,.8),0,1.16,.5);wheelRim.rotation.x=.8;
    addMesh(group,new T.BoxGeometry(.07,.07,.45),darkMat,0,1.16,.5);
    const wheelGroup=[];
    for(const x of [-w*.58,w*.58]) for(const z of [-l*.34,l*.34]){
      const wg=new T.Group();wg.position.set(x,.48,z);wg.userData.front=z>0;group.add(wg);
      const tire=addMesh(wg,new T.CylinderGeometry(.53,.53,.36,28),rubber);tire.rotation.z=Math.PI/2;
      const rim=addMesh(wg,new T.CylinderGeometry(.29,.29,.385,24),rimMat);rim.rotation.z=Math.PI/2;
      const hub=addMesh(wg,new T.CylinderGeometry(.12,.12,.4,16),accentMat);hub.rotation.z=Math.PI/2;
      const rimLip=addMesh(wg,new T.TorusGeometry(.255,.022,7,28),rimMat,Math.sign(x)*.19,0,0);rimLip.rotation.y=Math.PI/2;
      const spokeGeo=new T.CylinderGeometry(.022,.03,.235,8);
      for(let n=0;n<5;n++){
        const a=n*Math.PI*2/5;
        const spoke=addMesh(wg,spokeGeo,rimMat,Math.sign(x)*.19,Math.cos(a)*.125,Math.sin(a)*.125);
        spoke.rotation.x=a;
      }
      wheelGroup.push(wg);
    }
    const spoiler=bodyGroup.userData.rearWing;
    if(isPlayer){
      const pattern=$("kartPattern")?.value||"stripe";
      if(pattern==="classic")spoiler.visible=false;
      if(pattern==="wing")spoiler.scale.x=1.14;
      if(pattern==="stripe")for(const side of [-1,1]){
        const stripeCurve=new T.CatmullRomCurve3([
          new T.Vector3(side*w*.105,.79,l*.1),new T.Vector3(side*w*.14,.815,l*.27),new T.Vector3(side*w*.18,.77,l*.48)
        ]);
        addMesh(group,new T.TubeGeometry(stripeCurve,16,.018,5,false),accentMat);
      }
    }
    const flames=[];
    for(const x of [-.42,.42]){
      const flame=addMesh(group,new T.ConeGeometry(.22,.95,9),new T.MeshBasicMaterial({color:0x5af6ff,transparent:true,opacity:.8}),x,.78,-l*.56);
      flame.rotation.x=-Math.PI/2;flame.visible=false;flames.push(flame);
    }
    let shieldFx=null;
    if(isPlayer){
      shieldFx=addMesh(group,new T.TorusGeometry(1.62,.075,10,40),new T.MeshPhysicalMaterial({color:0x66eaff,roughness:.18,metalness:.18,transparent:true,opacity:.58,emissive:0x19bfff,emissiveIntensity:.8}));
      shieldFx.rotation.x=Math.PI/2;shieldFx.position.y=1.42;shieldFx.visible=false;
      const shieldHalo=addMesh(group,new T.SphereGeometry(1.48,20,16),new T.MeshBasicMaterial({color:0x32dfff,transparent:true,opacity:.075,side:T.DoubleSide}));
      shieldHalo.position.y=1.35;shieldHalo.visible=false;shieldFx.userData.halo=shieldHalo;
    }
    group.userData.wheels=wheelGroup;group.userData.driver=driver;group.userData.flames=flames;group.userData.bodyGroup=bodyGroup;group.userData.bodyMat=bodyMat;group.userData.rubberMat=rubber;group.userData.seatMat=seatMat;group.userData.isPlayer=isPlayer;group.userData.shieldFx=shieldFx;
    group.userData.baseY=.0;group.userData.name=data.name;
    return group;
  }
  function getPaint(){
    const value=localStorage.getItem("na-color")||"#00cfff";
    try{return new T.Color(value);}catch(e){return new T.Color(0x00cfff);}
  }
  function getTrim(){return new T.Color(kartData[Number(localStorage.getItem("na-car")||0)%12].trim);}
  function getWheelColor(){
    const style=$("wheelStyle")?.value||"sport";
    return style==="neon"?0x7af6ff:style==="offroad"?0xb2b4a8:0x8d9caa;
  }
  function getPilot(){return clamp(Number($("pilotSelect")?.value||0),0,pilots.length-1);}
  function addSpark(position,color=0xffdb55){
    const m=addMesh(scene,new T.SphereGeometry(.12,6,5),new T.MeshBasicMaterial({color}),position.x,position.y,position.z);
    sparks.push({mesh:m,life:.46,velocity:new V((rand(sparks.length+elapsed*10)-.5)*5,1+rand(sparks.length+8)*4,(rand(sparks.length+4)-.5)*5)});
    if(sparks.length>48){const old=sparks.shift();scene.remove(old.mesh);old.mesh.geometry.dispose();old.mesh.material.dispose();}
  }
  function clearKarts(){
    if(player){scene.remove(player);player=null;}
    racers.forEach(r=>scene.remove(r.mesh));racers=[];
    sparks.forEach(s=>{scene.remove(s.mesh);s.mesh.geometry.dispose();s.mesh.material.dispose();});sparks=[];
    items=[];hazards=[];ramps=[];shortcuts=[];boostPads=[];deployedTraps.length=0;
  }
  function makePauseLayer(){
    if($("kartPause"))return;
    const layer=document.createElement("div");layer.id="kartPause";layer.className="kart-pause";
    layer.innerHTML='<div class="kart-pause-card"><span>NEON APEX</span><h2>PAUSA</h2><button id="resumeKart">CONTINUAR</button><button id="quitKart">SALIR AL MENÚ</button></div>';
    $("race").appendChild(layer);
    $("resumeKart").onclick=()=>{paused=false;layer.classList.remove("show");lastFrame=0;raf=requestAnimationFrame(loop);};
    $("quitKart").onclick=exitRace;
  }
  function updateTrackUnlocks(){
    const wins=Number(localStorage.getItem("na-wins")||0),select=$("track");
    if(!select)return;
    const unlocked=Math.min(7,Math.max(3,3+wins));
    [...select.options].forEach((opt,i)=>{opt.disabled=i>=unlocked;opt.textContent=opt.textContent.replace(/ · BLOQUEADO$/,"");if(i>=unlocked)opt.textContent+=" · BLOQUEADO";});
    window.dispatchEvent(new Event("na:tracks-updated"));
  }
  function launchRace(){
    if(!renderer)return;
    mode=$("gameMode")?.value||"quick";
    if(mode!=="cup"&&mode!=="tournament")cupRound=0;
    activeTrack=$("track")?.value||"jungle";
    raceLaps=clamp(Number($("raceLaps")?.value||3),1,5);
    clearKarts();
    buildTrack(activeTrack);
    const selected=clamp(Number(localStorage.getItem("na-car")||0),0,11);
    player=createKart(selected,getPilot(),true);scene.add(player);
    const diff=$("difficulty")?.value||"pro";
    const aiFactor=diff==="rookie"?.79:diff==="elite"?.93:.86;
    const rivalCount=mode==="time"?0:7;
    const lanes=[-6,-4,-2,2,4,6,-5];
    for(let i=0;i<rivalCount;i++){
      const kartIndex=(selected+i+1)%12;
      const mesh=createKart(kartIndex,(i+1)%8,false);scene.add(mesh);
      racers.push({mesh,progress:-8-i*4.6,speed:0,baseSpeed:kartData[kartIndex].max*aiFactor+(rand(i+7)-.5)*(diff==="elite"?2.8:3.8),accel:kartData[kartIndex].accel*.92,grip:kartData[kartIndex].grip,lane:lanes[i],targetLane:lanes[i],slow:0,boost:0,shield:0,lap:0,index:i,aggression:.62+rand(i+41)*.82,think:rand(i+91)*1.5,mistakeCooldown:7+rand(i+13)*15,shortcutCooldown:0,itemCooldown:0,caution:.72+rand(i+21)*.55,collisionCooldown:0});
    }
    elapsed=0;countdown=3.0;lastCountdownValue=3;goTimer=0;cameraCollisionTimer=0;totalProgress=0;speed=0;nitro=100;applyKartSurfaceMaps();turboAudioActive=false;lateral=0;lateralVelocity=0;suspensionClock=0;collisionCooldown=0;playerSlowTimer=0;lapIndex=0;lapStartTime=0;lastLapTime=0;nextCheckpointDistance=trackLength*.25;driftCharge=0;driftBoost=0;jumpVelocity=0;jumpHeight=0;jumpCooldown=0;boostTimer=0;shieldTimer=0;heldItem="";itemCooldown=0;playerPos=1;gameOver=false;paused=false;running=true;lastFrame=0;
    hazards.forEach(h=>{h.hit=false;h.lap=-1;});
    items.forEach(item=>{item.active=true;item.group.visible=true;item.respawn=0;});
    $("race").classList.add("show");$("menu").style.display="none";$("result").classList.remove("show");$("kartPause")?.classList.remove("show");
    $("resultTitle") && ($("resultTitle").textContent="¡META!");
    $("countdown").classList.add("show");$("countdown").textContent="3";window.NAAudio?.sfx("countdown");
    $("timer").textContent="00:00.00";$("speed").textContent="000";$("place").textContent="01 / "+String(rivalCount+1).padStart(2,"0");
    $("progress").style.width="0%";$("nitroFill").style.width="100%";$("nitroPct").textContent="100%";
    $("raceTrack").textContent=activeTheme.name+" · "+raceLaps+" VUELTAS";
    $("lapCount") && ($("lapCount").textContent="VUELTA 1 / "+raceLaps);
    updateItemBadge();
    const startPos=pointOnTrack(0,0);
    player.position.copy(startPos.point);player.position.y+=.9;player.rotation.y=headingOf(startPos.tangent);
    camera.position.copy(startPos.point).add(new V(0,8,-17));camera.lookAt(startPos.point);
    camera.userData.naLookTarget=startPos.point.clone().addScaledVector(startPos.tangent,8).add(new V(0,2.2,0));
    if($("cameraModeButton"))$("cameraModeButton").textContent="CÁMARA · "+["CHASE","CLOSE","CINEMA"][cameraMode];
    clock.start();window.dispatchEvent(new CustomEvent("na:race-audio",{detail:{active:true}}));raf=requestAnimationFrame(loop);
  }
  function updateItemBadge(){
    const badge=$("itemBadge");
    if(badge){badge.textContent=heldItem?({boost:"TURBO",bubble:"BURBUJA",gust:"RÁFAGA",shield:"ESCUDO",trap:"TRAMPA"}[heldItem]||"OBJETO"):"SIN OBJETO";badge.dataset.item=heldItem||"none";}
  }
  function collectItem(item){
    if(heldItem||!item.active)return;
    window.NAAudio?.sfx("pickup");
    const choices=["boost","bubble","gust","shield","trap"];
    heldItem=choices[Math.floor(Math.random()*choices.length)];
    item.active=false;item.group.visible=false;item.respawn=12;
    updateItemBadge();
    if(window.NAToast)window.NAToast("OBJETO CONSEGUIDO: "+heldItem.toUpperCase());
  }
  function spawnTrap(progress,lane,owner){
    const loc=pointOnTrack(progress,lane),g=new T.Group();g.position.copy(loc.point);g.position.y+=.18;g.rotation.y=headingOf(loc.tangent);trackGroup.add(g);
    addMesh(g,new T.CylinderGeometry(.76,.86,.2,8),material(0x20243b,.48,.42,{emissive:0x5520a4,emissiveIntensity:.35}),0,.18,0);
    const spikesMat=material(0xff5d71,.25,.28,{emissive:0xff244d,emissiveIntensity:.75});
    for(let n=0;n<4;n++){const spike=addMesh(g,new T.ConeGeometry(.22,.72,5),spikesMat,Math.cos(n*Math.PI/2)*.42,.58,Math.sin(n*Math.PI/2)*.42);spike.rotation.z=Math.cos(n*Math.PI/2)*-.2;}
    const ring=addMesh(g,new T.TorusGeometry(.92,.055,7,24),material(0xff5a9a,.28,.22,{emissive:0xff357d,emissiveIntensity:.9}),0,.14,0);ring.rotation.x=Math.PI/2;
    deployedTraps.push({mesh:g,progress,lane,owner,life:18,hit:false});window.NAAudio?.sfx("trap");
  }
  function useItem(){
    if(!heldItem){if(window.NAToast)window.NAToast("PASA POR UNA CAJA PARA CONSEGUIR UN OBJETO");return;}
    window.NAAudio?.sfx("item");
    const used=heldItem;heldItem="";updateItemBadge();if(used==="boost")window.NAAudio?.sfx("boost");
    if(used==="boost"){boostTimer=2.2;nitro=Math.min(100,nitro+18);}
    if(used==="shield"){shieldTimer=7;}
    if(used==="bubble"){
      const target=racers.filter(r=>r.progress>totalProgress).sort((a,b)=>a.progress-b.progress)[0];
      if(target&&target.shield<=0){target.slow=Math.max(target.slow,3.2);for(let i=0;i<12;i++)addSpark(target.mesh.position.clone().add(new V(0,1,0)),0x70eaff);}
    }
    if(used==="gust"){
      const target=racers.filter(r=>r.progress>totalProgress).sort((a,b)=>a.progress-b.progress)[0];
      if(target&&target.shield<=0){target.slow=2.6;target.lane+=Math.sign(target.lane||1)*1.4;for(let i=0;i<9;i++)addSpark(target.mesh.position.clone(),0xc4a3ff);}
    }
    if(used==="trap")spawnTrap(Math.max(0,totalProgress-5),lateral,-1);
  }
  function doJump(){
    if(jumpHeight>.08){window.NAAudio?.sfx("jump");driftBoost=Math.max(driftBoost,1.25);nitro=Math.min(100,nitro+12);player.userData.driver.rotation.z=-.22;return;}
    if(speed>8&&jumpCooldown<=0){window.NAAudio?.sfx("jump");jumpVelocity=9.4;jumpCooldown=1.15;}
  }
  function vibrate(pattern=45){
    try{if(typeof navigator!=="undefined"&&typeof navigator.vibrate==="function"&&localStorage.getItem("na-vibration")!=="false")navigator.vibrate(pattern);}catch{}
  }
  function updatePlayer(dt){
    const data=kartData[clamp(Number(localStorage.getItem("na-car")||0),0,11)];
    const steering=clamp((input.right?1:0)-(input.left?1:0)+(input.gamepadSteer||0),-1,1);
    const accelerating=input.gas||input.gamepadGas;
    const braking=input.brake||input.gamepadBrake;
    const drifting=(input.drift||input.gamepadDrift)&&speed>9&&Math.abs(steering)>.045;
    const manualNitro=(input.nitro||input.gamepadNitro)&&nitro>.5;
    const boosting=manualNitro||boostTimer>0||driftBoost>0;
    if(boosting&&!turboAudioActive){window.NAAudio?.sfx("boost");turboAudioActive=true;}else if(!boosting)turboAudioActive=false;
    const grip=data.grip/12;
    if(accelerating)speed+=data.accel*dt;
    else speed-=(braking?27:2.5+speed*.06)*dt;
    if(braking)speed-=10*dt;
    if(boosting)speed+=(manualNitro?14:8.5)*dt;
    speed=clamp(speed,0,data.max*(boosting?1.2:1));
    if(playerSlowTimer>0){playerSlowTimer=Math.max(0,playerSlowTimer-dt);speed=Math.max(0,speed-4.6*dt);}
    if(manualNitro)nitro=Math.max(0,nitro-34*dt);
    else nitro=Math.min(100,nitro+(drifting?4.8:1.9)*dt);
    if(drifting){driftCharge=clamp(driftCharge+dt*(.85+Math.abs(steering)*.9),0,1.45);nitro=Math.min(100,nitro+dt*4.5);}
    else if(driftCharge>.36){driftBoost=1.05+driftCharge*.28;nitro=Math.min(100,nitro+driftCharge*10);driftCharge=0;window.NAAudio?.sfx("drift");}
    if(boostTimer>0)boostTimer=Math.max(0,boostTimer-dt);
    if(driftBoost>0){speed=Math.min(data.max*1.2,speed+9.5*dt);driftBoost=Math.max(0,driftBoost-dt);}
    if(shieldTimer>0)shieldTimer=Math.max(0,shieldTimer-dt);
    if(collisionCooldown>0)collisionCooldown=Math.max(0,collisionCooldown-dt);
    if(itemCooldown>0)itemCooldown-=dt;
    if(jumpCooldown>0)jumpCooldown-=dt;

    // Lateral inertia gives the kart controllable weight; drift reduces grip.
    const steerForce=steering*(2.1+speed*.17)*grip*(drifting?1.34:1);
    lateralVelocity+=steerForce*dt;
    lateralVelocity*=Math.exp(-dt*(drifting?1.05:3.9*grip));
    lateral+=lateralVelocity*dt;
    lateral=clamp(lateral,-8.8,8.8);
    if(Math.abs(lateral)>7.8){
      speed=Math.max(0,speed-dt*(4+Math.abs(lateralVelocity)*1.25));
      lateralVelocity*=-.42;
      if(collisionCooldown<=0){window.NAAudio?.sfx("hit");vibrate(38);collisionCooldown=.55;}
    }

    // Jump arc, landing impulse and ramp-triggered take-offs.
    if(jumpVelocity!==0||jumpHeight>0){
      const wasAirborne=jumpHeight>.08;
      jumpHeight=Math.max(0,jumpHeight+jumpVelocity*dt);
      jumpVelocity-=25*dt;
      if(jumpHeight===0){
        jumpVelocity=0;player.userData.driver.rotation.z=0;
        driftBoost=Math.max(driftBoost,.9);nitro=Math.min(100,nitro+9);
        if(wasAirborne){window.NAAudio?.sfx("jump");vibrate(22);}
      }
    }
    const previousProgress=totalProgress;
    totalProgress+=speed*dt;
    let mod=((totalProgress%trackLength)+trackLength)%trackLength;
    for(const ramp of ramps){
      const delta=Math.abs(mod-ramp.distance);
      if(delta<speed*dt+1.2&&jumpCooldown<=0&&speed>14){jumpVelocity=10.4;jumpCooldown=2.1;window.NAAudio?.sfx("jump");}
    }

    const lap=Math.floor(totalProgress/trackLength);
    for(const pad of boostPads){
      let diff=Math.abs(mod-pad.distance);diff=Math.min(diff,trackLength-diff);
      if(diff<speed*dt+1.55&&Math.abs(lateral-pad.lane)<3.5&&pad.playerLap!==lap){
        pad.playerLap=lap;boostTimer=Math.max(boostTimer,1.45);nitro=Math.min(100,nitro+14);
        window.NAAudio?.sfx("boost");
        for(let n=0;n<8;n++)addSpark(player.position.clone(),activeTheme.glow);
        if(window.NAToast)window.NAToast("ZONA TURBO · IMPULSO ACTIVADO");
      }
    }
    for(const h of hazards){
      let diff=Math.abs(mod-h.t*trackLength);diff=Math.min(diff,trackLength-diff);
      if(diff<3.6&&Math.abs(lateral-h.lane)<2.7&&h.lap!==lap){
        h.lap=lap;
        if(shieldTimer<=0){
          window.NAAudio?.sfx("hit");vibrate(70);speed*=.66;
          lateralVelocity+=Math.sign(lateral-h.lane||1)*3.1;
          for(let n=0;n<10;n++)addSpark(player.position.clone(),0xffa15c);
          collisionCooldown=Math.max(collisionCooldown,.45);
        }else window.NAAudio?.sfx("item");
      }
    }
    shortcuts.forEach(shortcut=>{
      let diff=Math.abs(mod-shortcut.distance);diff=Math.min(diff,trackLength-diff);
      if(diff<4.2&&Math.abs(lateral-shortcut.lane)<2.9&&shortcut.lap!==lap){
        shortcut.lap=lap;totalProgress+=16;nitro=Math.min(100,nitro+8);
        for(let n=0;n<14;n++)addSpark(player.position.clone(),activeTheme.glow);
        if(window.NAToast)window.NAToast("¡ATAJO SECRETO! +16 M");
      }
    });

    // Register checkpoints and lap crossings after shortcuts, so distance bonuses cannot skip them.
    while(totalProgress>=nextCheckpointDistance){
      nextCheckpointDistance+=trackLength*.25;
      window.NAAudio?.sfx("checkpoint");
    }
    const crossedLap=Math.floor(totalProgress/trackLength);
    while(lapIndex<crossedLap){
      lapIndex++;
      lastLapTime=Math.max(.01,elapsed-lapStartTime);
      lapStartTime=elapsed;
      const lapKey="na-kart-bestlap-"+activeTrack,trackBest=Number(localStorage.getItem(lapKey)||0);
      if(!trackBest||lastLapTime<trackBest)localStorage.setItem(lapKey,String(lastLapTime));
      if(!bestLap||lastLapTime<bestLap){bestLap=lastLapTime;localStorage.setItem("na-kart-best-lap",String(bestLap));}
      if(lapIndex<raceLaps){
        window.NAAudio?.sfx("checkpoint");
        if(window.NAToast)window.NAToast("VUELTA "+(lapIndex+1)+" / "+raceLaps+" · "+formatTime(lastLapTime));
      }
    }
    mod=((totalProgress%trackLength)+trackLength)%trackLength;
    items.forEach(item=>{
      if(item.respawn>0){item.respawn-=dt;if(item.respawn<=0){item.active=true;item.group.visible=true;}}
      if(item.active){let diff=Math.abs(mod-item.t*trackLength);diff=Math.min(diff,trackLength-diff);if(diff<4.2&&Math.abs(lateral-item.lane)<3.1)collectItem(item);}
    });

    // Dropped traps affect opponents on the track; the owner is immune.
    deployedTraps.forEach(trap=>{
      if(trap.hit||trap.owner===-1)return;
      if(Math.abs(totalProgress-trap.progress)<3.25&&Math.abs(lateral-trap.lane)<2.7){
        trap.hit=true;trap.mesh.visible=false;
        if(shieldTimer<=0){speed*=.58;lateralVelocity+=Math.sign(lateral-trap.lane||1)*3.4;window.NAAudio?.sfx("hit");vibrate(65);}
        else window.NAAudio?.sfx("item");
      }
    });

    // Kart-to-kart contact is resolved by longitudinal and lateral separation.
    if(collisionCooldown<=0){
      for(const rival of racers){
        const along=rival.progress-totalProgress,across=rival.lane-lateral;
        if(Math.abs(along)<3.45&&Math.abs(across)<2.25&&jumpHeight<1.1){
          collisionCooldown=.72;
          if(shieldTimer<=0){
            speed*=.79;lateralVelocity-=Math.sign(across||1)*3.8;rival.slow=Math.max(rival.slow,.65);
            window.NAAudio?.sfx("hit");vibrate(48);
            for(let n=0;n<7;n++)addSpark(player.position.clone().add(new V(0,.8,0)),0xffd26a);
          }else{rival.slow=Math.max(rival.slow,1.1);window.NAAudio?.sfx("item");}
          break;
        }
      }
    }

    suspensionClock+=dt*(4.2+speed*.22);
    const suspension=Math.sin(suspensionClock)*(.018+speed*.00055);
    player.userData.wheels.forEach((w,i)=>{
      w.rotation.x+=speed*dt*1.65;
      w.position.y=.48+Math.sin(suspensionClock+i*Math.PI)*(.018+speed*.00032);
      if(w.userData.front)w.rotation.y=-steering*.18;
    });
    if(player.userData.bodyGroup){
      player.userData.bodyGroup.position.y=suspension*.7;
      player.userData.bodyGroup.rotation.x=clamp((braking?.02:accelerating?-.012:0)+Math.sin(suspensionClock*2)*.004,-.03,.03);
    }
    window.NAAudio?.updateEngine(speed,accelerating,drifting,boosting);
    player.userData.flames.forEach(f=>{f.visible=boosting;f.scale.setScalar(boosting?.9+Math.random()*.55:.01);});
    player.userData.driver.rotation.z=drifting?-.2*steering:steering*-.035;
    const loc=pointOnTrack(totalProgress,lateral);
    player.position.copy(loc.point);player.position.y+=.78+jumpHeight+suspension;
    player.rotation.y=headingOf(loc.tangent)-steering*.14;
    player.rotation.x=clamp((braking?.035:accelerating?-.025:0)+Math.sin(suspensionClock*2)*.012,-.06,.06);
    player.rotation.z=drifting?-steering*.19:clamp(-lateralVelocity*.018,-.12,.12);
    const shieldFx=player.userData.shieldFx;
    if(shieldFx){const active=shieldTimer>0;shieldFx.visible=active;if(shieldFx.userData.halo)shieldFx.userData.halo.visible=active;shieldFx.rotation.y+=dt*1.8;if(active)shieldFx.material.opacity=.42+Math.sin(elapsed*9)*.14;}
    if(drifting&&elapsed-lastSpark>.085){lastSpark=elapsed;const p=player.position.clone().add(new V((rand(elapsed*100)-.5)*1.8,.22,-1.35));addSpark(p,Math.random()>.5?0x8ceeff:0xffdc71);}
    if(boosting&&elapsed-lastSpark>.08){lastSpark=elapsed;const p=player.position.clone().add(new V((Math.random()-.5)*1.2,.3,-1.8));addSpark(p,0x5cf5ff);}
    $("nitroFill").style.width=nitro+"%";$("nitroPct").textContent=Math.round(nitro)+"%";
  }
  function updateRivals(dt){
    racers.forEach((r,i)=>{
      if(r.shield>0)r.shield=Math.max(0,r.shield-dt);
      if(r.itemCooldown>0)r.itemCooldown=Math.max(0,r.itemCooldown-dt);
      if(r.shortcutCooldown>0)r.shortcutCooldown=Math.max(0,r.shortcutCooldown-dt);
      if(countdown<=0){
        if(r.collisionCooldown>0)r.collisionCooldown=Math.max(0,r.collisionCooldown-dt);
        let pace=Math.min(r.baseSpeed,r.speed+r.accel*dt);
        if(r.slow>0){r.slow=Math.max(0,r.slow-dt);pace*=.48;}
        if(r.boost>0){r.boost=Math.max(0,r.boost-dt);pace+=7.5;}
        const gap=totalProgress-r.progress;
        if(gap>18&&gap<95)pace+=Math.min(3.2,(gap-18)*.035)*r.aggression;
        if(gap>95)pace+=1.1*r.aggression;
        pace*=1+(r.aggression-1)*.025;

        // Brake before bends by comparing actual spline directions ahead.
        const here=pointOnTrack(r.progress).tangent;
        const ahead=pointOnTrack(r.progress+13).tangent;
        const bend=Math.acos(clamp(here.dot(ahead),-1,1));
        if(bend>.09)pace*=clamp(1-bend*(.72+(r.caution-.7)*.18)*(12/r.grip),.68,1);

        // A rare small driving mistake gives each rival a distinct, imperfect style.
        r.mistakeCooldown-=dt;
        if(r.mistakeCooldown<=0){
          r.mistakeCooldown=9+rand(i+Math.floor(elapsed*1.7))*18;
          if(rand(i*13+Math.floor(elapsed*2.3))>(.89+(r.caution-.7)*.11)){
            r.slow=Math.max(r.slow,.42+rand(i+elapsed)*.38);
            r.targetLane=clamp(r.lane+(rand(i+Math.floor(elapsed))*2-1)*2.1,-6.8,6.8);
          }
        }

        // Passing and obstacle avoidance use the actual lanes of nearby karts.
        r.think-=dt;
        if(r.think<=0){
          r.think=.8+rand(i+Math.floor(elapsed*3))*1.45;
          let blocked=false,blocker=null;
          for(const other of racers){
            if(other===r)continue;
            const d=other.progress-r.progress;
            if(Math.abs(d)<13&&Math.abs(other.lane-r.lane)<3.15){blocked=true;blocker=other;break;}
          }
          const playerGap=totalProgress-r.progress;
          const playerClose=Math.abs(playerGap)<13&&Math.abs(lateral-r.lane)<3.25;
          const hazardAhead=hazards.find(h=>{
            const d=((h.t*trackLength-(r.progress%trackLength))+trackLength)%trackLength;
            return d>0&&d<25&&Math.abs(h.lane-r.lane)<3.5;
          });
          const trapAhead=deployedTraps.find(t=>!t.hit&&t.owner!==i&&t.progress-r.progress>0&&t.progress-r.progress<22&&Math.abs(t.lane-r.lane)<3.3);
          if(blocked||playerClose||hazardAhead||trapAhead){
            const obstacleLane=hazardAhead?.lane??trapAhead?.lane??blocker?.lane??lateral;
            const options=[-6.5,-3.2,0,3.2,6.5].filter(v=>Math.abs(v-r.lane)>1.1);
            options.sort((x,y)=>{
              const scoreX=Math.abs(x-r.lane)+Math.max(0,3.5-Math.abs(x-obstacleLane))*3;
              const scoreY=Math.abs(y-r.lane)+Math.max(0,3.5-Math.abs(y-obstacleLane))*3;
              return scoreX-scoreY;
            });
            r.targetLane=options[0]??clamp(r.lane+(i%2?3:-3),-6.8,6.8);
            if(blocked&&r.aggression>.98)r.boost=Math.max(r.boost,.45);
            if(hazardAhead||trapAhead)pace*=.78;
          }else{
            const shortcutAhead=shortcuts.map(x=>({x,d:((x.distance-(r.progress%trackLength))+trackLength)%trackLength})).filter(x=>x.d>1&&x.d<20).sort((x,y)=>x.d-y.d)[0];
            const pickupAhead=items.map(x=>({x,d:((x.t*trackLength-(r.progress%trackLength))+trackLength)%trackLength})).filter(x=>x.x.active&&x.d>1&&x.d<14).sort((x,y)=>x.d-y.d)[0];
            if(shortcutAhead&&r.shortcutCooldown<=0)r.targetLane=shortcutAhead.x.lane;
            else if(pickupAhead&&r.itemCooldown<=0)r.targetLane=pickupAhead.x.lane;
            else if(Math.sin(elapsed*.55+i*1.7)>.5)r.targetLane=[-5.8,-2.8,2.8,5.8][(i+Math.floor(elapsed/3))%4];
            else r.targetLane=clamp((i%3-1)*2.4,-2.8,2.8);
          }
          if(Math.abs(gap)<10&&r.aggression>1.05)r.boost=Math.max(r.boost,.4);
        }
        r.lane+=(r.targetLane-r.lane)*Math.min(1,dt*(r.boost>0?2.9:1.75));
        r.lane=clamp(r.lane,-7.2,7.2);
        pace*=1+Math.sin(elapsed*1.3+i*2.2)*.012;
        const previous=r.progress;
        r.progress+=pace*dt;
        const rivalLap=Math.floor(r.progress/trackLength),rivalMod=((r.progress%trackLength)+trackLength)%trackLength;
        for(const pad of boostPads){
          let padDiff=Math.abs(rivalMod-pad.distance);padDiff=Math.min(padDiff,trackLength-padDiff);
          const hitKey=i+":"+rivalLap;
          if(padDiff<pace*dt+1.45&&Math.abs(r.lane-pad.lane)<3.5&&!pad.hits.has(hitKey)){
            pad.hits.add(hitKey);r.boost=Math.max(r.boost,1.35);
          }
        }

        // AI drivers take shortcut gates only when they have moved into the gate lane.
        if(r.shortcutCooldown<=0){
          for(const shortcut of shortcuts){
            const lapBase=Math.floor(previous/trackLength)*trackLength;
            let gateDistance=lapBase+shortcut.distance;
            if(gateDistance<=previous)gateDistance+=trackLength;
            if(gateDistance>previous&&gateDistance<=r.progress+1.1&&Math.abs(r.lane-shortcut.lane)<3){
              r.progress+=13;r.boost=Math.max(r.boost,.55);r.shortcutCooldown=4.5;break;
            }
          }
        }

        // AI karts collect the same live pickup boxes and share their respawn state.
        if(r.itemCooldown<=0){
          for(const item of items){
            const d=((item.t*trackLength-(previous%trackLength))+trackLength)%trackLength;
            if(item.active&&d<Math.max(2.2,pace*dt+1.2)&&Math.abs(r.lane-item.lane)<3.15){
              item.active=false;item.group.visible=false;item.respawn=13;r.itemCooldown=2.8;
              const choice=Math.floor(rand(i+Math.floor(elapsed*4)+13)*5);
              if(choice===0)r.boost=Math.max(r.boost,1.8);
              else if(choice===1)r.shield=3.8;
              else if(choice===2){
                const target=racers.filter(other=>other!==r&&other.progress>r.progress).sort((x,y)=>x.progress-y.progress)[0];
                if(target&&target.shield<=0)target.slow=Math.max(target.slow,2.1);
                else if(!target&&totalProgress>r.progress&&shieldTimer<=0){playerSlowTimer=Math.max(playerSlowTimer,1.8);for(let n=0;n<8;n++)addSpark(player.position.clone().add(new V(0,1,0)),0x70eaff);}
              }else if(choice===3)spawnTrap(Math.max(0,r.progress-4.5),r.lane,i);
              else r.boost=Math.max(r.boost,.9);
              window.NAAudio?.sfx("pickup");
              break;
            }
          }
        }

        // A placed trap slows any opponent that drives through its collision zone.
        for(const trap of deployedTraps){
          if(trap.hit||trap.owner===i)continue;
          if(Math.abs(r.progress-trap.progress)<3.1&&Math.abs(r.lane-trap.lane)<2.8){
            trap.hit=true;trap.mesh.visible=false;
            if(r.shield<=0)r.slow=Math.max(r.slow,2.8);
            break;
          }
        }
        r.speed=pace;
      }
      const loc=pointOnTrack(r.progress,r.lane);
      r.mesh.position.copy(loc.point);r.mesh.position.y+=.76+Math.sin(elapsed*5+i)*.025;
      r.mesh.rotation.y=headingOf(loc.tangent)+(r.targetLane-r.lane)*.04;
      r.mesh.rotation.z=clamp((r.targetLane-r.lane)*.035,-.14,.14);
      r.mesh.userData.wheels.forEach((w,j)=>{
        w.rotation.x+=r.speed*dt*1.35;
        w.position.y=.48+Math.sin(elapsed*5+i+j)*.018;
        if(w.userData.front)w.rotation.y=(r.targetLane-r.lane)*.08;
      });
      if(r.mesh.userData.bodyGroup){
        r.mesh.userData.bodyGroup.position.y=Math.sin(elapsed*5.2+i)*.012;
        r.mesh.userData.bodyGroup.rotation.x=Math.sin(elapsed*3+i)*.003;
      }
      r.mesh.userData.driver.rotation.z=Math.sin(elapsed*2.1+i)*.035;
    });
    // Rival-to-rival impacts resolve as small speed loss and lane separation.
    for(let i=0;i<racers.length;i++)for(let j=i+1;j<racers.length;j++){
      const a=racers[i],b=racers[j],along=b.progress-a.progress,across=b.lane-a.lane;
      if(Math.abs(along)<2.7&&Math.abs(across)<1.9&&a.collisionCooldown<=0&&b.collisionCooldown<=0){
        a.collisionCooldown=b.collisionCooldown=.72;
        a.slow=Math.max(a.slow,.42);b.slow=Math.max(b.slow,.42);
        const push=Math.sign(across||((i+j)%2?1:-1))*.42;
        a.lane=clamp(a.lane-push,-7,7);b.lane=clamp(b.lane+push,-7,7);
        const mid=a.mesh.position.clone().lerp(b.mesh.position,.5);
        addSpark(mid,0xffd16a);
      }
    }
  }
  function updateEffects(dt,time){
    hazards.forEach(h=>{h.mesh.rotation.y+=dt*.75;h.mesh.position.y=h.mesh.userData.baseY+Math.sin(time*2+h.t*20)*.16;});
    boostPads.forEach(pad=>{
      const pulse=.68+Math.sin(time*5+pad.t*20)*.27;
      pad.glow.emissiveIntensity=pulse;
      pad.arrows.forEach((arrow,i)=>{arrow.position.y=.2+Math.sin(time*4+i)*.08;});
    });
    items.forEach(it=>{it.group.rotation.y+=dt*1.5;it.group.position.y=it.baseY+Math.sin(time*2+it.t*20)*.4;if(it.active)it.box.rotation.x+=dt*.5;});
    deployedTraps.forEach((trap,index)=>{
      trap.life-=dt;
      if(trap.mesh.visible){trap.mesh.rotation.y+=dt*1.4;trap.mesh.children.forEach((child,j)=>{if(j>1)child.rotation.y+=dt*(j%2?1:-1);});}
      if(trap.life<=0){trackGroup.remove(trap.mesh);trap.mesh.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&!Array.isArray(o.material))o.material.dispose();});deployedTraps.splice(index,1);}
    });
    sparks.forEach((s,i)=>{s.life-=dt;s.mesh.position.addScaledVector(s.velocity,dt);s.velocity.y-=7*dt;s.mesh.scale.setScalar(Math.max(.02,s.life*1.8));if(s.life<=0){scene.remove(s.mesh);s.mesh.geometry.dispose();s.mesh.material.dispose();sparks.splice(i,1);}});
  }
  function updateCamera(dt){
    const loc=pointOnTrack(totalProgress,lateral);
    const modes=[{back:13.5,height:7.2,look:8,fov:66},{back:8.8,height:4.7,look:6,fov:72},{back:19,height:10.4,look:12,fov:63}];
    const setting=modes[cameraMode]||modes[0];
    const desired=player.position.clone().add(loc.tangent.clone().multiplyScalar(-setting.back)).add(new V(0,setting.height+speed*.018,0));
    const look=player.position.clone().addScaledVector(loc.tangent,setting.look).add(new V(0,2.2,0));
    cameraCollisionTimer-=dt;
    if(cameraCollisionTimer<=0){
      cameraCollisionTimer=.1;
      const rayDirection=desired.clone().sub(look),distance=rayDirection.length();
      rayDirection.normalize();cameraRay.set(look,rayDirection);cameraRay.far=distance;
      const blockers=trackGroup?cameraRay.intersectObjects(trackGroup.children,true):[];
      const hit=blockers.find(h=>h.distance>.9&&h.distance<distance-1.0);
      cameraSafePosition.copy(hit?look.clone().addScaledVector(rayDirection,Math.max(2.8,hit.distance-1.15)):desired);
    }
    camera.position.lerp(cameraSafePosition,1-Math.exp(-dt*6.2));
    const smoothLook=camera.userData.naLookTarget||(camera.userData.naLookTarget=look.clone());
    smoothLook.lerp(look,1-Math.exp(-dt*8.5));camera.lookAt(smoothLook);
    const wantedFov=setting.fov+(input.nitro||input.gamepadNitro||driftBoost>0?7:Math.min(5,speed*.055));
    camera.fov+=(wantedFov-camera.fov)*Math.min(1,dt*2.8);camera.updateProjectionMatrix();
  }
  function updateHUD(){
    const all=[{progress:totalProgress,id:0},...racers.map((r,i)=>({progress:r.progress,id:i+1}))].sort((a,b)=>b.progress-a.progress);
    playerPos=all.findIndex(r=>r.id===0)+1;
    const lap=Math.min(raceLaps,Math.floor(totalProgress/trackLength)+1);
    $("speed").textContent=String(Math.round(speed*3.6)).padStart(3,"0");
    $("place").textContent=String(playerPos).padStart(2,"0")+" / "+String(racers.length+1).padStart(2,"0");
    $("timer").textContent=formatTime(elapsed);
    $("progress").style.width=(Math.min(100,totalProgress/targetDistance*100))+"%";
    if($("lapCount"))$("lapCount").textContent="VUELTA "+lap+" / "+raceLaps;
  }
  function finishRace(){
    running=false;gameOver=true;cancelAnimationFrame(raf);
    const final=formatTime(elapsed),old=Number(localStorage.getItem("na-kart-best")||0);
    if(!old||elapsed<old){localStorage.setItem("na-kart-best",String(elapsed));localStorage.setItem("na-best",String(elapsed));}
    const wins=Number(localStorage.getItem("na-wins")||0);
    localStorage.setItem("na-races",String(Number(localStorage.getItem("na-races")||0)+1));
    if(playerPos===1)localStorage.setItem("na-wins",String(wins+1));
    localStorage.setItem("na-kart-best",String(Math.min(old||Infinity,elapsed)));
    if(mode==="cup"||mode==="tournament")cupPoints+=({1:15,2:12,3:10,4:8,5:6,6:4,7:2,8:1}[playerPos]||0);

    // Local, persistent race rewards (no purchases or external services).
    const coinReward=({1:150,2:115,3:90,4:70,5:55,6:40,7:30,8:20}[playerPos]||15)+(mode==="challenge"?25:0);
    const xpReward=({1:90,2:70,3:55,4:42,5:32,6:24,7:18,8:14}[playerPos]||10)+(raceLaps>3?15:0);
    const coins=Number(localStorage.getItem("na-coins")??2450)+coinReward;
    const xp=Number(localStorage.getItem("na-xp")??600)+xpReward;
    const level=1+Math.floor(xp/150);
    const trophies=Number(localStorage.getItem("na-trophies")||0)+(playerPos===1?1:0);
    localStorage.setItem("na-coins",String(coins));
    localStorage.setItem("na-xp",String(xp));
    localStorage.setItem("na-level",String(level));
    localStorage.setItem("na-trophies",String(trophies));
    if($("lobbyCoins"))$("lobbyCoins").textContent=coins.toLocaleString("es-ES");
    if($("lobbyLevel"))$("lobbyLevel").textContent=String(level).padStart(2,"0");
    window.dispatchEvent(new CustomEvent("na:progression",{detail:{coins,xp,level,trophies}}));

    const title=playerPos===1?"¡VICTORIA!":playerPos<=3?"¡BUENA CARRERA!":"¡SIGUIENTE RETO!";
    $("resultTitle") && ($("resultTitle").textContent=title);
    const lapSummary=lastLapTime>0?" · Última vuelta "+formatTime(lastLapTime):"";
    $("resultText").textContent="Puesto "+playerPos+" de "+(racers.length+1)+" · "+kartData[Number(localStorage.getItem("na-car")||0)].name+" · "+activeTheme.name+lapSummary+" · +"+coinReward+" ◆ · +"+xpReward+" XP"+((mode==="cup"||mode==="tournament")?" · PUNTOS: "+cupPoints:"")+".";
    if(player){player.userData.driver.rotation.z=playerPos===1?-.36:.24;player.rotation.z=playerPos===1?-.12:.06;}
    $("finalTime").textContent=final;
    const bestRaceTime=Math.min(old||Infinity,elapsed);
    $("bestTime").textContent=Number.isFinite(bestRaceTime)?formatTime(bestRaceTime):"—";
    const next=$("again");
    if((mode==="cup"||mode==="tournament")&&cupRound<2)next.textContent="SIGUIENTE PRUEBA  →";else next.textContent="VOLVER AL GARAJE";
    $("result").classList.add("show");
    window.NAAudio?.stopEngine();window.NAAudio?.sfx(playerPos===1?"win":"lose");
    if(playerPos===1&&window.NAToast)window.NAToast("¡VICTORIA! +"+coinReward+" CRÉDITOS · +"+xpReward+" XP");
    updateTrackUnlocks();
    window.NAUpdateGarageUnlocks?.();
    if($("profileRaces"))$("profileRaces").textContent=localStorage.getItem("na-races");
    if($("profileWins"))$("profileWins").textContent=localStorage.getItem("na-wins");
    if($("profileCoins"))$("profileCoins").textContent=coins.toLocaleString("es-ES");
    if($("profileLevel"))$("profileLevel").textContent=String(level);
    if($("profileTrophies"))$("profileTrophies").textContent=String(trophies);
  }
  function pollGamepad(){
    const pads=typeof navigator!=="undefined"&&navigator.getGamepads?navigator.getGamepads():[];
    const pad=Array.from(pads||[]).find(p=>p&&p.connected);
    if(!pad){
      input.gamepadSteer=0;input.gamepadGas=input.gamepadBrake=input.gamepadDrift=input.gamepadNitro=false;
      gamepadPrevButtons=[];return;
    }
    const button=n=>pad.buttons?.[n];
    const pressed=n=>!!(button(n)?.pressed||(button(n)?.value||0)>.55);
    const axis=pad.axes?.[0]||0;
    input.gamepadSteer=Math.abs(axis)>.13?clamp(axis,-1,1):0;
    input.gamepadGas=(button(7)?.value||0)>.12||pressed(7);
    input.gamepadBrake=(button(6)?.value||0)>.12||pressed(6);
    input.gamepadDrift=pressed(0);
    input.gamepadNitro=pressed(2)||pressed(5);
    const now=[0,1,2,3,9].map(pressed);
    if(now[1]&&!gamepadPrevButtons[1]&&running&&!paused)useItem();
    if(now[3]&&!gamepadPrevButtons[3]&&running&&!paused)doJump();
    if(now[4]&&!gamepadPrevButtons[4]&&running)resumeOrPause();
    gamepadPrevButtons=now;
  }
  function loop(now){
    raf=0;if(!running||paused)return;
    const dt=lastFrame?Math.min(.035,(now-lastFrame)/1000):.016;lastFrame=now;
    pollGamepad();
    if(countdown>0){
      countdown-=dt;
      const value=Math.max(1,Math.ceil(countdown));
      if(value!==lastCountdownValue&&countdown>0){lastCountdownValue=value;$("countdown").textContent=String(value);window.NAAudio?.sfx("countdown");}
      if(countdown<=0){$("countdown").textContent="¡YA!";goTimer=.55;window.NAAudio?.sfx("go");}
    }else{
      if(goTimer>0){goTimer=Math.max(0,goTimer-dt);if(goTimer===0)$("countdown").classList.remove("show");}
      elapsed+=dt;updatePlayer(dt);updateRivals(dt);
      if(totalProgress>=targetDistance){updateHUD();finishRace();return;}
    }
    updateEffects(dt,now*.001);updateCamera(dt);updateHUD();
    renderer.render(scene,camera);
    raf=requestAnimationFrame(loop);
  }
  function exitRace(){
    running=false;paused=false;gameOver=false;cancelAnimationFrame(raf);gamepadPrevButtons=[];
    $("race").classList.remove("show");$("result").classList.remove("show");$("kartPause")?.classList.remove("show");
    $("menu").style.display="block";input.left=input.right=input.gas=input.brake=input.drift=input.nitro=input.jump=input.item=false;input.gamepadSteer=0;input.gamepadGas=input.gamepadBrake=input.gamepadDrift=input.gamepadNitro=false;
  }
  function resumeOrPause(){
    if(!running||gameOver)return;
    paused=!paused;
    const layer=$("kartPause");
    if(layer)layer.classList.toggle("show",paused);
    if(paused)cancelAnimationFrame(raf);
    else{lastFrame=0;raf=requestAnimationFrame(loop);}
  }
  function nextOrExit(){
    if((mode==="cup"||mode==="tournament")&&cupRound<2){
      cupRound++;
      const select=$("track");
      const current=[...select.options].findIndex(opt=>opt.value===activeTrack);
      let next=-1;for(let step=1;step<select.options.length;step++){const candidate=(current+step)%select.options.length;if(!select.options[candidate].disabled){next=candidate;break;}}
      if(next>=0)select.selectedIndex=next;
      launchRace();
    }else exitRace();
  }
  $("start").onclick=()=>{cupRound=0;cupPoints=0;const go=()=>{launchRace();};if(window.NALoading)window.NALoading("PREPARANDO EL GRAND PRIX","CARGANDO CIRCUITO 3D · 8 KARTS",go);else go();};
  $("exit").onclick=exitRace;
  $("again").onclick=nextOrExit;
  $("pauseKart")?.addEventListener("click",resumeOrPause);
  $("cameraModeButton")?.addEventListener("click",()=>{
    cameraMode=(cameraMode+1)%3;
    $("cameraModeButton").textContent="CÁMARA · "+["CHASE","CLOSE","CINEMA"][cameraMode];
  });
  $("gameMode")?.addEventListener("change",e=>{mode=e.target.value;if(e.target.value==="time")$("difficulty").value="rookie";});
  $("track")?.addEventListener("change",updateTrackUnlocks);

  const defaultBindings={gas:["KeyW","ArrowUp"],brake:["KeyS","ArrowDown"],left:["KeyA","ArrowLeft"],right:["KeyD","ArrowRight"],drift:["Space"],nitro:["ShiftLeft","ShiftRight"],item:["KeyE","KeyQ"],jump:["KeyX"]};
  let controlBindings={...defaultBindings};
  try{
    const saved=JSON.parse(localStorage.getItem("na-keybindings")||"null");
    if(saved&&typeof saved==="object")for(const action of Object.keys(defaultBindings))if(Array.isArray(saved[action])&&saved[action].length)controlBindings[action]=saved[action].filter(k=>typeof k==="string").slice(0,2);
  }catch{}
  let rebindingAction="";
  const keyName=code=>({ArrowUp:"↑",ArrowDown:"↓",ArrowLeft:"←",ArrowRight:"→",Space:"ESPACIO",ShiftLeft:"SHIFT",ShiftRight:"SHIFT",ControlLeft:"CTRL",AltLeft:"ALT"}[code]||code.replace(/^Key/,"").replace(/^Digit/,""));
  function updateBindingButtons(){
    document.querySelectorAll("[data-bind-control]").forEach(button=>{
      const action=button.dataset.bindControl;
      button.textContent=(button.dataset.label||action.toUpperCase())+": "+(rebindingAction===action?"PULSA UNA TECLA":(controlBindings[action]||[]).map(keyName).join(" / "));
    });
  }
  document.querySelectorAll("[data-bind-control]").forEach(button=>button.addEventListener("click",()=>{
    rebindingAction=button.dataset.bindControl;updateBindingButtons();
  }));
  function bindingMap(){
    const map={};
    Object.entries(controlBindings).forEach(([action,codes])=>codes.forEach(code=>map[code]=action));
    return map;
  }
  updateBindingButtons();
  window.addEventListener("keydown",e=>{
    const active=document.activeElement;
    if(!rebindingAction&&active&&(/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)||active.isContentEditable))return;
    if(rebindingAction){
      e.preventDefault();
      if(e.code==="Escape"){rebindingAction="";updateBindingButtons();return;}
      if(["Tab","Enter","Escape"].includes(e.code))return;
      controlBindings[rebindingAction]=[e.code];
      localStorage.setItem("na-keybindings",JSON.stringify(controlBindings));
      rebindingAction="";updateBindingButtons();return;
    }
    const action=bindingMap()[e.code];
    if(action){
      e.preventDefault();
      if(action==="item"){if(running&&!paused)useItem();return;}
      if(action==="jump"){if(running&&!paused)doJump();return;}
      input[action]=true;
    }
    if(e.code==="Escape"&&$("race").classList.contains("show")){e.preventDefault();resumeOrPause();}
  });
  window.addEventListener("keyup",e=>{
    const action=bindingMap()[e.code];
    if(action)input[action]=false;
  });
  const touchMap={left:"left",right:"right",gas:"gas",brake:"brake",driftTouch:"drift",nitroTouch:"nitro",itemTouch:"item",jumpTouch:"jump"};
  Object.entries(touchMap).forEach(([id,key])=>{
    const el=$(id);if(!el)return;
    const down=e=>{e.preventDefault();input[key]=true;el.classList.add("pressed");if(key==="item")useItem();if(key==="jump")doJump();};
    const up=e=>{if(e)e.preventDefault();input[key]=false;el.classList.remove("pressed");};
    el.addEventListener("pointerdown",down);["pointerup","pointercancel","pointerleave"].forEach(name=>el.addEventListener(name,up));
  });
  window.addEventListener("resize",()=>{
    if(!renderer)return;
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    const q=document.documentElement.dataset.quality||"standard";renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,q==="low"?.85:q==="high"?1.55:1.2));renderer.shadowMap.enabled=q==="high"&&innerWidth>850;renderer.setSize(innerWidth,innerHeight,false);
  });
  window.addEventListener("na:graphics",e=>{
    if(!renderer)return;const q=e.detail?.quality||"standard";
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,q==="low"?.85:q==="high"?1.55:1.2));
    renderer.shadowMap.enabled=q==="high"&&innerWidth>850;
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&running&&!paused)resumeOrPause();});
  makePauseLayer();
  const playButton=$("start");if(playButton){playButton.disabled=false;playButton.textContent="¡JUGAR GRAND PRIX!　 →";}
  $("pilotSelect")?.addEventListener("change",e=>localStorage.setItem("na-pilot",e.target.value));
  ["wheelStyle","kartPattern"].forEach(id=>$(id)?.addEventListener("change",e=>localStorage.setItem("na-"+id,e.target.value)));
  ["wheelStyle","kartPattern"].forEach(id=>{const el=$(id),saved=localStorage.getItem("na-"+id);if(el&&saved)el.value=saved;});
  const savedPilot=$("pilotSelect");if(savedPilot)savedPilot.value=localStorage.getItem("na-pilot")||"0";
  const lapsSelect=$("raceLaps");if(lapsSelect){const savedLaps=Number(localStorage.getItem("na-race-laps")||3);if([1,3,5].includes(savedLaps))lapsSelect.value=String(savedLaps);lapsSelect.addEventListener("change",e=>localStorage.setItem("na-race-laps",e.target.value));}
  updateTrackUnlocks();
  // Let the rest of the menu keep its profile/settings behavior, while replacing its race loop.
  window.NAKartGame={start:launchRace,exit:exitRace};
})();
