// Targeted v4 acceptance edit: identical narration/timeline, corrected framing and evidence emphasis.
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const base = '/Users/michaeltemmy/Movies/OctoGate Final Demo';
const prior = join(base, 'v3-production');
const work = process.env.OCTOGATE_V4_WORK || '/private/tmp/octogate-v4-production';
const assembly = join(work, 'assembly-v4');
const output = join(work, 'OctoGate-final-demo-v4.mp4');
await mkdir(assembly, { recursive: true });
function run(command, args) {
  const r = spawnSync(command, args, { encoding:'utf8', maxBuffer:5_000_000 });
  if (r.status !== 0) throw new Error(`${command}: ${(r.stderr || r.stdout).slice(-5000)}`);
  return r.stdout;
}
const probe = path => JSON.parse(run('ffprobe',['-v','error','-show_entries','format=duration:stream=codec_name,width,height','-of','json',path]));
const old = JSON.parse(await readFile(join(prior,'assembly-manifest-v3.json'),'utf8'));
const scenes = old.scenes.map(({output:ignored,...s}) => ({...s}));
const source = s => s.src?.replace('/private/tmp/octogate-v3-production/raw/',join(prior,'raw')+'/');
const image = s => s.image?.replace('/private/tmp/octogate-v3-production/graphics/',join(prior,'graphics')+'/');

// The first recorded settings frame shows the weekly-limit input. Hold the configured
// state through the phrase instead of cutting to a partially closed modal.
const protection = scenes.find(s=>s.name==='13-individual-protection');
Object.assign(protection,{ss:2.0,freeze:true,crop:'1280:720:160:70'});
scenes.find(s=>s.name==='14-orchestration-preview').crop='1280:720:160:70';
// The actual top audit row is easier to read than the old, overscrolled Orders crop.
for (const name of ['22-capital-denial','26-loss-denial','27b-nova-allowed','33-orion-denied']) {
  Object.assign(scenes.find(s=>s.name===name),{ss:name==='22-capital-denial'?1.0:0.8,freeze:true,crop:'1100:620:270:160'});
}
// Keep the complete historical receipt table and its explanatory footer.
for (const name of ['35-mainnet-table','36-nova-conflict','37-orion-independent','38-nova-after-atlas']) {
  scenes.find(s=>s.name===name).crop=undefined;
}

// Enlarge a genuine captured explanation beside a clearly labelled separate replay.
const replaySource = join(work,'breaker-source.png');
const replayCrop = join(work,'breaker-source-crop.png');
run('ffmpeg',['-hide_banner','-loglevel','error','-y','-ss','10.4','-i',join(base,'raw','05-mainnet-evidence.webm'),'-frames:v','1',replaySource]);
run('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',replaySource,'-vf','crop=570:410:230:415,scale=855:615:flags=lanczos','-frames:v','1',replayCrop]);
const replayPng = join(work,'breaker-replay-v4.png');
const browser = await chromium.launch({headless:true});
const page = await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
const cropData = (await readFile(replayCrop)).toString('base64');
await page.setContent(`<html><head><style>
*{box-sizing:border-box}body{margin:0;background:#081521;color:#f4f8fb;font-family:Arial,sans-serif}
.eyebrow{position:absolute;left:98px;top:70px;color:#75dfd5;font-size:23px;font-weight:700;letter-spacing:.12em}
h1{position:absolute;left:98px;top:116px;margin:0;font-size:46px;line-height:1.15}
.left{position:absolute;left:98px;top:205px;width:855px;height:615px;border:2px solid #35505e;border-radius:14px;overflow:hidden;background:white}
.left img{display:block;width:855px;height:615px}
.right{position:absolute;left:1000px;top:205px;width:820px;height:615px;padding:47px;background:#132936;border:2px solid #3d6170;border-radius:14px}
.small{font-size:26px;color:#c4d8e0;line-height:1.35}.code{margin-top:48px;font:700 33px Menlo,monospace;white-space:nowrap}
.deny{margin-top:25px;font-size:70px;font-weight:800;color:#ffb28e}.note{margin-top:40px;font-size:25px;color:#c4d8e0;line-height:1.4}
.footer{position:absolute;left:98px;top:856px;width:1724px;color:#a9bdc8;font-size:24px;line-height:1.4}
</style></head><body>
<div class="eyebrow">TAPEOUT · BREAKER #17</div><h1>Nova conflict: separate circuit replay</h1>
<div class="left"><img src="data:image/png;base64,${cropData}" alt="Captured evidence explanation"></div>
<div class="right"><div class="small">Deterministic previous-block replay<br>of the failed historical request</div><div class="code">step(17, 0x00, 0x0c)</div><div class="deny">→ deny 0x00</div><div class="note">Circuit result is replay evidence.<br>It was not emitted in the reverted receipt.</div></div>
<div class="footer">Historical X Layer receipt: Nova reverted (status 0x0). The circuit output was reproduced separately; these are distinct observations.</div>
</body></html>`);
await page.screenshot({path:replayPng});
await browser.close();
scenes.find(s=>s.name==='40-breaker-replay').image=replayPng;

const manifest=[];
const refresh=new Set(['13-individual-protection','14-orchestration-preview','22-capital-denial','26-loss-denial','27b-nova-allowed','33-orion-denied']);
for (const s of scenes) {
  const target=join(assembly,`${s.name}.mp4`);
  if (process.env.OCTOGATE_V4_REUSE==='1'&&existsSync(target)&&!refresh.has(s.name)) { manifest.push({...s,output:target}); continue; }
  if (s.image && s.name!=='40-breaker-replay') {
    await copyFile(join(prior,'assembly-v3',`${s.name}.mp4`),target);
  } else if (s.image) {
    const duration=s.end-s.at;
    run('ffmpeg',['-hide_banner','-loglevel','error','-y','-loop','1','-framerate','30','-i',image(s),'-t',duration.toFixed(3),'-vf','scale=1920:1080,setsar=1,fps=30','-an','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p',target]);
  } else {
    const src=source(s),duration=s.end-s.at,sourceSeconds=Number(probe(src).format.duration);
    if(s.ss>=sourceSeconds) throw new Error(`${s.name}: source trim exceeds recording`);
    const pad=s.freeze?duration+0.2:Math.max(0,duration-(sourceSeconds-s.ss)+0.15);
    // 16:9 contain/fill stage, with top title rail and bottom caption rail.
    const crop=s.crop?`crop=${s.crop},`:'';
    const tag=s.tag?`,drawtext=fontfile=/System/Library/Fonts/Supplemental/Arial.ttf:text='${s.tag}':fontsize=17:fontcolor=white:box=0:x=128:y=10`:'';
    const highlight=s.name==='36-nova-conflict'?`,drawbox=x=205:y=470:w=1510:h=65:color=0xffac6e@0.13:t=fill,drawbox=x=205:y=470:w=1510:h=65:color=0xffac6e@0.95:t=3`:'';
    const filter=`${s.freeze?'select=eq(n\\,0),':''}${crop}scale=1664:936:force_original_aspect_ratio=decrease:flags=lanczos,pad=1664:936:(ow-iw)/2:(oh-ih)/2:color=0x081521,pad=1920:1080:128:40:color=0x081521,setsar=1,fps=30,tpad=stop_mode=clone:stop_duration=${pad.toFixed(3)},trim=duration=${duration.toFixed(3)},setpts=PTS-STARTPTS${highlight}${tag}`;
    run('ffmpeg',['-hide_banner','-loglevel','error','-y','-ss',String(s.ss),'-i',src,'-vf',filter,'-an','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p',target]);
  }
  manifest.push({...s,output:target});
  console.log(`${s.name} ${s.at.toFixed(2)}–${s.end.toFixed(2)}`);
}
const list=join(assembly,'video-list-v4.txt');
await writeFile(list,manifest.map(s=>`file '${s.output}'`).join('\n')+'\n');
const joined=join(assembly,'joined-v4.mp4');
run('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',list,'-c:v','copy','-an',joined]);

// Split only the value-proposition subtitle at the actual visual/phrase change.
const oldSrt=await readFile(join(prior,'subtitles-v3.srt'),'utf8');
const blocks=oldSrt.trim().split(/\n\s*\n/).flatMap(b=>{
  if(b.includes('independently allocate capital, establish granular protections,')) return [
    '00:00:38,720 --> 00:00:40,400\nindependently allocate capital,',
    '00:00:40,400 --> 00:00:42,260\nestablish granular protections,'
  ];
  return [b.split('\n').slice(1).join('\n')];
});
const srt=join(work,'subtitles-v4.srt');
await writeFile(srt,blocks.map((b,i)=>`${i+1}\n${b}`).join('\n\n')+'\n');
const disclosure=`drawtext=fontfile=/System/Library/Fonts/Supplemental/Arial.ttf:text='SANDBOX | SIMULATED FUNDS AND AUTHORIZATION':fontsize=17:fontcolor=white:box=0:x=w-tw-128:y=10:enable='between(t\\,51.02\\,100.63)+between(t\\,123.04\\,134.87)'`;
const captionFilter=`${disclosure},subtitles=${srt}:force_style='FontName=Arial,FontSize=17,PrimaryColour=&H00FFFFFF,BackColour=&HCC081521,BorderStyle=3,Outline=0,Shadow=0,Alignment=2,MarginV=11'`;
run('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',joined,'-i',join(base,'narration-final.mp3'),'-vf',captionFilter,'-af','apad=pad_dur=1.36','-t','144.2','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',output]);
const final=probe(output),voice=Number(probe(join(base,'narration-final.mp3')).format.duration);
if(Number(final.format.duration)>=180||Math.abs(voice-142.8375)>0.02) throw new Error('Master narration or duration changed');
await writeFile(join(work,'assembly-manifest-v4.json'),JSON.stringify({masterNarrationDuration:voice,scenes:manifest,final},null,2));
console.log(JSON.stringify({output,duration:final.format.duration,voice,scenes:scenes.length}));
