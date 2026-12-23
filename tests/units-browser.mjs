import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {resolve,sep} from 'node:path';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:375,height:812}});
 page.setDefaultTimeout(6500);
 const year=new Date().getFullYear();
 const base=resolve('apps/website/public/mobile');
 const calls=[];
 let minute;
 page.on('pageerror',e=>console.log(e.message.slice(0,100)));
 await page.addInitScript(()=>localStorage.setItem('daegwang-member-session-v1',JSON.stringify({access_token:'fake.jwt.test',refresh_token:'fixture',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'synthetic',is_anonymous:false}})));
 await page.route('**/*',async r=>{
  const req=r.request(),url=new URL(req.url());
  if(url.host==='daegwangchurch.kr'&&url.pathname.startsWith('/mobile/')){
   const path=resolve(base,url.pathname.startsWith('/mobile/_expo/')||url.pathname.includes('.')?url.pathname.slice(8):'index.html');
   if(path.startsWith(base+sep))return r.fulfill({path});
  }
  if(url.href==='https://ministry.daegwangchurch.kr/api/v1/units'){
   const p=req.postDataJSON();calls.push(p.action);
   if(p.action==='write')minute={...p,id:'fixture',version:1};
   const data={list:[{id:'a',name:'가상기관',year,officer:true}],roster:{revision:0,rows:[{memberId:'m',name:'가상교인',value:'UNKNOWN'}]},save:{changed:1},minutes:minute?[minute]:[],write:{id:'fixture'},detail:minute};
   return r.fulfill({json:data[p.action],headers:{'Access-Control-Allow-Origin':'https://daegwangchurch.kr'}});
  }
  return r.fulfill({status:503,json:{}});
 });
 try{
 await page.goto('https://daegwangchurch.kr/mobile/news');
 const click=async text=>page.getByText(text,{exact:true}).first().click();
 await page.getByText(/기관 출석·회의록/).first().click();await page.getByText(/가상기관/).first().click();
 await click('출석 체크');await click('출석부 열기');await click('현장');await click('교적에 출석 저장');
 await click('기관 회의록');await click('회의록 작성');
 await page.getByPlaceholder('회의 제목').fill('샘플');await page.getByPlaceholder(/안건과/).fill('가상 회의 내용');
 await click('소속 교인에게 공개 저장');await click('목록으로');await page.getByText(/샘플/).first().click();
 const [download]=await Promise.all([page.waitForEvent('download'),click('회의록 저장 (.txt)')]);
 assert.match(download.suggestedFilename(),/\.txt$/);
 assert.ok(calls.includes('save')&&calls.includes('detail'));
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 console.log('mobile web pass',calls);
 }catch(e){console.log((await page.locator('body').innerText()).slice(0,250),calls);throw e;}
}finally{await browser.close();}