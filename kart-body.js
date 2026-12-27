// NEON APEX — shared sculpted kart body geometry
// Procedural low-poly-count surfaces shared by garage, lobby showcase and race vehicles.
export const KART_BODY_SIZES = [
  [1.9,2.9],[2.1,3.25],[2,2.85],[2.05,3.15],[2.05,2.95],[2.15,3.2],
  [1.95,2.8],[2.1,3.05],[2,3.05],[1.9,2.75],[2.2,3.2],[2.1,3.15]
];
export function getKartBodySize(index=0) {
  const size=KART_BODY_SIZES[Math.max(0,Math.floor(Number(index)||0))%KART_BODY_SIZES.length];
  return {width:size[0],length:size[1]};
}
export function createKartBody(T, options = {}) {
  const width = Math.max(1.7, Number(options.width) || 2);
  const length = Math.max(2.55, Number(options.length) || 3.1);
  const index = Math.max(0, Math.floor(Number(options.index) || 0)) % 12;
  const bodyMat = options.bodyMat;
  const accentMat = options.accentMat || bodyMat;
  const darkMat = options.darkMat || accentMat;
  const lampMat = options.lampMat || new T.MeshStandardMaterial({ color: 0xe9ffff, emissive: 0x7ceeff, emissiveIntensity: 1.8, roughness: .2 });
  const rearLampMat = options.rearLampMat || new T.MeshStandardMaterial({ color: 0xffc5d5, emissive: 0xff174f, emissiveIntensity: 1.8, roughness: .24 });
  if (!bodyMat) throw new Error("createKartBody necesita bodyMat");

  const profiles = [
    { nose:.64, tail:.78, haunch:.025, volume:.94, wing:.78, ride:0, cabin:.9 },       // COMETA MINI · ágil
    { nose:.78, tail:.98, haunch:.16, volume:1.16, wing:1.02, ride:-.015, cabin:1.02 }, // BOOMER X · muscle
    { nose:.73, tail:.82, haunch:.04, volume:.98, wing:.76, ride:.01, cabin:.94 },      // TURBO TIKI · roadster
    { nose:.61, tail:.91, haunch:.09, volume:.88, wing:1.14, ride:-.025, cabin:.84 },   // RAPTOR R · track
    { nose:.8, tail:.86, haunch:.055, volume:1.04, wing:.78, ride:.02, cabin:1.08 },    // CLOUD NINE · GT
    { nose:.58, tail:.94, haunch:.14, volume:.86, wing:1.18, ride:-.035, cabin:.78 },   // MAGMA M8 · hypercar
    { nose:.88, tail:.9, haunch:.045, volume:1.02, wing:.72, ride:.025, cabin:1.03 },   // PIXEL POP · compact
    { nose:.76, tail:.98, haunch:.13, volume:1.13, wing:.92, ride:.065, cabin:.96 },   // JUNGLE JET · rally
    { nose:.69, tail:.9, haunch:.075, volume:1.02, wing:.98, ride:0, cabin:1.04 },      // AQUA DASH · sport
    { nose:.91, tail:.86, haunch:.045, volume:1.1, wing:.68, ride:.035, cabin:1.08 },  // NOVA BUG · mini
    { nose:.71, tail:1, haunch:.18, volume:1.13, wing:1.12, ride:-.02, cabin:.9 },      // THUNDER KID · muscle
    { nose:.59, tail:.9, haunch:.14, volume:.88, wing:1.2, ride:-.035, cabin:.82 }      // APEX KART · prototype
  ];
  const p = profiles[index];
  const detailed = options.detailLevel !== "traffic";
  const wheelRadius=Number(options.wheelRadius)||.48;
  const wheelBase=Number(options.wheelBase)||length*.34;
  const root = new T.Group();
  root.name = "NA_SCULPTED_BODY_" + index;
  const addMesh = (geometry, material, x=0, y=0, z=0, parent=root) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const tube = (points, radius, material, segments=20, radial=6) => {
    const curve = new T.CatmullRomCurve3(points.map(v => new T.Vector3(v[0],v[1],v[2])));
    return addMesh(new T.TubeGeometry(curve, segments, radius, radial, false), material);
  };
  const ellipsoid = (material,x,y,z,sx,sy,sz) => {
    const mesh = addMesh(new T.SphereGeometry(1,16,10), material, x,y,z);
    mesh.scale.set(sx,sy,sz);
    return mesh;
  };

  // Continuous oval cross-sections create the actual bonnet, side volume and rear haunches.
  const stations = 38, slices = 24;
  const positions = [], uvs = [], indices = [];
  for (let i=0;i<=stations;i++) {
    const u=i/stations;
    const t=u*2-1;
    const core=Math.max(.001,Math.sin(Math.PI*u));
    let taper=.28+.72*Math.pow(core,.42);
    if(u>.68){const k=(u-.68)/.32; taper*=1+(p.nose-1)*k*k*(3-2*k);}
    if(u<.28){const k=(.28-u)/.28; taper*=1+(p.tail-1)*k*k*(3-2*k);}
    const haunch=1+p.haunch*(Math.exp(-Math.pow((u-.22)/.12,2))+Math.exp(-Math.pow((u-.79)/.12,2)));
    const halfWidth=width*.5*taper*haunch;
    const endShape=.48+.52*Math.pow(core,.52);
    const centerY=.625+p.ride+.008*Math.cos(t*Math.PI);
    const halfHeight=(.115+.125*endShape)*p.volume;
    const z=(u-.5)*length*1.1;
    for(let j=0;j<=slices;j++){
      const a=j/slices*Math.PI*2;
      positions.push(Math.sin(a)*halfWidth, centerY+Math.cos(a)*halfHeight, z);
      uvs.push(u,j/slices);
    }
  }
  for(let i=0;i<stations;i++) for(let j=0;j<slices;j++){
    const a=i*(slices+1)+j, b=(i+1)*(slices+1)+j;
    indices.push(a,b,b+1,a,b+1,a+1);
  }
  // Close the tapered front and rear noses so the shell is a watertight body mesh.
  const rearCenter=positions.length/3;
  positions.push(0,.617+p.ride,-length*.55);uvs.push(0,.5);
  const frontCenter=positions.length/3;
  positions.push(0,.617+p.ride,length*.55);uvs.push(1,.5);
  for(let j=0;j<slices;j++){
    indices.push(rearCenter,j,j+1);
    const frontBase=stations*(slices+1);
    indices.push(frontCenter,frontBase+j+1,frontBase+j);
  }
  const bodyGeometry=new T.BufferGeometry();
  bodyGeometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  bodyGeometry.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));
  bodyGeometry.setIndex(indices);
  bodyGeometry.computeVertexNormals();
  const shell=addMesh(bodyGeometry,bodyMat);
  shell.name="SculptedContinuousBody";

  // Low curved bonnet and rear deck volumes vary subtly with the vehicle's cockpit profile.
  ellipsoid(bodyMat,0,.755,length*.245,width*.235,.047,length*.17);
  ellipsoid(bodyMat,0,.755,-length*.255,width*.34*p.cabin,.085,length*.18);

  // Rounded wheel-arch lips: each arch follows the exposed tyre instead of a square fender.
  const archRadius=wheelRadius+.055;
  for(const side of [-1,1]) for(const zc of [-wheelBase,wheelBase]){
    const pts=[];
    for(let n=0;n<=16;n++){
      const a=Math.PI*n/16;
      pts.push([side*width*.58,.48+Math.sin(a)*archRadius,zc-Math.cos(a)*archRadius]);
    }
    tube(pts,.055,accentMat,22,6);
    if(detailed){
      const flarePts=pts.slice(2,15).map(v=>[v[0]+side*.035,v[1]+.012,v[2]]);
      tube(flarePts,.018,darkMat,18,5);
    }
  }

  // Flowing side skirts and the rounded front splitter.
  for(const side of [-1,1]){
    tube([[side*width*.43,.48,-length*.43],[side*width*.51,.43,-length*.2],[side*width*.525,.405,0],[side*width*.51,.43,length*.23],[side*width*.44,.47,length*.47]],.065,accentMat,28,7);
    if(detailed)tube([[side*width*.34,.77,length*.05],[side*width*.43,.75,length*.23],[side*width*.4,.7,length*.42]],.018,accentMat,16,5);
  }
  if(detailed){
    const splitterPts=[];
    for(let i=0;i<=12;i++){
      const x=(i/12-.5)*width*1.02;
      const q=x/(width*.51);
      splitterPts.push([x,.405,length*(.535-.018*(1-q*q))]);
    }
    tube(splitterPts,.055,darkMat,20,7);
  }

  // Front fascia: recessed intake, shaped corner ducts and narrow LED signatures.
  ellipsoid(darkMat,0,.555,length*.545,width*.235,.075,.052);
  for(const side of [-1,1]){
    const head=ellipsoid(lampMat,side*width*.315,.705,length*.535,width*.125,.052,.045);
    head.rotation.z=side*-.12;
    ellipsoid(darkMat,side*width*.405,.59,length*.515,width*.085,.085,.045);
    ellipsoid(lampMat,side*width*.405,.59,length*.55,width*.045,.026,.018);
  }
  if(detailed){
    const frontLine=[];
    for(let i=0;i<=10;i++){
      const x=(i/10-.5)*width*.86;
      frontLine.push([x,.48,length*(.54-.035*(1-Math.pow(x/(width*.43),2)))]);
    }
    tube(frontLine,.022,accentMat,18,5);
  }

  // Sculpted bonnet creases and shallow cooling vents.
  if(detailed)for(const side of [-1,1]){
    tube([[side*width*.12,.79,length*.18],[side*width*.19,.82,length*.34],[side*width*.25,.78,length*.49]],.014,accentMat,16,5);
    for(let n=0;n<2;n++){
      const vent=ellipsoid(darkMat,side*width*(.12+n*.065),.83-p.ride,length*(.24+n*.055),.026,.012,.075);
      vent.rotation.y=-.12;
    }
  }

  // Rear fascia, red LED light bar and a compact diffuser with separate fins.
  for(const side of [-1,1]){
    ellipsoid(rearLampMat,side*width*.32,.7,-length*.535,width*.125,.052,.045);
    ellipsoid(darkMat,side*width*.42,.55,-length*.51,width*.075,.06,.05);
  }
  tube([[-width*.36,.72,-length*.54],[-width*.18,.75,-length*.555],[0,.76,-length*.56],[width*.18,.75,-length*.555],[width*.36,.72,-length*.54]],.025,rearLampMat,18,6);
  if(detailed){
    tube([[-width*.38,.405,-length*.53],[0,.37,-length*.57],[width*.38,.405,-length*.53]],.055,darkMat,16,6);
    for(let i=-2;i<=2;i++){
      const x=i*width*.105;
      tube([[x,.39,-length*.43],[x,.34,-length*.55]],.026,accentMat,8,5);
    }
  }
  for(const side of [-1,1]){
    ellipsoid(accentMat,side*width*.19,.48,-length*.54,.075,.065,.09);
  }

  // Mirrors on short curved stalks.
  for(const side of [-1,1]){
    tube([[side*width*.39,.79,length*.12],[side*width*.49,.88,length*.16],[side*width*.56,.9,length*.2]],.025,darkMat,10,5);
    ellipsoid(accentMat,side*width*.56,.91,length*.2,.105,.055,.075);
  }

  // A thin, cambered aerofoil sits on sculpted struts; its span differs by vehicle class.
  const wing=new T.Group();
  wing.name="RearAeroWing";
  if(detailed){
    const wingSpan=width*(.63+p.wing*.17);
    const chord=.28+(index===1||index===10?.075:0);
    const wingGeometry=new T.BufferGeometry(), wingPos=[], wingIndex=[];
    const wingStations=18, wingSlices=12;
    for(let i=0;i<=wingStations;i++){
      const u=i/wingStations, x=(u-.5)*wingSpan;
      const sweep=(Math.abs(u-.5)*.045);
      for(let j=0;j<=wingSlices;j++){
        const a=j/wingSlices*Math.PI*2;
        wingPos.push(x,1.045+Math.sin(a)*.045, -length*.475+sweep+Math.cos(a)*chord*.5);
      }
    }
    for(let i=0;i<wingStations;i++)for(let j=0;j<wingSlices;j++){
      const a=i*(wingSlices+1)+j,b=(i+1)*(wingSlices+1)+j;
      wingIndex.push(a,b,b+1,a,b+1,a+1);
    }
    wingGeometry.setAttribute("position",new T.Float32BufferAttribute(wingPos,3));
    wingGeometry.setIndex(wingIndex);wingGeometry.computeVertexNormals();
    const foil=new T.Mesh(wingGeometry,accentMat);foil.castShadow=true;foil.receiveShadow=true;wing.add(foil);
    for(const side of [-1,1]){
      const curve=new T.CatmullRomCurve3([
        new T.Vector3(side*width*.25,.76,-length*.39),
        new T.Vector3(side*width*.28,.91,-length*.43),
        new T.Vector3(side*width*.34,1.035,-length*.47)
      ]);
      const strut=new T.Mesh(new T.TubeGeometry(curve,12,.035,6,false),darkMat);
      strut.castShadow=true;wing.add(strut);
    }
  }else{
    wing.visible=false;
  }
  root.add(wing);
  root.userData.rearWing=wing;
  root.userData.profile=p;
  return root;
}
