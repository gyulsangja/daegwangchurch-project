import { decodeContentSlug } from "@daegwang/contracts/content-slug";
import "server-only";

import type { Prisma } from "@daegwang/database/generated/client";
import { getPrisma } from "@daegwang/database/prisma";
import { hasDatabaseConfig } from "@daegwang/config/env";

import { cache } from "react";

const albumListSelect = {
  id: true, title: true, category: true, eventDate: true, slug: true,
  coverImage: { select: { bucket: true, objectPath: true } },
  _count: { select: { images: true } },
} satisfies Prisma.AlbumSelect;

const albumMediaInclude = {
  coverImage: true,
  images: { include: { media: true }, orderBy: { sortOrder: "asc" as const } },
};

export async function getAdminAlbums(query = "") {
  if (!hasDatabaseConfig()) return [];
  const keyword = query.trim();
  return getPrisma().album.findMany({
    where: {
      deletedAt: null,
      ...(keyword ? { OR: [
        { title: { contains: keyword, mode: "insensitive" as const } },
        { category: { contains: keyword, mode: "insensitive" as const } },
      ] } : {}),
    },
    select: { ...albumListSelect, status: true, showOnMain: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 100,
  });
}

export async function getAdminAlbum(id: string) {
  if (!hasDatabaseConfig()) return null;
  return getPrisma().album.findFirst({ where: { id, deletedAt: null }, include: albumMediaInclude });
}

function publishedWhere(): Prisma.AlbumWhereInput {
  return { status: "PUBLISHED", deletedAt: null, OR: [{ publishedAt: null }, { publishedAt: { lte: new Date() } }] };
}

export async function publishedAlbumPage(query:string, requested:number, size=12){
  const empty={total:0,page:0,pages:0,albums:[]};
  if(!hasDatabaseConfig())return empty;
  const db=getPrisma();
  const where:Prisma.AlbumWhereInput={AND:[publishedWhere()],...(query?{OR:[
    {title:{contains:query,mode:'insensitive'}},{category:{contains:query,mode:'insensitive'}}
  ]}:{})};
  const total=await db.album.count({where});
  if(!total)return empty;
  const pages=Math.ceil(total/size);
  const page=Math.min(pages-1,Math.max(0,requested-1));
  const albums=await db.album.findMany({where,select:{...albumListSelect,coverImageId:true,coverImage:false,_count:{select:{images:{where:{media:{visibility:'PUBLIC',deletedAt:null}}}}}},
    orderBy:[{publishedAt:{sort:'desc',nulls:'last'}},{createdAt:'desc'},{id:'desc'}],skip:page*size,take:size});
  return {total,page,pages,albums};
}

export function getPublishedPhoto(id:string){
  if(!hasDatabaseConfig())return null;
  const album=publishedWhere();
  return getPrisma().media.findFirst({where:{id,deletedAt:null,visibility:'PUBLIC',OR:[
    {albums:{some:album}},{albumImages:{some:{album}}}
  ]},select:{bucket:true,objectPath:true}});
}

export const getPublishedAlbumBySlug = cache(readPublishedAlbum);

async function readPublishedAlbum(slug: string) {
  if (!hasDatabaseConfig()) return null;
  try {
    return await getPrisma().album.findFirst({ where: { slug: decodeContentSlug(slug), ...publishedWhere() }, include: albumMediaInclude });
  } catch {
    console.error("Failed to load published album");
    return null;
  }
}

