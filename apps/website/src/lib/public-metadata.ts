import type { Metadata } from "next";

type PublicPage = {title:string; description?:string|null; path:string; image?:string|null};
export function publicMetadata({title,description,path,image}:PublicPage):Metadata {
  const summary = description?.trim() || title;
  const images = [image || "/images/morning-word.jpg"];
  return {
    title, description:summary, alternates:{canonical:path},
    openGraph:{type:"website",locale:"ko_KR",siteName:"대광교회",title,description:summary,url:path,images},
    twitter:{card:"summary_large_image",title,description:summary,images},
  };
}
