// Read-only Supabase access for the Crystal Palace (Phase 3). SELECT queries only — the palace never
// unlocks cards, stamps passports or grants rewards; those stay with the lesson / quiz server flow.
import { REQUIRED_LESSON_CODES } from "../config/exhibits.js";

export async function fetchPalaceData(supabase, userId) {
  const [lessons, progress, rewards, cards] = await Promise.all([
    supabase.from("learning_lessons").select("id,code,title,category,unlock_order").eq("is_active", true).in("code", REQUIRED_LESSON_CODES),
    supabase.from("player_learning_progress").select("lesson_id,status,mission_completed_at,quiz_passed_at,best_quiz_score,updated_at").eq("user_id", userId),
    supabase.from("lesson_rewards").select("lesson_id,action_card_id,minimum_score").eq("is_active", true),
    supabase.from("action_cards").select("id,name,card_type,education").eq("is_active", true),
  ]);
  for (const result of [lessons, progress, rewards, cards]) if (result.error) throw result.error;
  const active=cards.data||[];
  return {lessons:lessons.data||[],progress:progress.data||[],rewards:(rewards.data||[]).filter(row=>active.some(card=>card.id===row.action_card_id)),
    unlocks:active.map(card=>({action_card_id:card.id})),cards:active};
}
