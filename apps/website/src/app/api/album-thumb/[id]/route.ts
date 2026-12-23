import sharp from 'sharp';
import {getPublishedPhoto} from '@daegwang/server/features/albums/queries';
import {getPublicStorageUrl} from '@daegwang/web-ui/lib/storage/public-url';

export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const media=/^[a-zA-Z0-9_-]{1,128}$/.test(id)?await getPublishedPhoto(id):null;
 if(!media||media.objectPath.split('/').some(s=>s==='..'||s==='.'))return new Response(null,{status:404});
 const url=getPublicStorageUrl(media.bucket,media.objectPath);
 if(!url)return new Response(null,{status:404});
 try{
  const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(7000),cache:'no-store'});
  if(!response.ok||!response.body)throw Error();
  const reader=response.body.getReader(),chunks:Uint8Array[]=[];
  let length=0;
  for(;;){
   const {value,done}=await reader.read();
   if(done)break;
   length+=value.length;
   if(length>12*1024*1024){await reader.cancel();throw Error();}
   chunks.push(value);
  }
  const image=await sharp(Buffer.concat(chunks),{limitInputPixels:40000000}).rotate().resize(560,420,{fit:'cover',withoutEnlargement:true}).webp({quality:76}).toBuffer();
  return new Response(new Uint8Array(image),{headers:{'Content-Type':'image/webp','Cache-Control':'public, max-age=300, s-maxage=3600'}});
 }catch{return Response.redirect(url,302);}
}