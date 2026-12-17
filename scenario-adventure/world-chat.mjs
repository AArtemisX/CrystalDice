import {randomUUID} from 'node:crypto';
export class WorldChat{
 constructor({now=Date.now}={}){this.now=now;this.messages=[];this.last=new Map();}
 list(){this.messages=this.messages.slice(-1000);const cutoff=this.now()-86400000;for(const [id,t] of this.last)if(t<cutoff)this.last.delete(id);return structuredClone(this.messages);}
 send(user,profile,body){if(!user?.id)throw Error('AUTH_REQUIRED');if(typeof body!=='string'||!body.trim()||body.trim().length>500)throw Error('INVALID_MESSAGE');const now=this.now();if(this.last.has(user.id)&&now-this.last.get(user.id)<2000)throw Error('CHAT_RATE_LIMIT');this.last.set(user.id,now);const message={id:randomUUID(),sender_id:user.id,display_name:String(profile?.display_name||profile?.username||'ผู้เล่น').slice(0,80),body:body.trim(),created_at:new Date(now).toISOString()};this.messages.push(message);this.list();return structuredClone(message);}
}
