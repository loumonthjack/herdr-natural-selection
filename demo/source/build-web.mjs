// From a checkout, run "node demo/source/build-web.mjs" after changing demo media or HTML.
// Only this build step needs Sharp. The published page works offline.
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const demo = fileURLToPath(new URL('../', import.meta.url));
const out = demo + 'web/';
await mkdir(out, { recursive: true });
const captures = (await readdir(demo + 'screenshots')).filter(f => /^\d\d-.*\.png$/.test(f)).sort();
const webp = (img, name, quality = 90) => img.webp({quality, smartSubsample:true, effort:5}).toFile(out + name + '.webp');

// These are the actual regions shown in the gallery, in original 2960 x 1820 pixels.
// Preserve the whole window in the viewer and the original PNG links.
const details = {
  '03':[738,422,1484,976], '04':[1026,640,1288,848],
  '06':[96,260,698,692], '07':[2186,518,698,692],
  '08':[2194,1250,676,396], '09':[770,494,1420,832],
};
const orbit = {left:0, top:140, width:804, height:694};
for(const capture of captures) {
  const key = capture.slice(0,2);
  const image = sharp(demo + 'screenshots/' + capture);
  const { width, height } = await image.metadata();
  if (width !== 2960 || height !== 1820) throw new Error(capture + ' needs 2960 × 1820 pixels for the gallery crops');
  await webp(image.clone().resize(1184), key);
  await webp(image.clone().resize(2368), key + '@2x');
  if(details[key]) {
    const [left,top,width,height] = details[key];
    await webp(image.clone().extract({left,top,width,height}).resize({width:1184, withoutEnlargement:true}), key + '-detail', 93);
  }
  if(['12','13','14'].includes(key)) await webp(image.clone().extract(orbit),key + '-stage', 85);
}
await webp(sharp(demo + 'source/luna/orbit.png').extract(orbit), 'orbit', 85);
await webp(sharp(demo + 'Cover.jpg').resize(1280), 'poster', 82);

// GitHub Pages and the standalone demo have different asset roots. Render both
// entry points from one source so the home page doesn't need a second navigation.
const html = await readFile(demo + 'index.html', 'utf8');
const root = html.replace(/(["'( ])(?=(?:web\/|screenshots\/|source\/|Natural-Selection(?:-720p)?\.mp4))/g, '$1demo/');
await writeFile(demo + '../index.html', root.replace('<!doctype html>', '<!doctype html>\n<!-- Generated from demo/index.html by demo/source/build-web.mjs. -->'));
