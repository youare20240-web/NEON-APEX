// NEON APEX — photo-scanned CC0 PBR surfaces from Poly Haven.
// Loads asynchronously and fails gracefully so gameplay never waits for texture downloads.
const ROOT = "https://dl.polyhaven.org/file/ph-assets/Textures";
const SETS = {
  asphalt: {
    slug:"asphalt_01", bumpScale:0.035,
    diffuse:["jpg","diff"], normal:["png","nor_gl"], roughness:["png","rough"], bump:["png","disp"]
  },
  rubber: {
    slug:"rubber_tiles", bumpScale:0.045,
    diffuse:["jpg","diff"], normal:["png","nor_gl"], roughness:["png","rough"], bump:["png","disp"]
  },
  sand: {
    slug:"playground_sand", bumpScale:0.035,
    diffuse:["jpg","diff"], normal:["jpg","nor_gl"], roughness:["jpg","rough"], bump:["png","disp"]
  },
  forest: {
    slug:"forrest_ground_01", bumpScale:0.045,
    diffuse:["jpg","diff"], normal:["png","nor_gl"], roughness:["png","rough"], bump:["png","disp"]
  },
  leather: {
    slug:"leather_red_02", bumpScale:0.018,
    normal:["jpg","nor_gl"], roughness:["jpg","rough"], bump:["png","disp"]
  }
};
const sourceCache = new Map();
const textureInstances = new Map();

function sourceTexture(THREE, url) {
  if (sourceCache.has(url)) return sourceCache.get(url);
  const promise = new Promise(resolve => {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    loader.load(url, texture => resolve(texture), undefined, () => resolve(null));
  });
  sourceCache.set(url,promise);
  return promise;
}

export async function loadPbrMaps(THREE, name, repeatX=1, repeatY=1, maxAnisotropy=4) {
  const set = SETS[name];
  if (!set) return {};
  const quality = document.documentElement.dataset.quality || "standard";
  const size = quality === "low" ? "1k" : "2k";
  const entries = ["diffuse","normal","roughness","bump"];
  const loaded = await Promise.all(entries.map(async key => {
    const spec = set[key];
    if (!spec) return [key,null];
    const [format,mapName] = spec;
    const url = `${ROOT}/${format}/${size}/${set.slug}/${set.slug}_${mapName}_${size}.${format}`;
    return [key,url,await sourceTexture(THREE,url)];
  }));
  const result = {};
  for (const [key,url,source] of loaded) {
    if (!source) continue;
    const instanceKey = url+"|"+repeatX+"|"+repeatY+"|"+Math.min(maxAnisotropy,8);
    let texture = textureInstances.get(instanceKey);
    if (!texture) {
      texture = source.clone();
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(repeatX,repeatY);
      texture.anisotropy = Math.max(1,Math.min(maxAnisotropy,8));
      texture.userData.sharedPbr = true;
      if (key === "diffuse") texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;
      textureInstances.set(instanceKey,texture);
    }
    const slot = key === "diffuse" ? "map" : key === "normal" ? "normalMap" : key === "roughness" ? "roughnessMap" : "bumpMap";
    result[slot] = texture;
  }
  result.bumpScale = set.bumpScale || 0.03;
  return result;
}

export function applyPbrMaps(material, maps) {
  if (!material || !maps) return material;
  if (maps.map) material.map = maps.map;
  if (maps.normalMap) material.normalMap = maps.normalMap;
  if (maps.roughnessMap) material.roughnessMap = maps.roughnessMap;
  if (maps.bumpMap) { material.bumpMap = maps.bumpMap; material.bumpScale = maps.bumpScale || 0.03; }
  material.needsUpdate = true;
  return material;
}

export const PBR_SOURCES = {
  asphalt:"https://polyhaven.com/a/asphalt_01",
  rubber:"https://polyhaven.com/a/rubber_tiles",
  sand:"https://polyhaven.com/a/playground_sand",
  forest:"https://polyhaven.com/a/forrest_ground_01",
  leather:"https://polyhaven.com/a/leather_red_02"
};
