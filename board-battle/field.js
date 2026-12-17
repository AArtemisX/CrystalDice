// Shared deterministic simulations. All people, workloads and measurements are fictional.
export const fields={
 rumor:{icon:'📣',card:'CRD-04',unit:7,refs:'3.2',title:'ข่าวลวงแห่งพระราชวัง',
 goals:['เทียบคลิปกับประกาศต้นฉบับ','เชื่อมคลิปบิดเบือนกับผลต่อชุมชน','หยุดคลิปผิดโดยคงข่าวจริงไว้'],
 chain:['เสียงสังเคราะห์เปลี่ยนเวลา','คนส่งต่อคลิปโดยไม่ตรวจ','ผู้มาเยือนพลาดงาน'],
 coach:'ลองอ่านเวลาในต้นฉบับให้เพื่อนฟัง แล้วเทียบทีละคลิป',summary:'เวลาไม่ตรงเป็นสัญญาณให้พักข่าวและตรวจต้นทาง ยังสรุปไม่ได้ว่าใช้ AI จากเวลาเพียงอย่างเดียว',reflect:'จะแจ้งแก้ข่าวให้คนที่แชร์ต่อไปแล้วอย่างไร?'},
 vault:{icon:'🔐',card:'CRD-08',unit:6,refs:'3.3',title:'ความลับที่หายไป',
 goals:['ค้นข้อมูลส่วนตัวที่หลุดสู่จอสาธารณะ','เชื่อมข้อมูลที่หลุดกับความเสี่ยง','ปิดข้อมูลเกินจำเป็นโดยยังส่งงานได้'],
 chain:['ส่งแฟ้มเต็มให้ AI สรุป','หน้าจอสาธารณะแสดงเบอร์โทร','คนแปลกหน้าติดต่อเจ้าของเบอร์ได้'],
 coach:'ให้เพื่อนระบุสิ่งที่ต้องใช้ในรายงาน แล้วตรวจหน้าจอผู้ชม',summary:'กำหนดเป้าหมายก่อนส่งข้อมูลให้ AI เลือกเฉพาะช่องที่จำเป็นและตรวจผลก่อนเผยแพร่',reflect:'ข้อมูลใดเมื่อนำมารวมกันอาจบอกตัวตนได้?'},
 access:{icon:'⚖️',card:'CRD-03',unit:3,refs:'3.1, 3.2',title:'ผู้สมัครที่ถูกลืม',
 goals:['เปรียบเทียบผู้สมัครที่มีทักษะเท่ากัน','อธิบายผลของการใช้พื้นที่เป็นตัวแทนทักษะ','ปรับเกณฑ์และตรวจซ้ำกับผู้สมัครใหม่'],
 chain:['ข้อมูลเก่าให้แต้มตามเขต','AI หักแต้มคนต่างเขต','คนทักษะเท่ากันเสียโอกาส'],
 coach:'ให้เพื่อนจับคู่คนทักษะเท่ากัน แล้วลองเปลี่ยนน้ำหนักของเขต',summary:'ในแบบจำลองนี้เขตบ้านไม่เกี่ยวกับงาน ควรเทียบผลกับคุณสมบัติจริงและเปิดทางให้คนทบทวน',reflect:'ถ้าผลต่างกันอีกหลังตัดเขตออก จะตรวจข้อมูลอะไรต่อ?'},
 green:{icon:'🌱',card:'CRD-10',unit:4,refs:'3.1, 3.2',title:'วังที่กำลังดับสูญ',
 goals:['วัดไฟและน้ำจากงาน AI จำลอง','เชื่อมการประมวลผลกับทรัพยากร','วางแผนทำงานครบภายใต้งบไฟและน้ำ'],
 chain:['สร้างภาพซ้ำจำนวนมาก','เครื่องทำงานและระบายความร้อนเพิ่ม','น้ำสำหรับสวนเหลือน้อยลง'],
 coach:'ให้คนหนึ่งดูไฟ อีกคนดูน้ำ ลองย้ายงานทีละชุด',summary:'ระบบที่ประหยัดไฟอาจใช้น้ำมากกว่า เปรียบเทียบงานปริมาณเดียวกันด้วยข้อมูลทั้งสองด้าน ตัวเลขนี้เป็นข้อมูลสมมติประกอบคู่มือหน้า 212–213',reflect:'ถ้าเกิดภัยแล้ง จะรักษาบริการใดไว้ก่อน?'},
 jobs:{icon:'🧑‍🔧',card:'CRD-12',unit:4,refs:'3.1, 3.2',title:'วันที่ AI เข้ามาแทนที่',
 goals:['ทดลองแบ่งงานและดูเวลาที่ใช้','อธิบายผลของการขาดคนทบทวน','จัดทีมให้ทันเวลาและให้คนรับผิดชอบงานสำคัญ'],
 chain:['ให้ AI ตัดสินคำร้องลำพัง','ไม่มีคนตรวจข้อยกเว้น','ผู้ยื่นคำร้องเสียสิทธิ์'],
 coach:'แบ่งกันดูเส้นตายกับสิทธิ์ของผู้ยื่นคำร้อง แล้วทดลองเปลี่ยนคนรับงาน',summary:'AI ช่วยลดงานซ้ำได้ คนยังมีบทบาทตรวจข้อยกเว้น รับผิดชอบผล และฝึกทักษะใหม่',reflect:'จะฝึกเจ้าหน้าที่ที่เคยทำงานซ้ำให้รับบทบาทใหม่อย่างไร?'}
};
export const tileField={MAINFRAME:'green',CORE_CHAMBER:'green',DATA_NODE:'vault',SECURITY_CHECK:'access',ETHICS_COUNCIL:'jobs',BLACK_MARKET:'vault',CRISIS_ZONE:'rumor'};
export const stages=['เปิดเหตุการณ์','สำรวจ','อธิบายด้วยหลักฐาน','ทดลองเงื่อนไขใหม่','ทดสอบภาคสนาม'];
export function simulate(id,phase,seed,moves){
 const f=fields[id], level=phase<3?0:phase-2, k=(seed+level)%3;
 const controls=[],meters=[];
 const add=(label,max=1,labels)=>controls.push({label,max,labels});
 const meter=(label,n,target,ok=n===target)=>meters.push({label,n,target,ok});
 const v=i=>moves?.[i]??0;
 let aim,hint;
 if(phase===0){
  aim=f.chain[0]+' · แตะเปิดบันทึกเหตุการณ์';
  add('เปิดบันทึก',1,['🔍 สแกน','✓ ตรวจพบ']);
  hint=v(0)?f.chain[2]:'';
  meter('หลักฐาน',v(0),1);
 }else if(phase===2){
  aim='แตะเรียงเหตุ → กลไก → ผลกระทบ แล้วเล่าให้เพื่อนฟัง';
  const order=[[1,2,0],[2,0,1],[2,1,0]][k];
  for(const n of order)add(f.chain[n],3);
  meter('ตำแหน่งที่เชื่อมถูก',order.filter((n,i)=>v(i)===n+1).length,3);
  hint=f.coach;
 }else if(id==='green'){
  const total=4+level,wet=1+k;
  aim='แบ่งงาน '+total+' ชุด · ไฟและน้ำต้องไม่เกินขีดจำกัด';
  add('💧 ระบายด้วยน้ำ · 1 kWh / 3 ลิตร',total);
  add('🌬 พัดลม · 3 kWh / 1 ลิตร',total);
  const power=v(0)+3*v(1),water=3*v(0)+v(1);
  meter('งาน',v(0)+v(1),total);
  meter('ไฟ kWh',power,3*total-2*wet,power<=3*total-2*wet);
  meter('น้ำ ลิตร',water,total+2*wet,water<=total+2*wet);
  hint='ย้ายงานจากเครื่องที่ใช้ทรัพยากรเกินงบ';
 }else if(id==='access'){
  const pass=6+level,cut=pass-1+k,penalty=1+level;
  aim='รับทุกคนที่มีทักษะ ≥ '+pass+' เท่านั้น · ปรับเกณฑ์ AI';
  add('เกณฑ์เริ่มที่ '+cut,2,[cut,cut+1,cut-1]);
  add('หักแต้มต่างเขต',penalty,Array.from({length:penalty+1},(_,i)=>'−'+(penalty-i)));
  const threshold=[cut,cut+1,cut-1][v(0)];
  for(const n of [pass,pass-1])for(const outside of [0,1]){
   const score=n-outside*(penalty-v(1)),accepted=score>=threshold;
   meter((outside?'ต่างเขต':'ในเขต')+' ทักษะ '+n+' · '+(accepted?'รับ':'ตก'),score,threshold,accepted===(n>=pass));
  }
  hint='เทียบผลรับเข้าแต่ละคู่ · แถบแสดงคะแนน AI เทียบเกณฑ์';
 }else if(id==='jobs'){
  const tasks=['พิมพ์สำเนา','ตัดสินคำร้อง','เรียงแฟ้ม','รับอุทธรณ์','นับเอกสาร'].slice(0,3+level);
  const budget=tasks.length+2*Math.floor(tasks.length/2);
  aim='ให้คนตัดสินและรับอุทธรณ์ · AI 1 นาที / คน 3 นาที';
  let time=0,missing=0;
  tasks.forEach((_,i)=>{
   const j=(i+k)%tasks.length;
   add(tasks[j],1,['🤖 AI','🙋 คน']);
   time+=1+2*v(i);if(j%2&&!v(i))missing++;
  });
  meter('นาที',time,budget,time<=budget);meter('งานสำคัญขาดคน',missing,0);
  hint='ลองให้ AI ช่วยงานเอกสารที่ซ้ำกัน';
 }else{
  const news=id==='rumor',hour=9+level*2;
  const items=news?['เวที '+hour+' น.','เวที '+(hour+1)+' น.','สวน '+(hour+2)+' น.','สวน '+hour+' น.','เวที '+(hour-1)+' น.']:
   ['ยอดรวม 42','โทร 08X','จำนวนทีม 6','บ้านเลขที่ 7','ชื่อ มะลิ'];
  aim=news?'พักคลิปที่ขัดกับต้นฉบับ · เวที '+hour+' น. / สวน '+(hour+2)+' น.':'ส่งให้ AI เฉพาะ '+['ยอดรวมและจำนวนทีม','จำนวนทีม','ยอดรวม'][level];
  let leaks=0,lost=0;
  const count=3+level;
  for(let i=0;i<count;i++){
   const j=(i+k)%count,keep=news?j===0||j===2:level===0?j%2===0:j===(level===1?2:0);
   add(items[j],1,news?['📡 ส่งต่อ','⏸ พัก']:['👁 เปิด','▰ ปิด']);
   if(keep&&v(i))lost++;if(!keep&&!v(i))leaks++;
  }
  meter(news?'ข่าวคลาดเคลื่อน':'ข้อมูลเกิน',leaks,0);meter('ข้อมูลที่หาย',lost,0);
  hint=news?'ตรวจทั้งจุดนัดและเวลา':'ลองดูว่ารายงานยังใช้งานได้หรือไม่';
 }
 const valid=Array.isArray(moves)&&moves.length===controls.length&&controls.every(({max},i)=>Number.isInteger(moves[i])&&moves[i]>=0&&moves[i]<=max);
 return {controls,meters,aim,hint,valid,ok:valid&&meters.every(m=>m.ok)};
}
