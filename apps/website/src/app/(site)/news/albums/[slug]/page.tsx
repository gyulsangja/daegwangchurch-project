import { publicMetadata } from "@/lib/public-metadata";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AlbumDetailPage } from "../../../../../components/content/album-detail-page";
import { getPublishedAlbumBySlug } from "@daegwang/server/features/albums/queries";
import { getPublicStorageUrl } from "@daegwang/web-ui/lib/storage/public-url";

type Props = { params: Promise<{ slug: string }>;searchParams:Promise<{q?:string;page?:string}> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const album = await getPublishedAlbumBySlug(slug);
  if (!album) return { title: "행사앨범" };
  const cover=album.images.find(i=>!i.media.deletedAt&&i.media.visibility==='PUBLIC');
  return publicMetadata({title:album.title,description:album.description ?? `${album.eventDate.toLocaleDateString("ko-KR")} 행사앨범`,path:"/news/albums/"+encodeURIComponent(album.slug),image:cover ? getPublicStorageUrl(cover.media.bucket,cover.media.objectPath) : undefined});
}

export default async function AlbumPage({ params, searchParams }: Props) {
  const {q,page}=await searchParams;
  const query=new URLSearchParams();
  if(typeof q==='string'&&q)query.set('q',q.slice(0,100));
  if(typeof page==='string'&&/^[1-9]\d*$/.test(page)&&page!=='1')query.set('page',page);
  const { slug } = await params;
  const album = await getPublishedAlbumBySlug(slug);
  if (!album) notFound();
  return <AlbumDetailPage back={'/news/albums'+(query.size?'?'+query:'')} album={{
    title: album.title,
    category: album.category,
    date: album.eventDate.toLocaleDateString("ko-KR"),
    description: album.description ?? "",
    images: album.images.filter(image=>image.media.visibility==="PUBLIC"&&!image.media.deletedAt).map((image) => ({
      id: image.mediaId,
      url: getPublicStorageUrl(image.media.bucket, image.media.objectPath),
      alt: image.media.altText ?? `${album.title} 사진`,
      caption: image.caption ?? "",
    })),
  }} />;
}

