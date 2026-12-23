import { publicMetadata } from "@/lib/public-metadata";
import type { Metadata } from "next";

import { AlbumListPage } from "../../../../components/content/album-list-page";
import { publishedAlbumPage } from "@daegwang/server/features/albums/queries";


export const metadata: Metadata = publicMetadata({title: "행사앨범", description: "대광교회 예배와 행사, 공동체 모임의 사진을 앨범별로 확인하세요. 행사 날짜와 제목을 살펴보고 앨범을 열어 사진을 볼 수 있습니다.", path: "/news/albums"});

type Props={searchParams:Promise<{q?:string;page?:string}>};
export default async function AlbumsPage({searchParams}:Props){
 const search=await searchParams;
 const query=typeof search.q==='string'?search.q.trim().slice(0,100):'';
 const requested=Number(search.page);
 const {albums,page,pages,total}=await publishedAlbumPage(query,Number.isSafeInteger(requested)?requested:1);
 const items=albums.map(album=>({slug:album.slug,title:album.title,category:album.category,
   date:album.eventDate.toLocaleDateString('ko-KR'),imageCount:album._count.images,
   coverUrl:album.coverImageId?'/api/album-thumb/'+encodeURIComponent(album.coverImageId):''}));
 return <AlbumListPage items={items} query={query} page={page} pages={pages} total={total}/>;
}
