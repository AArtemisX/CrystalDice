import {useRef,useState} from 'react';
import {html} from '../../map-3d/runtime.js';
import {CHARACTER_BY_ID} from '../../characters/character-roster.js';
import {listChannels,switchChannel,useVisitors} from '../data/visitor-feed.js';
import {zoneAt} from '../config/palace-layout.js';

// Players in this channel, and the channel picker (palace plan item 7): public channels of 30 that fill in
// order, or a classroom channel a teacher opens by sharing a code (4–8 letters or digits).
export function People(){
  const {members,self,notice,resume,channel}=useVisitors();
  const dialog=useRef();
  const [channels,setChannels]=useState(null);
  const [code,setCode]=useState('');
  const [error,setError]=useState('');
  const open=()=>{
    dialog.current.showModal();
    setError('');
    setChannels(null);
    listChannels().then(r=>setChannels(r.channels)).catch(()=>setChannels([]));
  };
  const go=id=>{switchChannel(id);dialog.current.close();};
  const joinClass=event=>{
    event.preventDefault();
    const value=code.trim().toUpperCase();
    if(!/^[A-Z0-9]{4,8}$/.test(value)){setError('รหัสห้องเรียนใช้ตัวอักษรอังกฤษหรือตัวเลข 4–8 ตัว');return;}
    go('class-'+value);
  };
  return html`<div class="cp-people">
    <button class="cp-social-count" type="button" disabled=${!members.length&&!resume} onClick=${resume||open}>
      <i></i> ในวัง · ${notice}
    </button>
    <dialog ref=${dialog} class="pl-dialog" aria-labelledby="visitors-title">
      <header><h2 id="visitors-title">ผู้เล่นในวัง · ${notice}</h2><button aria-label="ปิด" onClick=${()=>dialog.current.close()}>×</button></header>
      ${members.map(m=>{
        const hero=CHARACTER_BY_ID[m.characterId]||CHARACTER_BY_ID.alexander;
        return html`<div class="cp-person" key=${m.id}>
          <img src=${hero.artwork.src.replace('assets/','assets/thumbs/')} alt=""/>
          <span><b>${m.name}${m.id===self?' (คุณ)':''}</b>
          <small>${hero.displayName} · ${zoneAt(m.x,m.z)?.nameTh||'ระเบียงสวน'}${m.y>2?' · ชั้นบน':''}</small></span>
        </div>`;
      })}
      <section class="cp-channels" aria-labelledby="channels-title">
        <h3 id="channels-title">ช่องของวัง</h3>
        <p>แต่ละช่องรับได้ 30 คน เห็นและแชตกับคนในช่องเดียวกันเท่านั้น</p>
        <div class="cp-channel-list">
          ${channels===null?html`<small>กำลังโหลดรายชื่อช่อง…</small>`:channels.map(c=>html`<button type="button" key=${c.id} class=${c.id===channel?'is-current':''} disabled=${c.id===channel||c.count>=c.capacity} onClick=${()=>go(c.id)}>
            <b>${c.label}</b><small>${c.count}/${c.capacity} คน${c.id===channel?' · อยู่ที่นี่':''}</small>
          </button>`)}
        </div>
        <form class="cp-class-form" onSubmit=${joinClass}>
          <label for="class-code">รหัสห้องเรียน (ครูเป็นคนแจก)</label>
          <span><input id="class-code" value=${code} maxLength=${8} autoComplete="off" placeholder="เช่น M2A01" onInput=${e=>setCode(e.target.value)}/>
          <button type="submit">เข้าห้องเรียน</button></span>
          ${error&&html`<small role="alert">${error}</small>`}
        </form>
        ${channel?.startsWith('class-')&&html`<button type="button" class="cp-channel-leave" onClick=${()=>go('auto')}>ออกจากห้องเรียน กลับช่องทั่วไป</button>`}
      </section>
    </dialog>
  </div>`;
}
