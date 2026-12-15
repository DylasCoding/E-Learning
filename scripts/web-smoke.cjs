const {chromium}=require('playwright-core')
const {resolve}=require('node:path')
const assert=require('node:assert/strict')
const express=require('../backend/node_modules/express')
process.env.NODE_ENV='test'
require('../backend/node_modules/dotenv').config({path:'backend/.env.test',quiet:true})
assert.equal(new URL(process.env.DATABASE_URL).pathname,'/nethoc_test')
const {createApp}=require('../backend/dist/main')
const base=process.env.WEB_ORIGIN
assert.equal(base,'http://localhost:8081')
async function main(){
 const app=await createApp()
 await app.listen(3049,'127.0.0.1')
 const server=express().use(express.static('dist')).use((_,res)=>res.sendFile(resolve('dist/index.html'))).listen(8081,'127.0.0.1')
 let browser
 const errors=[]
 try{
 browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true})
 async function open(account){
 const page=await browser.newPage({viewport:{width:390,height:844}})
 page.setDefaultTimeout(6500)
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,400))})
 page.on('response',r=>{if(r.status()>=400) console.log(r.status(),new URL(r.url()).pathname)})
 await page.goto(base+'/login')
 await page.locator('input').first().fill(account+'@test.invalid')
 await page.locator('input[type=password]').fill(process.env.SEED_PASSWORD)
 await page.getByText('Đăng nhập',{exact:true}).last().click()
 await page.getByText(account==='x'?'Tài khoản':'Cá nhân',{exact:true}).first().waitFor()
 await page.getByText(account==='x'?'Tài khoản':'Cá nhân',{exact:true}).first().click()
 await page.getByText('Demo '+account.toUpperCase(),{exact:true}).first().waitFor()
 await page.reload()
 await page.getByText('Demo '+account.toUpperCase(),{exact:true}).first().waitFor()
 assert.equal(new URL(page.url()).pathname,'/profile')
 console.log(account,'profile restored')
 return page
 }
 const x=await open('x'),a=await open('a')
 assert.notEqual(x.context(),a.context())
 assert.deepEqual(errors,[])
 }finally{for(const c of browser?.contexts()||[])for(const p of c.pages())console.log(p.url(),(await p.locator('body').innerText()).slice(0,370));await browser?.close(); server.close();await app.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
