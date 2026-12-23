// NEON APEX — interactive 3D garage preview
import("https://cdn.jsdelivr.net/npm/three@0.185.0/build/three.module.js")
  .then(({ Scene, PerspectiveCamera, WebGLRenderer, Color, Group, Mesh, BoxGeometry, CylinderGeometry, PlaneGeometry, TorusGeometry, SphereGeometry, MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, HemisphereLight, DirectionalLight, PointLight, Vector3, SRGBColorSpace }) => {
    const preview = document.getElementById("preview");
    const canvas = document.getElementById("garage3d");
    if (!preview || !canvas) return;

    const scene = new Scene();
    const camera = new PerspectiveCamera(35, 1, .1, 100);
    const renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: window.innerWidth > 650,
      powerPreference: "low-power"
    });
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, getQuality() === "low" ? 1 : 1.6));

    const hemi = new HemisphereLight(0xbdeeff, 0x11152c, 1.8);
    scene.add(hemi);
    const keyLight = new DirectionalLight(0xffffff, 3.2);
    keyLight.position.set(-5, 8, 7);
    scene.add(keyLight);
    const rimLight = new PointLight(0x00dfff, 23, 24);
    rimLight.position.set(5, 3, -3);
    scene.add(rimLight);
    const violetLight = new PointLight(0xa45bff, 18, 19);
    violetLight.position.set(-5, 2, -4);
    scene.add(violetLight);
    const pinkLight = new PointLight(0xff5ec4, 8, 15);
    pinkLight.position.set(4, 2, 5);
    scene.add(pinkLight);

    const ground = new Mesh(
      new PlaneGeometry(30, 30),
      new MeshBasicMaterial({ color: 0x06101c, transparent: true, opacity: .48 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -.08;
    scene.add(ground);

    const platform = new Mesh(
      new CylinderGeometry(4.7, 4.7, .12, 72),
      new MeshStandardMaterial({ color: 0x101b2c, metalness: .7, roughness: .35 })
    );
    platform.position.y = -.02;
    scene.add(platform);

    const ring = new Mesh(
      new TorusGeometry(4.35, .035, 8, 96),
      new MeshBasicMaterial({ color: 0x00ddff })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = .065;
    scene.add(ring);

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
      metalness: .72,
      roughness: .24,
      clearcoat: 1,
      clearcoatRoughness: .13
    });
    const accentMaterial = new MeshStandardMaterial({
      color: 0x0b1524, metalness: .55, roughness: .28
    });
    const glassMaterial = new MeshPhysicalMaterial({
      color: 0x5edbff, metalness: .5, roughness: .13,
      transparent: true, opacity: .66, clearcoat: 1
    });
    const tireMaterial = new MeshStandardMaterial({
      color: 0x05080d, roughness: .94, metalness: .02
    });
    const rimMaterial = new MeshStandardMaterial({
      color: 0x9deaff, roughness: .2, metalness: .85,
      emissive: 0x164e79, emissiveIntensity: .35
    });
    const lampMaterial = new MeshStandardMaterial({
      color: 0xe9ffff, emissive: 0x00dfff, emissiveIntensity: 2.2
    });
    const rearLampMaterial = new MeshStandardMaterial({
      color: 0xffd0e7, emissive: 0xff2e79, emissiveIntensity: 1.5
    });
    function addBox(parent, x, y, z, w, h, d, material, bevelScale = 0) {
      const mesh = new Mesh(new BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    }

    // Stylized original sport body built from 3D geometry, not a flat image.
    const chassis = addBox(car, 0, .62, 0, 1.82, .38, 2.95, bodyMaterial);
    const nose = addBox(car, 0, .67, 1.34, 1.76, .28, .72, bodyMaterial);
    nose.rotation.x = -.06;
    addBox(car, 0, .95, -.33, 1.02, .38, .92, accentMaterial);
    addBox(car, 0, 1.12, -.83, .96, .72, .2, accentMaterial);
    addBox(car, 0, .39, 1.66, 2.05, .16, .22, accentMaterial);
    addBox(car, 0, .38, -1.54, 1.95, .18, .2, accentMaterial);
    const driverHead = new Mesh(new SphereGeometry(.32, 20, 16), new MeshStandardMaterial({color:0xffd18c,roughness:.65}));
    driverHead.position.set(0,1.48,-.38);car.add(driverHead);
    const helmet = new Mesh(new SphereGeometry(.38, 20, 16), new MeshStandardMaterial({color:0xffdf55,roughness:.28,metalness:.18}));
    helmet.position.set(0,1.62,-.42);car.add(helmet);
    addBox(car,0,1.56,-.06,.53,.12,.08,lampMaterial);
    const steering = new Mesh(new TorusGeometry(.23,.05,8,24),rimMaterial);
    steering.position.set(0,1.22,.42);steering.rotation.x=.72;car.add(steering);
    const wheels = [];
    for (const x of [-1.02, 1.02]) {
      for (const z of [-.98, .98]) {
        const wheel = new Mesh(new CylinderGeometry(.43, .43, .36, 32), tireMaterial);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(x, .48, z);
        car.add(wheel);
        const rim = new Mesh(new CylinderGeometry(.24, .24, .38, 24), rimMaterial);
        rim.rotation.z = Math.PI / 2;
        rim.position.copy(wheel.position);
        car.add(rim);
        const hub = new Mesh(new CylinderGeometry(.085, .085, .4, 16), accentMaterial);
        hub.rotation.z = Math.PI / 2;
        hub.position.copy(wheel.position);
        car.add(hub);
        wheels.push(wheel);
      }
    }
    for (const x of [-.56, .56]) {
      addBox(car, x, .75, 1.72, .32, .1, .06, lampMaterial);
      addBox(car, x, .66, -1.52, .28, .1, .06, rearLampMaterial);
      const sideGlow = new Mesh(new BoxGeometry(.055, .07, 1.85), lampMaterial);
      sideGlow.position.set(x * 1.65, .43, 0);
      car.add(sideGlow);
    }
    const spoiler = new Group();
    car.add(spoiler);
    addBox(spoiler, 0, 1.08, -1.35, 1.55, .08, .32, accentMaterial);
    addBox(spoiler, -.48, .92, -1.35, .07, .3, .07, rimMaterial);
    addBox(spoiler, .48, .92, -1.35, .07, .3, .07, rimMaterial);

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
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, getQuality() === "low" ? 1 : getQuality() === "high" ? 1.8 : 1.4));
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
    function applyVariant() {
      const names = ["VORTEX GT","PHANTOM X","NOCTURNE R","AURORA S","TITAN X","SPECTRE GT","DRAGON R","NOVA RS","ECLIPSE","VORTEX XR","PHANTOM Z","APEX ONE"];
      const name = document.getElementById("carName")?.textContent?.trim() || names[0];
      variant = Math.max(0, names.indexOf(name));
      const scale = variant === 4 ? [1.08,1.02,1.04] : variant === 9 ? [1.03,.96,1.02] : variant === 11 ? [1.02,.98,1.04] : [1,1,1];
      car.scale.set(...scale);
      spoiler.visible = [1,2,4,5,6,7,9,10,11].includes(variant);
      car.rotation.z = variant === 3 ? -.018 : 0;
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
    const nameObserver = new MutationObserver(applyVariant);
    const nameNode = document.getElementById("carName");
    if (nameNode) nameObserver.observe(nameNode, { childList: true, characterData: true, subtree: true });

    function render(time) {
      frame = 0;
      if (!shouldRender()) return;
      const dt = lastTime ? Math.min(.04, (time - lastTime) / 1000) : .016;
      lastTime = time;
      if (autoRotate && !dragging && !reduceMotion) angle += dt * .16;
      const delta = Math.atan2(Math.sin(targetAngle - angle), Math.cos(targetAngle - angle));
      if (!autoRotate && !dragging) angle += delta * (reduceMotion ? 1 : Math.min(1, dt * 5));
      const radius = 8.5;
      camera.position.set(Math.sin(angle) * radius, 3.5 + Math.sin(angle * .7) * .22, Math.cos(angle) * radius);
      camera.lookAt(0, .82, 0);
      car.position.y = .03 + (reduceMotion ? 0 : Math.sin(time * .0014) * .035);
      if (!reduceMotion) {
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
