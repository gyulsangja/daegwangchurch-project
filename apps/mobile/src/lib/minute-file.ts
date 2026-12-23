export async function sendMinute(text:string,filename:string,share:boolean){
 const file=new File(['\ufeff',text],filename,{type:'text/plain'});
 if(share&&navigator.share){
  await navigator.share(navigator.canShare?.({files:[file]})?{files:[file]}:{text});
  return;
 }
 const link=document.createElement('a');
 link.href=URL.createObjectURL(file);link.download=filename;
 document.body.appendChild(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}