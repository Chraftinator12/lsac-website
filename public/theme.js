'use strict';
(() => {
 const key='ps-company-theme';
 const system=window.matchMedia('(prefers-color-scheme: dark)');
 let chosen=null;
 try{const v=localStorage.getItem(key);if(['dark','light'].includes(v))chosen=v;}catch{}
 const current=()=>chosen||(system.matches?'dark':'light');
 function sync(){
  const dark=current()==='dark';
  document.documentElement.dataset.theme=dark?'dark':'light';
  const button=document.getElementById('theme-toggle');
  if(button){
   button.setAttribute('aria-pressed',String(dark));
   button.setAttribute('aria-label',dark?'Hellen Modus aktivieren':'Dunklen Modus aktivieren');
   button.textContent=dark?'☀ Hell':'☾ Dunkel';
  }
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.content=dark?'#10191a':'#f7f5ef';
 }
 sync();
 document.addEventListener('DOMContentLoaded',()=>{
  sync();
  document.getElementById('theme-toggle')?.addEventListener('click',()=>{
   chosen=current()==='dark'?'light':'dark';
   try{localStorage.setItem(key,chosen)}catch{}
   sync();
  });
 });
 system.addEventListener('change',()=>{if(!chosen)sync()});
 window.addEventListener('storage',e=>{if(e.key===key){chosen=['dark','light'].includes(e.newValue)?e.newValue:null;sync()}});
})();
