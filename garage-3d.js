// NEON APEX — interactive 3D garage preview
Promise.all([
  import("https://cdn.jsdelivr.net/npm/three@0.185.0/build/three.module.js"),
  import("./pbr-textures.js"),
  import("./kart-body.js")
]).then(([THREE, PBR, BODY]) => {
    const { Scene, PerspectiveCamera, WebGLRenderer, Color, Group, Mesh, BoxGeometry, CylinderGeometry, PlaneGeometry, TorusGeometry, SphereGeometry, MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, HemisphereLight, DirectionalLight, PointLight, Vector3, SRGBColorSpace, PCFSoftShadowMap } = THREE;
    const preview = document.getElementById("preview");
    const canvas = document.getElementById("garage3d");
    if (!preview || !canvas) return;

    const scene = new Scene();
    const camera = new PerspectiveCamera(35, 1, .1, 100);
    const renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: window.innerWidth > 650,
      powerPreference: "high-performance"
    });
    renderer.shadowMap.enabled = window.innerWidth > 700;
    renderer.shadowMap.type = PCFSoftShadowMap;
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, getQuality() === "low" ? 1 : 1.6));

    const hemi = new HemisphereLight(0xffe6c6, 0x123b3b, 1.8);
    scene.add(hemi);
    const keyLight = new DirectionalLight(0xffd18a, 4.3);
    keyLight.position.set(-10, 4.8, 9);
    keyLight.castShadow = window.innerWidth > 700;
    keyLight.shadow.mapSize.set(1024,1024);
    keyLight.shadow.radius=4;keyLight.shadow.bias=-0.00015;keyLight.shadow.normalBias=0.025;
    keyLight.shadow.camera.left=-12;keyLight.shadow.camera.right=12;keyLight.shadow.camera.top=12;keyLight.shadow.camera.bottom=-12;
    scene.add(keyLight);
    const sunsetFill = new PointLight(0xd99a45, 28, 38);
    sunsetFill.position.set(-9, 1.8, 11);
    scene.add(sunsetFill);
    const warmRim = new PointLight(0xffe0a0, 13, 24);
    warmRim.position.set(1, 4, 8);
    scene.add(warmRim);
    const rimLight = new PointLight(0x35d5c7, 26, 26);
    rimLight.position.set(5, 3, -3);
    scene.add(rimLight);
    const violetLight = new PointLight(0x2455b7, 18, 22);
    violetLight.position.set(-5, 2, -4);
    scene.add(violetLight);
    const pinkLight = new PointLight(0x087b59, 10, 18);
    pinkLight.position.set(4, 2, 5);
    scene.add(pinkLight);

    const ground = new Mesh(
      new PlaneGeometry(38, 38),
      new MeshStandardMaterial({ color: 0x123b3b, transparent: true, opacity: .64, roughness: .97, metalness: .025 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -.08;
    ground.receiveShadow = true;
    scene.add(ground);

    const platform = new Mesh(
      new CylinderGeometry(5.1, 5.1, .16, 96),
      new MeshPhysicalMaterial({ color: 0x183a3b, metalness: .62, roughness: .26, clearcoat:.55, clearcoatRoughness:.16 })
    );
    platform.position.y = -.02;
    platform.receiveShadow = true;platform.castShadow = true;
    scene.add(platform);

    const ring = new Mesh(
      new TorusGeometry(4.72, .045, 10, 112),
      new MeshBasicMaterial({ color: 0xd8ad58 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = .085;
    scene.add(ring);
    const outerRing=new Mesh(new TorusGeometry(5.02,.025,8,112),new MeshBasicMaterial({color:0xa45bff}));
    outerRing.rotation.x=Math.PI/2;outerRing.position.y=.045;scene.add(outerRing);

    const glow = new Mesh(
      new PlaneGeometry(4.4, 6.1),
      new MeshBasicMaterial({ color: 0x00aaff, transparent: true, opacity: .18, depthWrite: false })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = .09;
    scene.add(glow);

    const car = new Group();
    scene.add(car);
    const bodyMaterial = new MeshPhysicalMaterial({
      color: 0x00e5ff,
      metalness: .68,
      roughness: .19,
      clearcoat: 1,
      clearcoatRoughness: .075
    });
    const accentMaterial = new MeshStandardMaterial({
      color: 0x0b1524, metalness: .62, roughness: .42
    });
    const glassMaterial = new MeshPhysicalMaterial({
      color: 0x5edbff, metalness: .38, roughness: .075,
      transparent: true, opacity: .66, clearcoat: 1
    });
    const tireMaterial = new MeshStandardMaterial({
      color: 0x05080d, roughness: .985, metalness: .005
    });
    const rimMaterial = new MeshStandardMaterial({
      color: 0x9deaff, roughness: .13, metalness: .92,
      emissive: 0x164e79, emissiveIntensity: .35
    });
    const lampMaterial = new MeshStandardMaterial({
      color: 0xe9ffff, emissive: 0x00dfff, emissiveIntensity: 2.2
    });
    const decalMaterial = new MeshStandardMaterial({ color: 0x00e5ff, metalness: .48, roughness: .28, emissive: 0x003344, emissiveIntensity: .35 });
    const rearLampMaterial = new MeshStandardMaterial({
      color: 0xffd0e7, emissive: 0xff2e79, emissiveIntensity: 1.5
    });
    function addBox(parent, x, y, z, w, h, d, material, bevelScale = 0) {
      const mesh = new Mesh(new BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

    let bodyGroup = null, spoiler = null;
    const wheelAssemblies = [];
    function setBodyVariant(index) {
      if (bodyGroup) {
        car.remove(bodyGroup);
        bodyGroup.traverse(object => { if (object.geometry) object.geometry.dispose(); });
      }
      const size=BODY.getKartBodySize(index);
      bodyGroup = BODY.createKartBody(THREE, {
        width: size.width, length: size.length, index, wheelRadius: .53, wheelBase: size.length*.34,
        bodyMat: bodyMaterial, accentMat: rimMaterial, darkMat: accentMaterial,
        lampMat: lampMaterial, rearLampMat: rearLampMaterial
      });
      car.add(bodyGroup);
      spoiler = bodyGroup.userData.rearWing;
      wheelAssemblies.forEach(assembly => {
        const wheelX=assembly.side*size.width*.58;
        const wheelZ=(assembly.front?1:-1)*size.length*.34;
        assembly.parts.forEach(part=>part.mesh.position.set(wheelX+part.dx,.48+part.dy,wheelZ+part.dz));
      });
    }
    setBodyVariant(0);

    // Keep the open cockpit, driver and existing animated steering components.
    const pilotSuitMaterial = new MeshStandardMaterial({color:0x7b5bff,roughness:.7,metalness:.05});
    addBox(car,0,1.1,-.38,.72,.72,.58,pilotSuitMaterial);
    const leftArm=addBox(car,-.42,1.18,.03,.22,.48,.24,pilotSuitMaterial);leftArm.rotation.z=-.38;
    const rightArm=addBox(car,.42,1.18,.03,.22,.48,.24,pilotSuitMaterial);rightArm.rotation.z=.38;
    const driverHead = new Mesh(new SphereGeometry(.32, 20, 16), new MeshStandardMaterial({color:0xffd18c,roughness:.65}));
    driverHead.position.set(0,1.48,-.38);car.add(driverHead);
    const helmet = new Mesh(new SphereGeometry(.38, 20, 16), new MeshStandardMaterial({color:0xffdf55,roughness:.28,metalness:.18}));
    helmet.position.set(0,1.62,-.42);car.add(helmet);
    addBox(car,0,1.62,-.075,.5,.13,.06,glassMaterial);
    addBox(car,0,1.56,-.06,.53,.12,.08,lampMaterial);
    const steering = new Mesh(new TorusGeometry(.23,.05,8,24),rimMaterial);
    steering.position.set(0,1.22,.42);steering.rotation.x=.72;car.add(steering);
    const wheels = [], wheelRims = [];
    for (const x of [-1.02, 1.02]) {
      for (const z of [-.98, .98]) {
        const wheel = new Mesh(new CylinderGeometry(.53, .53, .36, 32), tireMaterial);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(x, .48, z);wheel.castShadow=true;wheel.receiveShadow=true;
        car.add(wheel);
        const assemblyParts=[wheel];
        const rim = new Mesh(new CylinderGeometry(.29, .29, .385, 28), rimMaterial);
        rim.rotation.z = Math.PI / 2;
        rim.position.copy(wheel.position);rim.castShadow=true;
        car.add(rim);wheelRims.push(rim);assemblyParts.push(rim);
        const hub = new Mesh(new CylinderGeometry(.12, .12, .4, 20), accentMaterial);
        hub.rotation.z = Math.PI / 2;
        hub.position.copy(wheel.position);hub.castShadow=true;
        car.add(hub);assemblyParts.push(hub);
        const lip = new Mesh(new TorusGeometry(.255,.022,7,28),rimMaterial);
        lip.rotation.y=Math.PI/2;lip.position.set(x+Math.sign(x)*.19,.48,z);car.add(lip);wheelRims.push(lip);assemblyParts.push(lip);
        const spokeGeometry=new CylinderGeometry(.022,.03,.235,8);
        for(let n=0;n<5;n++){
          const a=n*Math.PI*2/5;
          const spoke=new Mesh(spokeGeometry,rimMaterial);
          spoke.position.set(x+Math.sign(x)*.19,.48+Math.cos(a)*.125,z+Math.sin(a)*.125);
          spoke.rotation.x=a;spoke.castShadow=true;car.add(spoke);wheelRims.push(spoke);assemblyParts.push(spoke);
        }
        wheelAssemblies.push({
          side:Math.sign(x),front:z>0,
          parts:assemblyParts.map(mesh=>({mesh,dx:mesh.position.x-x,dy:mesh.position.y-.48,dz:mesh.position.z-z}))
        });
        wheels.push(wheel);
      }
    }
    // Sculpted kart details: bucket seat, side pods, exposed suspension and tread blocks.
    const seatMat=new MeshPhysicalMaterial({color:0x101827,roughness:.84,metalness:.025,clearcoat:.09,clearcoatRoughness:.72});
    const maxAniso=renderer.capabilities.getMaxAnisotropy();
    PBR.loadPbrMaps(THREE,"rubber",3,2,maxAniso).then(maps=>{
      PBR.applyPbrMaps(tireMaterial,{normalMap:maps.normalMap,roughnessMap:maps.roughnessMap,bumpMap:maps.bumpMap,bumpScale:.055});
      tireMaterial.normalScale.set(.2,.2);
    });
    PBR.loadPbrMaps(THREE,"leather",2,2,maxAniso).then(maps=>{
      PBR.applyPbrMaps(seatMat,{normalMap:maps.normalMap,roughnessMap:maps.roughnessMap,bumpMap:maps.bumpMap,bumpScale:.022});
      seatMat.normalScale.set(.2,.2);
    });
    PBR.loadPbrMaps(THREE,"asphalt",5,5,maxAniso).then(maps=>{
      PBR.applyPbrMaps(ground.material,maps);
      ground.material.color.setHex(0x7d8c9e);
    });
    addBox(car,0,.91,-.56,.82,.16,.9,seatMat);
    addBox(car,0,1.15,-.93,.78,.62,.18,seatMat);
    const steeringSpokes=new Group();car.add(steeringSpokes);
    addBox(steeringSpokes,0,1.22,.42,.045,.045,.42,accentMaterial);
    const seatBelt=addBox(car,0,1.08,-.42,.09,.04,.62,rearLampMaterial);seatBelt.rotation.x=-.3;
    const visorMat=new MeshPhysicalMaterial({color:0x66eaff,metalness:.55,roughness:.12,transparent:true,opacity:.72,clearcoat:1});
    const visor=new Mesh(new SphereGeometry(.3,20,12),visorMat);visor.scale.set(1,.34,.3);visor.position.set(0,1.64,-.08);car.add(visor);
    addBox(car,0,1.38,-.38,.55,.13,.48,accentMaterial);
    const leftGlove=new Mesh(new SphereGeometry(.13,12,10),accentMaterial);leftGlove.position.set(-.48,1.06,.22);car.add(leftGlove);
    const rightGlove=leftGlove.clone();rightGlove.position.x=.48;car.add(rightGlove);
    for(const x of [-.25,.25]){const exhaust=new Mesh(new CylinderGeometry(.09,.12,.34,12),rimMaterial);exhaust.rotation.x=Math.PI/2;exhaust.position.set(x,.72,-1.55);car.add(exhaust);}

    // The rear aerofoil is part of the shared sculpted body and remains customizable.
    const decals=new Group();car.add(decals);
    addBox(decals,-.58,.82,.12,.075,.035,2.2,decalMaterial);
    addBox(decals,.58,.82,.12,.075,.035,2.2,decalMaterial);
    const frontStripe=addBox(decals,0,.91,1.52,.12,.035,.68,decalMaterial);
    frontStripe.rotation.x=-.06;

    camera.position.set(6.7, 4.1, 7.4);
    camera.lookAt(0, .8, 0);

    let width = 1, height = 1, angle = .75, targetAngle = .75;
    let autoRotate = true, dragging = false, previousX = 0, lastTime = 0;
    let frame = 0, paintHex = "#00e5ff", variant = 0, inView = false;
    let reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("na-reduce-motion");
    const intro = document.getElementById("intro");
    const race = document.getElementById("race");
    function shouldRender() {
      return inView && !document.hidden &&
        (!intro || intro.classList.contains("hide")) &&
        (!race || !race.classList.contains("show")) &&
        !document.getElementById("na-openworld");
    }
    function syncRenderLoop() {
      if (shouldRender() && !frame) { lastTime = 0; frame = requestAnimationFrame(render); }
      else if (!shouldRender() && frame) { cancelAnimationFrame(frame); frame = 0; }
    }
    function applyMotionSetting() {
      reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("na-reduce-motion");
      syncRenderLoop();
    }

    function getQuality() {
      return document.documentElement.dataset.quality || "standard";
    }
    function syncSize() {
      const rect = preview.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const quality=getQuality();
      renderer.shadowMap.enabled=quality==="high"&&window.innerWidth>850;
      keyLight.castShadow=renderer.shadowMap.enabled;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === "low" ? 1 : quality === "high" ? 1.55 : 1.2));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    function paintFromSelection() {
      const value = getComputedStyle(preview).getPropertyValue("--car").trim() || "#00e5ff";
      try {
        bodyMaterial.color.set(value);
        bodyMaterial.emissive.set(value);
        bodyMaterial.emissiveIntensity = .055;
        paintHex = value;
      } catch { /* Leave the last valid paint if a color value is unavailable. */ }
    }
    function syncCustomization() {
      const wheelStyle=document.getElementById("wheelStyle")?.value||localStorage.getItem("na-wheelStyle")||"sport";
      const pattern=document.getElementById("kartPattern")?.value||localStorage.getItem("na-kartPattern")||"stripe";
      const decalColor=document.getElementById("decalColor")?.value||localStorage.getItem("na-decal-color")||"#00e5ff";
      try{decalMaterial.color.set(decalColor);decalMaterial.emissive.set(decalColor);}catch{}
      if(wheelStyle==="neon"){rimMaterial.color.set(0x7af6ff);rimMaterial.emissive.set(0x2bdfff);rimMaterial.emissiveIntensity=.9;}
      else if(wheelStyle==="offroad"){rimMaterial.color.set(0xb7b9a7);rimMaterial.emissive.set(0x302a1b);rimMaterial.emissiveIntensity=.12;}
      else{rimMaterial.color.set(0x9deaff);rimMaterial.emissive.set(0x164e79);rimMaterial.emissiveIntensity=.35;}
      wheels.forEach(w=>w.scale.setScalar(wheelStyle==="offroad"?1.09:1));
      wheelRims.forEach(w=>w.scale.setScalar(wheelStyle==="offroad"?1.06:1));
      decals.visible=pattern==="stripe";
      spoiler.visible=pattern==="wing"||(pattern==="stripe"&&[1,3,5,7,10,11].includes(variant));
      const pilotIndex=Number(document.getElementById("pilotSelect")?.value||localStorage.getItem("na-pilot")||0);
      const helmetColors=[0xffdf54,0x8d5bff,0x53e7ff,0xffd35d,0x34445e,0xff66bd,0x79d85e,0xffe45e];
      const suitColors=[0x00b8dc,0xff5d9c,0x483eaa,0x218b50,0xf18a32,0xe9f3ff,0x9b542b,0x33394d];
      const helmet=car.children.find(child=>child.geometry?.type==="SphereGeometry"&&child.position.y>1.5);
      if(helmet?.material?.color)helmet.material.color.setHex(helmetColors[Math.max(0,Math.min(7,pilotIndex))]);
      pilotSuitMaterial.color.setHex(suitColors[Math.max(0,Math.min(7,pilotIndex))]);
    }
    function applyVariant() {
      const names = ["COMETA MINI","BOOMER X","TURBO TIKI","RAPTOR R","CLOUD NINE","MAGMA M8","PIXEL POP","JUNGLE JET","AQUA DASH","NOVA BUG","THUNDER KID","APEX KART"];
      const name = document.getElementById("carName")?.textContent?.trim() || names[0];
      variant = Math.max(0, names.indexOf(name));
      const scales=[[.95,.96,.94],[1.08,1.02,1.08],[.92,.94,.9],[1.02,1,1.06],[1.02,1.03,.95],[1.1,1.02,1.1],[.96,1,.93],[1.04,1.02,1.03],[1,.98,1.05],[.91,.92,.9],[1.12,1.02,1.1],[1.05,1.04,1.08]];
      car.scale.set(...(scales[variant]||scales[0]));
      car.rotation.z=[0,.012,-.018,.016,0,-.012,.02,-.01,0,.018,-.012,0][variant]||0;
      setBodyVariant(variant);
      syncCustomization();
      car.scale.multiplyScalar(1.035);
    }
    function setView(view) {
      if (view === "auto") { autoRotate = true; targetAngle = angle; }
      else {
        autoRotate = false;
        targetAngle = view === "front" ? 0 : view === "side" ? Math.PI/2 : view === "rear" ? Math.PI : angle;
        if (reduceMotion && shouldRender()) render(performance.now());
      }
    }
    document.querySelectorAll("[data-garage-view]").forEach(button => {
      button.addEventListener("click", () => setView(button.dataset.garageView));
    });
    canvas.addEventListener("pointerdown", e => {
      dragging = true; previousX = e.clientX; autoRotate = false;
      canvas.setPointerCapture?.(e.pointerId);
    });
    canvas.addEventListener("pointermove", e => {
      if (!dragging) return;
      const dx = e.clientX - previousX;
      previousX = e.clientX;
      angle += dx * .009;
      targetAngle = angle;
      if (reduceMotion && shouldRender()) render(performance.now());
    });
    const finishDrag = () => { dragging = false; };
    canvas.addEventListener("pointerup", finishDrag);
    canvas.addEventListener("pointercancel", finishDrag);
    canvas.addEventListener("lostpointercapture", finishDrag);

    const observer = new MutationObserver(() => { paintFromSelection(); applyVariant(); });
    observer.observe(preview, { attributes: true, attributeFilter: ["style"] });
    ["wheelStyle","kartPattern","pilotSelect","decalColor"].forEach(id=>document.getElementById(id)?.addEventListener("change",syncCustomization));
    window.addEventListener("na:decal-color",syncCustomization);
    ["wheelStyle","kartPattern","pilotSelect"].forEach(id=>document.getElementById(id)?.addEventListener("change",()=>localStorage.setItem("na-"+id,document.getElementById(id).value)));
    const nameObserver = new MutationObserver(applyVariant);
    const nameNode = document.getElementById("carName");
    if (nameNode) nameObserver.observe(nameNode, { childList: true, characterData: true, subtree: true });

    function render(time) {
      frame = 0;
      if (!shouldRender()) return;
      const dt = lastTime ? Math.min(.04, (time - lastTime) / 1000) : .016;
      lastTime = time;
      if (autoRotate && !dragging && !reduceMotion) angle += dt * .24;
      const delta = Math.atan2(Math.sin(targetAngle - angle), Math.cos(targetAngle - angle));
      if (!autoRotate && !dragging) angle += delta * (reduceMotion ? 1 : Math.min(1, dt * 5));
      const radius = 7.25;
      camera.position.set(Math.sin(angle) * radius, 3.1 + Math.sin(angle * .7) * .18, Math.cos(angle) * radius);
      camera.lookAt(0, .95, 0);
      car.position.y = .03 + (reduceMotion ? 0 : Math.sin(time * .0014) * .035);
      if (!reduceMotion) {
        car.rotation.x = Math.sin(time*.0007)*.012;
        car.rotation.z = Math.sin(time*.0011)*.008;
        steering.rotation.z = Math.sin(time*.0017)*.035;
        ring.rotation.z += dt * .08;
        rimLight.intensity = 20 + Math.sin(time * .001) * 2;
      }
      renderer.render(scene, camera);
      if (!reduceMotion && shouldRender()) frame = requestAnimationFrame(render);
    }

    syncSize();
    paintFromSelection();
    applyVariant();
    preview.classList.add("has-3d");
    const resizeObserver = new ResizeObserver(syncSize);
    resizeObserver.observe(preview);
    const intersectionObserver = new IntersectionObserver(entries => {
      inView = !!entries[0]?.isIntersecting;
      syncRenderLoop();
    }, { threshold: .02 });
    intersectionObserver.observe(preview);
    const classObserver = new MutationObserver(syncRenderLoop);
    if (intro) classObserver.observe(intro, { attributes: true, attributeFilter: ["class"] });
    if (race) classObserver.observe(race, { attributes: true, attributeFilter: ["class"] });
    const bodyObserver = new MutationObserver(syncRenderLoop);
    bodyObserver.observe(document.body, { childList: true });
    window.addEventListener("resize", syncSize);
    window.addEventListener("na:graphics", () => { syncSize(); applyMotionSetting(); });
    document.addEventListener("visibilitychange", syncRenderLoop);
    matchMedia("(prefers-reduced-motion: reduce)").addEventListener?.("change", applyMotionSetting);
    document.querySelectorAll(".na-dialog-backdrop").forEach(dlg => classObserver.observe(dlg, { attributes: true, attributeFilter: ["class"] }));
    syncRenderLoop();
  })
  .catch(error => {
    console.warn("NEON APEX: 3D garage preview unavailable; SVG fallback retained.", error);
  });
