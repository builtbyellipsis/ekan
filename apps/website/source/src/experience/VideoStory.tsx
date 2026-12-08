import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
let prepared: Promise<string> | undefined;
export function prepareFilm(onProgress?: (value: number) => void) {
 return prepared ??= (async () => {
  const url='/media/the-doorway.mp4'; let cache: Cache | undefined;
  try { cache=await caches.open('ekan-film-v1'); const hit=await cache.match(url); if(hit){onProgress?.(100);return URL.createObjectURL(await hit.blob());} } catch { /* Memory buffering works without persistent storage. */ }
  const response=await fetch(url);if(!response.ok)throw new Error('Film download failed');
  const reader=response.body?.getReader(),size=Number(response.headers.get('content-length'));const chunks: Uint8Array[]=[];let loaded=0;
  if(reader){for(;;){const {done,value}=await reader.read();if(done)break;chunks.push(value);loaded+=value.length;if(size)onProgress?.(Math.round(loaded/size*100));}}
  const blob=reader?new Blob(chunks as BlobPart[],{type:'video/mp4'}):await response.blob();
  try{await cache?.put(url,new Response(blob,{headers:{'Content-Type':'video/mp4'}}));}catch{/* Storage quota may be unavailable. */}
  onProgress?.(100);return URL.createObjectURL(blob);
 })().catch(error=>{prepared=undefined;throw error});
}
export function VideoStory(){
 const [src,setSrc]=useState(''),[progress,setProgress]=useState(0),[playing,setPlaying]=useState(false),[done,setDone]=useState(false),[error,setError]=useState(false),[muted,setMuted]=useState(false);
 useEffect(()=>{if(done)return;const previous=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=previous}},[done]);
 const video=useRef<HTMLVideoElement>(null),screen=useRef<HTMLDivElement>(null);
 useEffect(()=>{let active=true;prepareFilm(v=>active&&setProgress(v)).then(v=>{if(active)setSrc(v)}).catch(()=>active&&setError(true));return()=>{active=false}},[]);
 useEffect(()=>{
  if(!src||done)return;
  let active=true;const element=video.current!;
  (async()=>{try{await element.play();}catch{element.muted=true;if(active)setMuted(true);try{await element.play();}catch{if(active)setError(true);return;}}if(active)setPlaying(true);})();
  return()=>{active=false;element.pause();};
 },[src,done]);
 const finish=()=>{video.current?.pause();if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});setDone(true);requestAnimationFrame(()=>document.querySelector('.story-heading')?.scrollIntoView({behavior:'instant'}));};
 useEffect(()=>{if(!playing)return;const key=(e:KeyboardEvent)=>{if(e.key==='Escape')finish()};addEventListener('keydown',key);return()=>removeEventListener('keydown',key)},[playing]);
 if(done)return null;
 return createPortal(<div className="film-screen" ref={screen} role="dialog" aria-modal="true" aria-label="The Doorway film">
  <video ref={video} src={src||undefined} playsInline preload="auto" disablePictureInPicture controls={false} onEnded={finish} onError={()=>setError(true)} aria-label="The Doorway" />
  {!playing&&<div className="film-start"><p className="eyebrow">The Doorway</p>{error?<><h2>Ready when<br/><em>you are.</em></h2><button className="button button--solid" onClick={()=>{if(!src){location.reload();return;}video.current?.play().then(()=>{setPlaying(true);setError(false)});}}>Play film</button></>:<><h2>A moment<br/><em>between steps.</em></h2><p className="fine-print">Preparing the full film{progress?' · '+progress+'%':'…'}</p></>}</div>}
  {playing&&muted&&<button className="film-sound" onClick={()=>{if(video.current){video.current.muted=false;setMuted(false);}}}>Sound on</button>}
  <button className="film-skip" onClick={finish}>{playing?'Skip film':'Read the story'}</button>
 </div>,document.body);
}
