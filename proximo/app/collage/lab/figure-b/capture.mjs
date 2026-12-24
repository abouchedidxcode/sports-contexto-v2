import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";
import { build } from "esbuild";
import { gzipSync } from "node:zlib";

const browser=await chromium.launch({headless:true,args:["--headless=new","--mute-audio","--use-angle=metal","--enable-gpu","--ignore-gpu-blocklist"]});
const names=process.argv.slice(2);
const all=["lineup-news","lineup-colour","poses","periods","strip","phone","close","cost"];
const contest=names.includes("all");
const folder=contest?"../../captures/figure-contest/b":"../../captures/figure-b";
try {
  for(const name of contest?all:names.length?names:["first"]){
    const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3});
    const errors=[];
    page.on("console",event=>{if(event.type()==="error") errors.push(event.text());});
    page.on("pageerror",error=>errors.push(error.stack));
    try {
      await page.goto("http://localhost:3310/collage/lab/figure-b?sheet="+name,{waitUntil:"domcontentloaded"});
      const canvas=page.locator('canvas[data-ready="yes"]');
      await canvas.waitFor({timeout:45000});
      process.stdout.write(name+" photos "+await canvas.getAttribute("data-photos")+"\n");
      if(name==="cost"){
        const result=JSON.parse(await canvas.getAttribute("data-cost"));
        const out=await build({entryPoints:["collage/figure-b/index.ts"],external:["three"],bundle:true,format:"esm",minify:true,write:false});
        const source=out.outputFiles[0].contents;
        result.minifiedBytes=source.length;
        result.gzipBytes=gzipSync(source).length;
        result.staticAssetsBytes=0;
        result.sharedLightMapBytes=512*512*8;
        result.method="Synchronous Figure.print wall time, 40 warm-ups then 200 samples, draining prior work outside the timer. GPU completion excluded.";
        const json=JSON.stringify(result,null,2)+"\n";
        await writeFile(folder+"/cost.json",json);
        process.stdout.write(json);
      }else{
        const data=await canvas.evaluate(el=>el.toDataURL());
        await writeFile(folder+"/"+name+".png",Buffer.from(data.split(",")[1],"base64"));
      }
    }finally{
      if(errors.length) process.stderr.write(errors.slice(0,3).join("\n")+"\n");
      await page.close();
    }
  }
}finally {await browser.close();}
