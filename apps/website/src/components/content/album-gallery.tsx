"use client";

import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import styles from "./album-viewer.module.css";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

type GalleryImage = { id: string; url: string; alt: string; caption: string };

export function AlbumGallery({ images }: { images: GalleryImage[] }) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const selected = selectedIndex === null ? null : images[selectedIndex];
  const move = (direction: number) => {
    if (selectedIndex === null) return;
    setSelectedIndex((selectedIndex + direction + images.length) % images.length);
  };

  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {images.map((image, index) => (
          <button key={image.id} type="button" onClick={() => setSelectedIndex(index)} className="focus-ring group overflow-hidden rounded-2xl border border-border bg-background-muted text-left">
            <Image src={'/api/album-thumb/'+encodeURIComponent(image.id)} alt={image.alt} width={900} height={675} className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-[1.03]" />
            {image.caption ? <span className="block px-4 py-3 text-sm text-text-secondary">{image.caption}</span> : null}
          </button>
        ))}
      </div>
      <Dialog aria-label="사진 크게 보기" onKeyDown={e=>{
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}
      }} open={!!selected} onClose={()=>setSelectedIndex(null)} maxWidth="lg" fullWidth
        slotProps={{paper:{sx:{margin:{xs:'8px',sm:'24px'},width:{xs:'calc(100% - 16px)',sm:'calc(100% - 48px)'},maxHeight:'calc(100dvh - 24px)',backgroundColor:'#0e1716'}}}}>
        {selected && (
          <DialogContent sx={{padding:0,color:'white'}}>
            <div className={styles.toolbar}>
              <span role="status">{(selectedIndex??0)+1} / {images.length}</span>
              <button type="button" onClick={()=>setSelectedIndex(null)} aria-label="닫기"><X aria-hidden="true"/></button>
            </div>
            <div className={styles.stage}>
              <Image key={selected.id} src={selected.url} alt={selected.alt} width={1600} height={1200} loading="eager" />
              {images.length>1&&<>
                <button type="button" className={styles.previous} onClick={()=>move(-1)} aria-label="이전 사진"><ChevronLeft aria-hidden="true"/></button>
                <button type="button" className={styles.next} onClick={()=>move(1)} aria-label="다음 사진"><ChevronRight aria-hidden="true"/></button>
              </>}
            </div>
            {selected.caption&&<p className={styles.caption}>{selected.caption}</p>}
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
