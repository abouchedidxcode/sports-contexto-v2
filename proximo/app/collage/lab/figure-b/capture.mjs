import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";

const browser=await chromium.launch({headless:true,args:["--headless=new","--mute-audio","--use-angle=metal","--enable-gpu","--ignore-gpu-blocklist"]});
try {
  const page=await browser.newPage();
  page.on("console",event=>{if(["error","warning"].includes(event.type())) process.stderr.write(event.text()+"\n");});
  page.on("pageerror",error=>process.stderr.write(error.stack+"\n"));
  await page.goto("http://localhost:3310/collage/lab/figure-b",{waitUntil:"domcontentloaded"});
  const canvas=page.locator('canvas[data-ready="yes"]');
  await canvas.waitFor({timeout:20000});
  const data=await canvas.evaluate(el=>el.toDataURL());
  await writeFile("../../captures/figure-b/first.png",Buffer.from(data.split(",")[1],"base64"));
}finally {await browser.close();}
