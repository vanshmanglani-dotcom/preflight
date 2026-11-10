"use client";

import { useEffect, useRef, useState } from "react";
import { Bookmark } from "lucide-react";

/**
 * Runs on the Ad Library page the person is looking at: finds that ad's id, video (or image),
 * start date and status, then opens Preflight's submit form with them filled in.
 */
function bookmarkletSource(host: string) {
  return `(function(){
var H=${JSON.stringify(host)};
if(!/(^|\\.)facebook\\.com$/.test(location.hostname)||location.pathname.indexOf("/ads/library")<0){alert("Open an ad in the Meta Ad Library first, then click Save to Preflight.");return;}
var id=new URLSearchParams(location.search).get("id");
var all=document.body.innerText;
var ids=(all.match(/Library ID:?\\s*\\d{6,}/g)||[]).map(function(s){return s.replace(/\\D/g,"")}).filter(function(v,i,a){return a.indexOf(v)===i});
if(!id){if(ids.length===1){id=ids[0]}else if(ids.length>1){id=prompt("This page shows several ads. Which Library ID should Preflight save?\\n"+ids.slice(0,8).join("\\n"),ids[0]);if(!id)return;id=id.replace(/\\D/g,"")}}
var root=document.body;
if(id){var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n;while((n=w.nextNode())){if(n.nodeValue.indexOf(id)>-1){var el=n.parentElement;for(var k=0;k<14&&el&&el.parentElement;k++){el=el.parentElement;if(el.querySelector("video,img")&&el.getBoundingClientRect().height>300)break}if(el)root=el;break}}}
var txt=root.innerText||all;
var vids=[].slice.call(root.querySelectorAll("video")).map(function(v){return v.currentSrc||v.src||""}).filter(function(s){return /^https:/.test(s)});
var imgs=[].slice.call(root.querySelectorAll("img")).filter(function(i){return /fbcdn|cdninstagram/.test(i.src)&&i.naturalWidth>=250}).sort(function(a,b){return b.naturalWidth*b.naturalHeight-a.naturalWidth*a.naturalHeight}).map(function(i){return i.src});
var posters=[].slice.call(root.querySelectorAll("video[poster]")).map(function(v){return v.poster});
var media=vids[0]||imgs[0]||posters[0]||"";
var started=(txt.match(/Started running on ([^\\n·]+)/)||[])[1]||"";
var p=new URLSearchParams();
if(id)p.set("adLibraryUrl","https://www.facebook.com/ads/library/?id="+id);
if(media)p.set("media",media);
if(started)p.set("started",started.trim());
if(/(^|\\n)\\s*Active\\b/.test(txt))p.set("active","1");
if(!media)alert("Couldn't find this ad's video or image. Opening the form so you can upload it yourself.");
window.open(H+"/app/library/submit?"+p.toString(),"_blank");
})();`;
}

export function Bookmarklet() {
  const ref = useRef<HTMLAnchorElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // React refuses javascript: links in JSX, so set it directly once we know our own address
    const code = bookmarkletSource(window.location.origin).replace(/\n/g, "");
    ref.current?.setAttribute("href", `javascript:${encodeURIComponent(code)}`);
    setReady(true);
  }, []);
  return (
    <a ref={ref} onClick={(e) => { e.preventDefault(); alert("Drag this button to your bookmarks bar, then click it while viewing an ad in the Meta Ad Library."); }}
      className="inline-flex h-12 cursor-grab items-center gap-2 rounded-xl bg-accent px-5 text-[15px] font-semibold text-accent-ink shadow-[0_8px_24px_-8px_rgb(92_255_157/0.6)] active:cursor-grabbing"
      aria-disabled={!ready}>
      <Bookmark className="size-4" /> Save to Preflight
    </a>
  );
}
