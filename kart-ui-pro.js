// NEON APEX — interactive track selection and premium menu links
(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const tracks=[
    {id:"jungle",name:"JUNGLA",symbol:"🌴",detail:"Lianas · Cascadas · Rampas",copy:"Vegetación tropical y curvas rápidas bajo la copa de la selva.",art:"radial-gradient(ellipse at 75% 16%,#c5ff6c66,transparent 28%),linear-gradient(140deg,#104c37,#1f7e50 48%,#071c28)"},
    {id:"temple",name:"TEMPLO",symbol:"🏛️",detail:"Ruinas · Piedra · Saltos",copy:"Ruinas antiguas, columnas gigantes y caminos de piedra.",art:"radial-gradient(ellipse at 65% 18%,#ffe8a366,transparent 30%),linear-gradient(140deg,#8b6636,#bd9a59 48%,#292b2e)"},
    {id:"beach",name:"PLAYA",symbol:"🏝️",detail:"Arena · Mar · Palmeras",copy:"Una costa luminosa con arena dorada y vistas al océano.",art:"radial-gradient(ellipse at 70% 22%,#fff5b877,transparent 28%),linear-gradient(140deg,#2cadd1,#e8ca85 60%,#3b9e8e)"},
    {id:"volcano",name:"VOLCÁN",symbol:"🌋",detail:"Lava · Rocas · Calor",copy:"Una ruta volcánica entre rocas oscuras y ríos de lava.",art:"radial-gradient(ellipse at 68% 28%,#ffb13b88,transparent 25%),linear-gradient(140deg,#39202d,#9a3434 50%,#180f20)"},
    {id:"future",name:"FUTURISTA",symbol:"🏙️",detail:"Torres · Neón · Avenidas",copy:"Atraviesa una metrópolis de cristal y arquitectura futurista.",art:"radial-gradient(ellipse at 78% 12%,#52eaff88,transparent 28%),linear-gradient(140deg,#123b62,#275b83 52%,#11162f)"},
    {id:"neon",name:"NEÓN",symbol:"🌌",detail:"Noche · Luces · Arcos",copy:"Compite de noche entre arcos luminosos y luces de neón.",art:"radial-gradient(ellipse at 75% 18%,#d05cff88,transparent 29%),linear-gradient(140deg,#201246,#34205f 48%,#0a1426)"},
    {id:"mountain",name:"MONTAÑA",symbol:"⛰️",detail:"Puentes · Picos · Altura",copy:"Puentes elevados y curvas de montaña con grandes saltos.",art:"radial-gradient(ellipse at 70% 12%,#d9faff88,transparent 30%),linear-gradient(140deg,#4c8092,#638e7b 50%,#263d4d)"}
  ];
  function buildTrackCards(){
    const host=$("trackGallery"),select=$("track");
    if(!host||!select)return;
    host.replaceChildren();
    tracks.forEach((track,index)=>{
      const option=[...select.options].find(o=>o.value===track.id);
      if(!option)return;
      const button=document.createElement("button");
      button.type="button";button.className="track-card";button.dataset.track=track.id;
      button.style.setProperty("--track-art",track.art);
      button.innerHTML='<span class="track-symbol" aria-hidden="true"></span><strong></strong><small></small>';
      button.querySelector(".track-symbol").textContent=track.symbol;
      button.querySelector("strong").textContent=track.name;
      button.querySelector("small").textContent=track.detail;
      button.title=track.copy;
      button.setAttribute("aria-label","Seleccionar circuito "+track.name);
      button.addEventListener("click",()=>{
        const current=[...select.options].find(o=>o.value===track.id);
        if(!current||current.disabled){if(window.NAToast)window.NAToast("GANA CARRERAS PARA DESBLOQUEAR ESTE CIRCUITO");return;}
        select.value=track.id;
        select.dispatchEvent(new Event("change",{bubbles:true}));
        syncTrackCards();
      });
      host.appendChild(button);
    });
    syncTrackCards();
  }
  function syncTrackCards(){
    const select=$("track"),host=$("trackGallery");
    if(!select||!host)return;
    [...host.querySelectorAll(".track-card")].forEach(card=>{
      const option=[...select.options].find(o=>o.value===card.dataset.track);
      const locked=!option||option.disabled;
      card.disabled=locked;
      card.classList.toggle("active",select.value===card.dataset.track);
      card.setAttribute("aria-pressed",String(select.value===card.dataset.track));
      const small=card.querySelector("small");
      if(small)small.textContent=locked?"BLOQUEADO":tracks.find(t=>t.id===card.dataset.track)?.detail||"";
    });
    const data=tracks.find(t=>t.id===select.value);
    const info=$("trackInfo");
    if(info&&data)info.textContent=data.copy;
  }
  function bindHeroActions(){
    const heroPlay=$("heroPlay"),start=$("start"),heroGarage=$("heroGarage"),lobbyPlay=$("lobbyPlay");
    if(heroPlay&&start){
      const sync=()=>{heroPlay.disabled=!!start.disabled;if(lobbyPlay)lobbyPlay.disabled=!!start.disabled;};
      sync();
      new MutationObserver(sync).observe(start,{attributes:true,attributeFilter:["disabled"]});
      const launch=()=>{
        if(start.disabled){if(window.NAToast)window.NAToast("EL MOTOR 3D TODAVÍA SE ESTÁ CARGANDO");return;}
        start.click();
      };
      heroPlay.addEventListener("click",launch);
      lobbyPlay?.addEventListener("click",launch);
    }
    heroGarage?.addEventListener("click",()=>window.NASetScreen?.("garage"));
    document.querySelectorAll("[data-lobby-mode]").forEach(card=>card.addEventListener("click",()=>{
      const select=$("gameMode");if(select){select.value=card.dataset.lobbyMode;select.dispatchEvent(new Event("change",{bubbles:true}));}
      document.querySelectorAll("[data-lobby-mode]").forEach(el=>el.classList.toggle("active",el===card));
    }));
    const syncKart=()=>{
      if($("lobbyKartName")&&$("carName"))$("lobbyKartName").textContent=$("carName").textContent;
    };
    const syncPilot=()=>{
      const select=$("pilotSelect"),label=select?.selectedOptions?.[0]?.textContent;
      if(label&&$("lobbyPilotName"))$("lobbyPilotName").textContent=label;
    };
    syncKart();syncPilot();
    if($("carName"))new MutationObserver(syncKart).observe($("carName"),{childList:true,characterData:true,subtree:true});
    $("pilotSelect")?.addEventListener("change",syncPilot);
  }
  function init(){buildTrackCards();bindHeroActions();$("track")?.addEventListener("change",syncTrackCards);window.addEventListener("na:tracks-updated",syncTrackCards);window.addEventListener("storage",e=>{if(e.key==="na-wins")syncTrackCards();});}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
