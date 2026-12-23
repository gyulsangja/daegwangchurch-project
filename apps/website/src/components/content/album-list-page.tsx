import Image from 'next/image';
import Link from 'next/link';
import {Images} from 'lucide-react';
import {PageNavigator} from '@daegwang/web-ui/components/ui/page-navigator';
import {ContentShell} from '../site/content-shell';
import {PageHero} from '../site/page-hero';
type AlbumListItem={slug:string;title:string;category:string;date:string;imageCount:number;coverUrl:string};
export function AlbumListPage({items,query,page,pages,total}:{items:AlbumListItem[];query:string;page:number;pages:number;total:number}){
 const params=new URLSearchParams(query?{q:query}:{});
 return <>
  <PageHero eyebrow="ALBUM" title="행사앨범" description="예배와 행사, 함께한 날을 사진으로 돌아보세요."/>
  <ContentShell>
   <div className="album-tools"><strong>최근 게시순 · {total}개 앨범</strong>
    <form action="/news/albums" role="search"><input type="search" name="q" aria-label="앨범 검색" defaultValue={query} placeholder="제목 또는 분류" maxLength={100}/><button type="submit">검색</button></form>
    {query&&<Link href="/news/albums">검색 초기화</Link>}
   </div>
   {items.length?<div className="album-grid">{items.map((item,i)=>
    <Link className="album-tile focus-ring" prefetch={false} href={'/news/albums/'+encodeURIComponent(item.slug)+'?'+new URLSearchParams({...Object.fromEntries(params),page:String(page+1)})} key={item.slug}>
     <div>{item.coverUrl?<Image src={item.coverUrl} width={560} height={420} loading={i<2?'eager':'lazy'} alt=""/>:<Images aria-hidden="true"/>}<span>{item.imageCount}장</span></div>
     <h2>{item.title}</h2><p>{item.date} · {item.category}</p>
    </Link>)}</div>:<p className="py-10 text-center">{query?'검색 조건에 맞는 앨범이 없습니다.':'현재 공개된 행사앨범이 없습니다.'}</p>}
   {pages>1&&<div className="album-pages"><PageNavigator label="행사앨범 페이지" url={'/news/albums?'+params} page={page} pages={pages}/></div>}
  </ContentShell>
 </>;
}