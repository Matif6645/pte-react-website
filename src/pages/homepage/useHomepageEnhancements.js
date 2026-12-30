import { useEffect } from "react";
function setupPointer(root){
    const area=root.querySelector('.pte-v3__hero .pte-v3__hero-visual');
    if(!area)return ()=>{};
    const photo=area.querySelector('figure'),note=area.querySelector('aside');
    const allow=matchMedia('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)');
    let x=0,y=0,dx=0,dy=0,intensity=0,target=0,frame=0,prev=0,cursor=null;
    const unit=n=>Math.min(1,Math.max(-1,n));
    function update(now){
      frame=0;
      if(cursor){
        const r=area.getBoundingClientRect();
        dx=unit(2*(cursor.x-r.left)/r.width-1);
        dy=unit(2*(cursor.y-r.top)/r.height-1);
        cursor=null;
      }
      const t=1-Math.exp(-Math.min(48,prev?now-prev:16)/(target?78:100));
      prev=now;
      x+=(dx-x)*t;y+=(dy-y)*t;intensity+=(target-intensity)*t;
      const moving=Math.max(Math.abs(dx-x),Math.abs(dy-y),Math.abs(target-intensity))>.002;
      if(!moving){x=dx;y=dy;intensity=target;prev=0}
      if(!moving&&!target){clear();return}
      photo.style.transform='rotateX('+(-4.2*y)+'deg) rotateY('+(5.5*x)+'deg) translateZ('+(5*intensity)+'px)';
      note.style.transform='translate3d('+(x*6)+'px,'+(y*4-5*intensity)+'px,0)';
      if(moving)frame=requestAnimationFrame(update);
    }
    function move(e){
      if(!allow.matches||e.pointerType!=='mouse')return;
      cursor={x:e.clientX,y:e.clientY};target=1;
      if(!frame)frame=requestAnimationFrame(update);
    }
    function leave(){
      cursor=null;dx=dy=target=0;
      if(!frame&&intensity)frame=requestAnimationFrame(update);
    }
    function clear(){
      cancelAnimationFrame(frame);frame=prev=x=y=dx=dy=intensity=target=0;cursor=null;
      photo.style.removeProperty('transform');note.style.removeProperty('transform');
    }
    area.addEventListener('pointermove',move,{passive:true});
    area.addEventListener('pointerleave',leave);
    area.addEventListener('pointercancel',leave);
    allow.addEventListener('change',clear);
    window.addEventListener('blur',clear);
    document.addEventListener('visibilitychange',clear);
    return ()=>{clear();area.removeEventListener('pointermove',move);area.removeEventListener('pointerleave',leave);area.removeEventListener('pointercancel',leave);allow.removeEventListener('change',clear);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);};
}
function setupPage(root){
 const all=q=>Array.from(root.querySelectorAll(q));
 const nav=root.querySelector('.header_nav');
 nav?.setAttribute('aria-label','Main navigation');
 nav?.querySelector('a')?.setAttribute('aria-current','page');
 const limits=matchMedia('(prefers-reduced-motion: reduce)');
 const logos=all('.header_grid .logo img,.academy-footer__logo img');
 function freeze(){
  for(const img of logos){
   const link=img.closest('a');
   if(!limits.matches){link.querySelector('canvas')?.remove();img.style.removeProperty('visibility');continue}
   if(!img.naturalWidth||link.querySelector('canvas'))continue;
   const frame=document.createElement('canvas');frame.width=img.naturalWidth;frame.height=img.naturalHeight;
   frame.setAttribute('aria-hidden','true');link.setAttribute('aria-label','PTE Academy home');
   link.style.position='relative';frame.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none';
   frame.getContext('2d').drawImage(img,0,0);link.appendChild(frame);img.style.visibility='hidden';
  }
 }
 for(const img of logos)img.addEventListener('load',freeze,{once:true});
 freeze();limits.addEventListener('change',freeze);
 const focusAnchor=event=>{
  const href=event.target.closest('a')?.getAttribute('href')||'';
  if(!/^\/?#(practice|courses|pricing|contact)$/.test(href))return;
  const target=document.getElementById(href.split('#')[1]);
  if(!target)return;
  target.tabIndex=-1;target.focus({preventScroll:true});
 };
 root.addEventListener('click',focusAnchor);
 for(const btn of all('.pte-v3__plan button')){
  btn.setAttribute('aria-label',btn.textContent.trim()+' — '+btn.closest('article').querySelector('h3').textContent+' plan preview');
  btn.setAttribute('aria-haspopup','dialog')
 }
 let observer;
 const stopMotion=()=>{if(limits.matches){observer?.disconnect();all('.page-arrive').forEach(el=>el.classList.remove('page-arrive'))}};
 if('IntersectionObserver' in window&&!limits.matches){
 observer=new IntersectionObserver(entries=>{
   for(const entry of entries){
     if(!entry.isIntersecting)continue;
     const el=entry.target;observer.unobserve(el);
     if(!limits.matches&&entry.boundingClientRect.top>0&&!el.matches(':focus-within')){
      el.classList.add('page-arrive')
     }
   }
 },{threshold:0,rootMargin:'0px 0px -3% 0px'});
 for(const group of ['.pte-v3__benefit','.pte-mc__heading','.pte-mc__shell','.pte-lp__heading','.pte-lp__group','.pte-vr__header','.pte-vr__main-tabs','.pte-vr__exam-selector','.pte-vr__source','#pricing .pte-v3__section-heading','.pte-v3__plan','.academy-footer__brand','.academy-footer__column']){
   all(group).forEach((el,i)=>{el.style.setProperty('--wait',(innerWidth>800?i*55:0)+'ms');observer.observe(el)})
 }
 }
 limits.addEventListener('change',stopMotion);
 return ()=>{observer?.disconnect();limits.removeEventListener('change',stopMotion);limits.removeEventListener('change',freeze);root.removeEventListener('click',focusAnchor);for(const img of logos){img.removeEventListener('load',freeze);img.closest('a')?.querySelector('canvas')?.remove();img.style.removeProperty('visibility');}all('.page-arrive').forEach(el=>el.classList.remove('page-arrive'));};
}
export function useHomepageEnhancements(ref){
 useEffect(()=>{const root=ref.current;if(!root)return;const cleanPointer=setupPointer(root);const cleanPage=setupPage(root);return ()=>{cleanPointer?.();cleanPage?.();};},[ref]);
}
