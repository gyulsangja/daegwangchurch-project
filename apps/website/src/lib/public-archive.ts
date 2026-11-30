import {publicMetadata} from "./public-metadata";
import {cache} from "react";
import type { WorshipContentType } from "@daegwang/database/generated/client";
import {getWorshipArchive} from "@daegwang/server/features/worship/queries";

export const readPublicArchive=cache((type:WorshipContentType,q:string,month:string,page?:string)=>
  getWorshipArchive({q,month,page},type));

type ArchiveQuery={q?:string; month?:string; page?:string};
export function archiveMetadata(type:WorshipContentType,base:Parameters<typeof publicMetadata>[0]){
  return async function generateMetadata({searchParams}:{searchParams:Promise<ArchiveQuery>}){
    const query=await searchParams;
    if(query.q || query.month)return {...publicMetadata(base),robots:{index:false,follow:true}};
    const requested=Number(query.page);
    if(!Number.isSafeInteger(requested)||requested<=1)return publicMetadata(base);
    const {page}=await readPublicArchive(type,"","",query.page);
    return page===1 ? publicMetadata(base) : publicMetadata({
      ...base,title:base.title+" · "+page+"쪽",path:base.path+"?page="+page,
    });
  };
}
