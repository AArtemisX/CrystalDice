import {art} from './card-art.js';
import {CARD_BY_CASE} from './card-missions.mjs';
import {lessons,reference,goalResults,guideGoals} from './lessons.js';
import {escape as esc} from './ui.js';

export function lessonView(id,report){
 const lesson=lessons[id];
 const goals=report?goalResults(id,report):lesson.goals.map(goal=>({goal}));
 const date=report?new Date(report.finished).toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'numeric'}):'';
 return `<section class="learn-sheet">
 ${art(lesson.card||CARD_BY_CASE[id]||(id==='night-camera'?'CRD-03':''),'badge')}
 <small>${report?'ผลของฉัน · ผ่าน '+Number(report.count)+' รอบ · ล่าสุด '+esc(date):'บทเรียน 5E · ก่อนเริ่มภารกิจ'}</small>
 <h2>${esc(lesson.title)}</h2>
 <p class="learn-ref">${esc(reference(id))}</p>
 ${report?`<p class="learn-insight">${esc(lesson.summary)}</p>`:''}
 <b>${report?'ผลตามจุดประสงค์รอบล่าสุด':'เมื่อจบภารกิจ ฉันจะทำได้'}</b>
 <ol>${goals.map(({goal,status,review,step},i)=>`<li><i>${i+1}</i><span>${esc(goal)}
 ${status?`<small class="${review?'practice':''}">${step} · ${status}</small>`:''}</span></li>`).join('')}</ol>
 ${report?`<div class="learn-talk"><b>ชวนคุยกับเพื่อน</b><br>${esc(lesson.reflect)}</div>
 <small>นับครั้งที่ส่งแล้วต้องแก้ในแต่ละขั้น ไม่รวมการลองก่อนส่งหรือการตั้งสมมติฐาน คำอธิบายของผู้เรียนให้ครูประเมินเพิ่มเติม</small>`:''}
 <details><summary>จุดประสงค์ในคู่มือและที่มา</summary>${guideGoals(id).map(t=>`<p>${esc(t)}</p>`).join('')}ประยุกต์จากคู่มือการจัดการเรียนรู้ปัญญาประดิษฐ์และเทคโนโลยีดิจิทัลอย่างมีจริยธรรม ระดับมัธยมศึกษา ของ สสวท. และ สพธอ. จุดประสงค์ในเกมวัดเฉพาะทักษะที่ฝึกในภารกิจนี้</details>
 </section>`;
}
