// NEON APEX — living 3D kart hero stage
(async () => {
  "use strict";
  const canvas=document.getElementById("heroKartCanvas");
  const stage=canvas?.closest(".hero-stage");
  if(!canvas||!stage)return;
  let THREE,PBR,renderer,scene,camera,frame=0,last=0,visible=false,stageVisible=false;
  const intro=document.getElementById("intro");
  let reduceMotion=matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.classList.contains("na-reduce-motion");
  try {
    THREE=await import("https://cdn.jsdelivr.net/npm/three@0.185.0/build/three.module.js");
    PBR=await import("./pbr-textures.js");
    const BODY=await import("./kart-body.js");
    const {Scene,PerspectiveCamera,WebGLRenderer,HemisphereLight,DirectionalLight,PointLight,Group,Mesh,BoxGeometry,CylinderGeometry,TorusGeometry,SphereGeometry,PlaneGeometry,ConeGeometry,BufferGeometry,Float32BufferAttribute,Points,PointsMaterial,MeshStandardMaterial,MeshPhysicalMaterial,MeshBasicMaterial,Color,Vector3,SRGBColorSpace,PCFSoftShadowMap}=THREE;
    scene=new Scene();
    camera=new PerspectiveCamera(38,1,.1,100);
    camera.position.set(6.6,4.7,7.8);
    camera.lookAt(0,1.05,0);
    renderer=new WebGLRenderer({canvas,alpha:true,antialias:innerWidth>700,powerPreference:"low-power"});
    renderer.outputColorSpace=SRGBColorSpace;
    renderer.setClearColor(0x000000,0);
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,innerWidth<700?1:1.35));
    renderer.shadowMap.enabled=innerWidth>850&&(document.documentElement.dataset.quality||"standard")=="high";
    renderer.shadowMap.type=PCFSoftShadowMap;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.15;
    scene.add(new HemisphereLight(0xffdfc5,0x281a2a,1.9));
    const key=new DirectionalLight(0xffbb79,4.2);key.position.set(-8,4.8,8);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.radius=3;key.shadow.bias=-0.00015;key.shadow.normalBias=0.02;scene.add(key);
    const sunset=new PointLight(0xff8045,30,44);sunset.position.set(-8,1.8,10);scene.add(sunset);
    const goldenFill=new PointLight(0xffc48a,12,30);goldenFill.position.set(1,4,8);scene.add(goldenFill);
    const cyan=new PointLight(0x20eaff,35,22);cyan.position.set(5,3,-4);scene.add(cyan);
    const violet=new PointLight(0xa565ff,28,20);violet.position.set(-5,2,-3);scene.add(violet);
    const pink=new PointLight(0xff5ecf,16,16);pink.position.set(4,2,5);scene.add(pink);
    const mat=(color,roughness=.45,metalness=.1,extra={})=>new MeshStandardMaterial({color,roughness,metalness,...extra});
    const basic=(color,extra={})=>new MeshBasicMaterial({color,...extra});
    function box(parent,w,h,d,x,y,z,material){const m=new Mesh(new BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
    function cyl(parent,r1,r2,h,x,y,z,material,seg=24){const m=new Mesh(new CylinderGeometry(r1,r2,h,seg),material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;}
    const floor= new Mesh(new PlaneGeometry(42,42),mat(0x101a2d,.97,.015));floor.rotation.x=-Math.PI/2;floor.position.y=-.12;floor.receiveShadow=true;scene.add(floor);
    PBR.loadPbrMaps(THREE,"asphalt",5,5,renderer.capabilities.getMaxAnisotropy()).then(maps=>{
      PBR.applyPbrMaps(floor.material,maps);floor.material.roughness=.96;floor.material.metalness=.01;floor.material.color.setHex(0x75849b);
    });
    const plinth=new Mesh(new CylinderGeometry(4.5,4.7,.2,80),new MeshPhysicalMaterial({color:0x17253b,roughness:.24,metalness:.68,clearcoat:.45,clearcoatRoughness:.12}));plinth.position.y=-.08;plinth.receiveShadow=true;scene.add(plinth);
    const neonRing=new Mesh(new TorusGeometry(4.35,.045,10,120),new MeshStandardMaterial({color:0x21eaff,emissive:0x0ccfff,emissiveIntensity:2,metalness:.2,roughness:.2}));neonRing.rotation.x=Math.PI/2;neonRing.position.y=.045;scene.add(neonRing);
    const ring2=new Mesh(new TorusGeometry(4.6,.026,8,120),new MeshStandardMaterial({color:0xa363ff,emissive:0x7d45ff,emissiveIntensity:1.6}));ring2.rotation.x=Math.PI/2;ring2.position.y=-.01;scene.add(ring2);
    // Ambient futuristic pylons behind the kart add real perspective and depth.
    const skyline=new Group();scene.add(skyline);
    for(let i=0;i<13;i++){
      const height=2.2+((i*7)%5)*.8,x=(i-6)*1.25,z=-7.2-(i%3)*1.2;
      const tower=box(skyline,.64,height,.7,x,height/2-.1,z,mat(i%2?0x22284b:0x152d49,.32,.5));
      box(skyline,.7,.07,.74,x,height-.08,z,mat(i%3?0x24eaff:0xb26aff,.24,.3,{emissive:i%3?0x13cfff:0x743aff,emissiveIntensity:1.8}));
    }
    const grid=new Mesh(new PlaneGeometry(40,40,1,1),new MeshBasicMaterial({color:0x1c9ab4,wireframe:true,transparent:true,opacity:.11}));grid.rotation.x=-Math.PI/2;grid.position.y=-.105;scene.add(grid);

    const kart=new Group();scene.add(kart);
    let selectedKartIndex=Math.max(0,Math.min(11,Number(localStorage.getItem("na-car")||0)));
    const selectedPaint=localStorage.getItem("na-color")||"#13d7ef";
    const heroTrims=[0xfff36a,0xffd15c,0xffdf55,0x6cf8ff,0x63dfff,0xffd45e,0x76fff0,0x3e7d42,0xfff36a,0x8d5cff,0x5dfff1,0x00e5ff];
    const bodyMat=new MeshPhysicalMaterial({color:new Color(selectedPaint),metalness:.62,roughness:.17,clearcoat:1,clearcoatRoughness:.065});
    const trimMat=new MeshPhysicalMaterial({color:heroTrims[selectedKartIndex],metalness:.78,roughness:.16,clearcoat:.8,clearcoatRoughness:.1,emissive:0x654b13,emissiveIntensity:.22});
    const rubber=mat(0x080c14,.985,.005);
    const rim=new MeshPhysicalMaterial({color:0xbdeeff,roughness:.12,metalness:.94,clearcoat:.6,clearcoatRoughness:.08,emissive:0x185b80,emissiveIntensity:.28});
    const dark=mat(0x101827,.68,.22);
    const seat=new MeshPhysicalMaterial({color:0x171b31,roughness:.86,metalness:.025,clearcoat:.08,clearcoatRoughness:.72});
    PBR.loadPbrMaps(THREE,"rubber",3,2,renderer.capabilities.getMaxAnisotropy()).then(maps=>{
      PBR.applyPbrMaps(rubber,{normalMap:maps.normalMap,roughnessMap:maps.roughnessMap,bumpMap:maps.bumpMap,bumpScale:.055});
      rubber.normalScale.set(.2,.2);
    });
    PBR.loadPbrMaps(THREE,"leather",2,2,renderer.capabilities.getMaxAnisotropy()).then(maps=>{
      PBR.applyPbrMaps(seat,{normalMap:maps.normalMap,roughnessMap:maps.roughnessMap,bumpMap:maps.bumpMap,bumpScale:.022});
      seat.normalScale.set(.2,.2);
    });
    const glass=new MeshPhysicalMaterial({color:0x5de9ff,roughness:.15,metalness:.35,transparent:true,opacity:.6,clearcoat:1});
    // Lobby and race previews use the same body profile as the selected kart.
    let heroSize=BODY.getKartBodySize(selectedKartIndex);
    let heroBody=BODY.createKartBody(THREE,{
      width:heroSize.width,length:heroSize.length,index:selectedKartIndex,wheelRadius:.53,wheelBase:heroSize.length*.34,bodyMat,accentMat:trimMat,darkMat:dark,
      lampMat:mat(0xe9ffff,.18,.08,{emissive:0x55eaff,emissiveIntensity:1.8}),
      rearLampMat:mat(0xff5979,.22,.06,{emissive:0xff1748,emissiveIntensity:1.6})
    });
    kart.add(heroBody);
    box(kart,1.1,.22,.52,0,.88,-.4,seat);
    box(kart,.82,.16,.9,0,.82,-.66,seat);box(kart,.86,.62,.18,0,1.15,-.91,seat);
    box(kart,.95,.55,.18,0,1.22,-.76,dark);
    // Driver is a distinct original helmeted racer, not a borrowed character.
    const torso=new Mesh(new SphereGeometry(.45,20,16),mat(0x9b63ff,.55,.12));torso.scale.set(.9,1.25,.78);torso.position.set(0,1.42,-.22);torso.castShadow=true;kart.add(torso);
    const neck=cyl(kart,.15,.15,.3,0,1.84,-.25,mat(0xffc28e,.8));
    const head=new Mesh(new SphereGeometry(.42,24,18),mat(0xffc28e,.62));head.position.set(0,2.13,-.25);head.castShadow=true;kart.add(head);
    const armL=box(kart,.2,.55,.23,-.48,1.34,.1,mat(0x9b63ff,.55,.12));armL.rotation.z=-.42;
    const armR=box(kart,.2,.55,.23,.48,1.34,.1,mat(0x9b63ff,.55,.12));armR.rotation.z=.42;
    const gloveMat=mat(0x111a2b,.38,.35);const gloveL=new Mesh(new SphereGeometry(.13,12,10),gloveMat);gloveL.position.set(-.56,1.08,.32);kart.add(gloveL);const gloveR=gloveL.clone();gloveR.position.x=.56;kart.add(gloveR);
    const helmet=new Mesh(new SphereGeometry(.48,24,18),new MeshPhysicalMaterial({color:0x1c2446,roughness:.19,metalness:.4,clearcoat:1}));helmet.scale.set(1.05,.94,1.08);helmet.position.set(0,2.25,-.27);helmet.castShadow=true;kart.add(helmet);
    const visor=new Mesh(new SphereGeometry(.36,20,12),new MeshBasicMaterial({color:0x48f5ff,transparent:true,opacity:.8}));visor.scale.set(1,.42,.3);visor.position.set(0,2.18,.06);kart.add(visor);
    const wheelGroups=[];
    const treadMat=mat(0x10131b,.98,.02),hubMat=mat(0x172b42,.22,.82,{emissive:0x123b59,emissiveIntensity:.3});
    // The shared body provides sculpted sidepods and rounded wheel-arch lips.
    for(const x of [-heroSize.width*.58,heroSize.width*.58])for(const z of [-heroSize.length*.34,heroSize.length*.34]){
      const group=new Group();group.position.set(x,.53,z);group.userData.side=Math.sign(x);group.userData.front=z>0;kart.add(group);
      const tire=cyl(group,.53,.53,.36,0,0,0,rubber,32);tire.rotation.z=Math.PI/2;
      const disc=cyl(group,.29,.29,.385,0,0,0,rim,28);disc.rotation.z=Math.PI/2;
      const hub=cyl(group,.12,.12,.4,0,0,0,hubMat,18);hub.rotation.z=Math.PI/2;
      const wheelFaceSide=Math.sign(x);
      const lip=new Mesh(new TorusGeometry(.255,.022,7,28),rim);lip.rotation.y=Math.PI/2;lip.position.x=wheelFaceSide*.17;group.add(lip);
      const spokeGeo=new CylinderGeometry(.022,.03,.235,8);
      for(let n=0;n<5;n++){
        const a=n*Math.PI*2/5,spoke=new Mesh(spokeGeo,hubMat);
        spoke.position.set(wheelFaceSide*.17,Math.cos(a)*.125,Math.sin(a)*.125);spoke.rotation.x=a;group.add(spoke);
      }
      for(let n=0;n<8;n++){const tread=box(group,.36,.07,.11,0,0,0,treadMat);const a=n*Math.PI/4;tread.position.set(Math.cos(a)*.505,Math.sin(a)*.505,0);tread.rotation.z=a;}
      wheelGroups.push(group);
    }
    function rebuildHeroBody(nextIndex){
      selectedKartIndex=Math.max(0,Math.min(11,Number(nextIndex)||0));
      heroSize=BODY.getKartBodySize(selectedKartIndex);
      bodyMat.color.set(localStorage.getItem("na-color")||"#13d7ef");
      trimMat.color.setHex(heroTrims[selectedKartIndex]);
      if(heroBody){
        kart.remove(heroBody);
        heroBody.traverse(object=>{if(object.geometry)object.geometry.dispose();});
      }
      heroBody=BODY.createKartBody(THREE,{
        width:heroSize.width,length:heroSize.length,index:selectedKartIndex,
        wheelRadius:.53,wheelBase:heroSize.length*.34,bodyMat,accentMat:trimMat,darkMat:dark,
        lampMat:mat(0xe9ffff,.18,.08,{emissive:0x55eaff,emissiveIntensity:1.8}),
        rearLampMat:mat(0xff5979,.22,.06,{emissive:0xff1748,emissiveIntensity:1.6})
      });
      kart.add(heroBody);
      wheelGroups.forEach(group=>{
        group.position.set(group.userData.side*heroSize.width*.58,.53,(group.userData.front?1:-1)*heroSize.length*.34);
      });
    }
    window.addEventListener("na:car-selected",event=>rebuildHeroBody(event.detail?.index));
    window.addEventListener("na:paint-changed",event=>{
      try{bodyMat.color.set(event.detail?.color||localStorage.getItem("na-color")||"#13d7ef");}catch{}
    });
    // Steering stays interactive; lamps, mirrors, diffuser and wing live on heroBody.
    const steering=new Mesh(new TorusGeometry(.3,.055,10,28),rim);steering.position.set(0,1.15,.36);steering.rotation.x=.8;kart.add(steering);
    const exhausts=[];
    for(const x of [-.38,.38]){const e=new Mesh(new ConeGeometry(.18,.75,12),basic(0x50eaff,{transparent:true,opacity:.85}));e.rotation.x=-Math.PI/2;e.position.set(x,.8,-1.92);e.visible=false;kart.add(e);exhausts.push(e);}
    kart.position.set(.1,.12,0);
    // Small points of light float behind the kart; all are real 3D particles.
    const count=140,positions=new Float32Array(count*3),velocities=[];
    for(let i=0;i<count;i++){positions[i*3]=(Math.random()-.5)*16;positions[i*3+1]=Math.random()*7;positions[i*3+2]=-12-Math.random()*16;velocities.push(.6+Math.random()*1.4);}
    const particleGeo=new BufferGeometry();particleGeo.setAttribute("position",new Float32BufferAttribute(positions,3));
    const particles=new Points(particleGeo,new PointsMaterial({color:0x91eaff,size:.075,transparent:true,opacity:.72,depthWrite:false}));scene.add(particles);
    function size(){const rect=canvas.getBoundingClientRect();const w=Math.max(1,rect.width),h=Math.max(1,rect.height),q=document.documentElement.dataset.quality||"standard";camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio||1,q==="low"?.85:q==="high"?1.5:1.2));renderer.setSize(w,h,false);}
    function render(time){
      frame=0;if(!visible||document.hidden)return;
      const dt=last?Math.min(.04,(time-last)/1000):.016;last=time;
      if(!reduceMotion){kart.rotation.y+=dt*.23;kart.position.y=.12+Math.sin(time*.00135)*.1;kart.rotation.z=Math.sin(time*.0008)*.026;wheelGroups.forEach(w=>w.rotation.x+=dt*1.1);neonRing.rotation.z+=dt*.06;ring2.rotation.z-=dt*.045;cyan.intensity=30+Math.sin(time*.0018)*6;violet.intensity=24+Math.cos(time*.0013)*5;}
      const arr=particleGeo.attributes.position.array;
      for(let i=0;i<count;i++){const j=i*3;arr[j+1]+=(velocities[i]*dt);arr[j+2]+=velocities[i]*dt*.8;if(arr[j+1]>7)arr[j+1]=0;if(arr[j+2]>4){arr[j+2]=-18;arr[j]=((Math.random()-.5)*14);}}
      particleGeo.attributes.position.needsUpdate=true;
      renderer.render(scene,camera);
      if(!reduceMotion)frame=requestAnimationFrame(render);
    }
    function syncIntroPresentation(){
      const introOpen=!!intro&&!intro.classList.contains("hide");
      if(introOpen&&canvas.parentElement!==document.body)document.body.appendChild(canvas);
      if(!introOpen&&canvas.parentElement!==stage)stage.appendChild(canvas);
      document.body.classList.toggle("na-intro-open",introOpen);
      visible=stageVisible||introOpen;
      if(visible&&!document.hidden&&!frame){last=0;size();frame=requestAnimationFrame(render);}
      else if((!visible||document.hidden)&&frame){cancelAnimationFrame(frame);frame=0;}
    }
    const introObserver=new MutationObserver(syncIntroPresentation);
    if(intro)introObserver.observe(intro,{attributes:true,attributeFilter:["class"]});
    const io=new IntersectionObserver(entries=>{stageVisible=!!entries[0]?.isIntersecting;syncIntroPresentation();},{threshold:.03});
    io.observe(stage);
    const ro=new ResizeObserver(size);ro.observe(stage);ro.observe(canvas);
    document.addEventListener("visibilitychange",syncIntroPresentation);
    window.addEventListener("na:graphics",e=>{const q=e.detail?.quality||"standard";renderer.shadowMap.enabled=q==="high"&&innerWidth>850;key.castShadow=renderer.shadowMap.enabled;renderer.setPixelRatio(Math.min(devicePixelRatio||1,q==="low"?.85:q==="high"?1.5:1.2));reduceMotion=document.documentElement.classList.contains("na-reduce-motion")||matchMedia("(prefers-reduced-motion: reduce)").matches;size();if(visible&&!reduceMotion&&!frame){last=0;frame=requestAnimationFrame(render);}else if(reduceMotion&&frame){cancelAnimationFrame(frame);frame=0;}});
    matchMedia("(prefers-reduced-motion: reduce)").addEventListener?.("change",()=>{reduceMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;if(visible&&!reduceMotion&&!frame){last=0;frame=requestAnimationFrame(render);}else if(reduceMotion&&frame){cancelAnimationFrame(frame);frame=0;}});
    size();
    syncIntroPresentation();
  } catch(error) {
    console.warn("NEON APEX hero 3D scene unavailable:",error);
    stage?.classList.add("hero-stage-fallback");
  }
})();
