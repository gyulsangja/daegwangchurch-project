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

export async function getPublishedAlbums(query = "", take = 30) {
  if (!hasDatabaseConfig()) return [];
  const keyword = query.trim();
  try {
    return await getPrisma().album.findMany({
      where: {
        AND: [publishedWhere()],
        ...(keyword ? { OR: [
          { title: { contains: keyword, mode: "insensitive" as const } },
          { category: { contains: keyword, mode: "insensitive" as const } },
        ] } : {}),
      },
      select: { ...albumListSelect, description: true },
      orderBy: [{ publishedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }, { id: "desc" }],
      take,
    });
  } catch {
    console.error("Failed to load published albums");
    return [];
  }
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

