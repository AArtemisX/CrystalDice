import {presetAvatarUrl} from './avatar-catalog.mjs';
import { clearAuthSession, supabase } from "./supabase-client.js";
import { startSocialPresence, onSocialPresenceChange } from "./social-presence.js";

const escapeFriend=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const palaceHUD = document.querySelector("#palace-lobby");
const toast = document.querySelector("#toast");

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2600);
}

function showPlayer(profile) {
  const name = (profile.display_name || profile.username).trim().slice(0, 18);
  const firstLetter = name.charAt(0).toUpperCase();
  document.querySelectorAll("#nav-player-name, #squad-player-name, #welcome-name")
    .forEach((node) => node.textContent = name.toUpperCase());
  document.querySelectorAll("#avatar-letter, #squad-avatar")
    .forEach((node) => node.textContent = firstLetter);
}

let previewProfiles=[],previewPresence=new Map(),previewOnlineIds=new Set();
function renderFriendPreview(){
 document.querySelectorAll('[data-lobby-friend]').forEach(row=>{
  const id=row.dataset.lobbyFriend,online=previewPresence.get(id)?.share_online_status!==false&&previewOnlineIds.has(id);
  row.querySelector('small').textContent=online?'ออนไลน์':'ออฟไลน์';
  row.querySelector('.presence-dot').className='presence-dot '+(online?'online':'offline');
 });
}
onSocialPresenceChange(ids=>{previewOnlineIds=ids;renderFriendPreview();});
async function loadFriendPreview(userId) {
  const { data: relationships, error } = await supabase.from("friendships").select("user_a,user_b").or(`user_a.eq.${userId},user_b.eq.${userId}`);
  if (error) {
    document.querySelector("#lobby-friend-preview").textContent = "โหลดเพื่อนไม่สำเร็จ";
    return;
  }
  const ids = (relationships || []).map((item) => item.user_a === userId ? item.user_b : item.user_a);
  document.querySelector("#lobby-friend-count").textContent = `${ids.length} คน`;
  if (!ids.length) {
    document.querySelector("#lobby-friend-preview").innerHTML = `<div class="social-empty small">ยังไม่มีเพื่อน ลองแชร์ลิงก์เชิญของคุณ</div>`;
    return;
  }
  const [{data:profiles},{data:presence,error:presenceError}] = await Promise.all([
 supabase.from("profiles").select("id,username,display_name,avatar_url").in("id",ids.slice(0,3)),
 supabase.from("user_presence").select("user_id,share_online_status").in("user_id",ids.slice(0,3))]);
 previewProfiles=profiles||[];
 previewPresence=new Map((presence||[]).map(p=>[p.user_id,p]));
 if(presenceError)previewProfiles.forEach(p=>previewPresence.set(p.id,{share_online_status:false}));
  document.querySelector("#lobby-friend-preview").innerHTML = (profiles || []).map((profile) => {
    const name = profile.display_name || profile.username;
    return `<button type="button" data-lobby-friend="${escapeFriend(profile.id)}" class="lobby-friend-row"><span class="avatar">${presetAvatarUrl(profile.avatar_url)?`<img class="profile-avatar-image" src="${presetAvatarUrl(profile.avatar_url)}" alt=""/>`:escapeFriend(name.charAt(0).toUpperCase())}</span><span><strong>${escapeFriend(name)}</strong><small>ออฟไลน์</small></span><i class="presence-dot offline"></i></button>`;
  }).join("");
  renderFriendPreview();
}

export async function loadLobby(player) {
  const { data: { user }, error: userError } = player ? {data:player} : await supabase.auth.getUser();
  if (userError || !user) {
    window.location.replace("login.html");
    return;
  }
  if (!player) startSocialPresence(user.id);

  const [profileResult, onlineResult, missionResult, learningResult, inventoryResult, characterResult, lessons] = await Promise.all([
    player ? { data: player.profile } : supabase.from("profiles").select("username, display_name, level, xp, credits, selected_character_code").eq("id", user.id).single(),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "online"),
    supabase.from("missions").select("id, title, description, target_count, reward_xp").eq("is_active", true).eq("mission_type", "daily").limit(1).maybeSingle(),
    supabase.from("player_learning_progress").select("lesson_id").eq("user_id", user.id).eq("status", "completed"),
    supabase.from("player_inventory").select("item_code", { count: "exact" }).eq("user_id", user.id),
    supabase.from("characters").select("code", { count: "exact", head: true }),
    supabase.from("learning_lessons").select("id").eq("is_active", true),
  ]);

  if (profileResult.error) {
    showToast(profileResult.error.message);
    return;
  }

  if (!palaceHUD) showPlayer(profileResult.data);
  document.querySelector("#player-xp").textContent = profileResult.data.xp ?? "–";
  const completed = new Set((learningResult.data || []).map(row => row.lesson_id));
  const total = lessons.data?.length;
  const passed = lessons.data?.filter(row => completed.has(row.id)).length;
  const available = total != null && !learningResult.error;
  document.querySelector("#lesson-count").textContent = available ? `${passed} / ${total}` : "–";
  document.querySelector("#learning-progress-bar").style.width = available && total ? `${100 * passed / total}%` : "0%";
  document.querySelector("#item-count").textContent = inventoryResult.count ?? "–";
  document.querySelector("#character-count").textContent = characterResult.count ?? "–";
  document.querySelector(".players-online strong").textContent = onlineResult.count?.toLocaleString("th-TH") ?? "–";

  const mission = missionResult.data;
  if (mission?.target_count > 0) {
    const { data: progress, error: progressError } = await supabase
      .from("player_mission_progress")
      .select("progress")
      .eq("user_id", user.id)
      .eq("mission_id", mission.id)
      .maybeSingle();
    const current = Math.min(progress?.progress || 0, mission.target_count);
    const percent = Math.round((current / mission.target_count) * 100);
    document.querySelector("#mission-title").textContent = mission.title;
    document.querySelector("#mission-description").textContent = mission.description || "ทำภารกิจให้สำเร็จเพื่อรับรางวัล";
    document.querySelector("#mission-reward").textContent = `+${mission.reward_xp} XP`;
    document.querySelector("#mission-progress-text").textContent = progressError ? "–" : `${current} / ${mission.target_count}`;
    document.querySelector("#mission-progress-bar").style.width = `${percent}%`;
  } else {
    document.querySelector("#mission-title").textContent = missionResult.error ? "โหลดภารกิจไม่สำเร็จ" : "ยังไม่มีภารกิจวันนี้";
    for (const id of ["mission-description","mission-progress-text","mission-reward"]) document.getElementById(id).textContent = "";
    document.querySelector("#mission-progress-bar").style.width = "0%";
  }
  if (palaceHUD) {
    document.querySelector("#pl-daily-title").textContent = document.querySelector("#mission-title").textContent;
    document.querySelector("#pl-daily-status").textContent = ["mission-progress-text","mission-reward"].map(id=>document.getElementById(id).textContent).filter(Boolean).join(" · ");
  }

  if (!player) await supabase
    .from("profiles")
    .update({ status: "online", last_seen_at: new Date().toISOString() })
    .eq("id", user.id);
  await loadFriendPreview(user.id);
}

document.querySelector("#logout-button").addEventListener("click", async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    await supabase
      .from("profiles")
      .update({ status: "offline", last_seen_at: new Date().toISOString() })
      .eq("id", user.id);
  }
  await clearAuthSession();
  window.location.replace("login.html");
});

if (!palaceHUD) await loadLobby();

