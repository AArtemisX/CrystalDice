export function nameOf(profile){return profile?.display_name||profile?.username||'ผู้เล่น';}
export function orderedFriends(friends,messages){const last=new Map();for(const m of messages){const t=Date.parse(m.created_at)||0;if(t>(last.get(m.conversation_id)||0))last.set(m.conversation_id,t);}return [...friends].sort((a,b)=>(last.get(b.conversationId)||0)-(last.get(a.conversationId)||0)||nameOf(a).localeCompare(nameOf(b),'th'));}
export function badgeText(count){return count>99?'99+':String(count);}

export function mergeChatMessages(existing,incoming){const byId=new Map(existing.map(m=>[m.id,m]));for(const m of incoming)byId.set(m.id,m);return [...byId.values()].sort((a,b)=>a.created_at.localeCompare(b.created_at)||a.id.localeCompare(b.id));}
export function atChatBottom(list){return list.scrollHeight-list.scrollTop-list.clientHeight<60;}
