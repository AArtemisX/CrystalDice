// The palace and lightweight lobby share the same session character.
import { CHARACTER_BY_ID, CHARACTER_ROSTER, isSelectableCharacter } from "./characters/character-roster.js";
import { readScenarioCharacterSelection, writeScenarioCharacterSelection } from "./characters/character-session.js";
import {equipped} from './board-battle/skins.js';
import {api} from './board-battle/ui.js';
import { SKILLS } from "./board-battle/catalog.mjs";
import { supabase } from "./supabase-client.js";

async function renderCharacter() {
  const panel = document.querySelector("#lobby-squad");
  if (!panel) return;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  let character = readScenarioCharacterSelection()?.character;
  if (!character) {
    const { data } = await supabase.from("profiles").select("selected_character_code").eq("id",user.id).single();
    character = isSelectableCharacter(data?.selected_character_code)
      ? CHARACTER_BY_ID[data.selected_character_code]
      : CHARACTER_ROSTER.find(item => isSelectableCharacter(item.id));
    writeScenarioCharacterSelection(character.id);
  }
  const portrait = panel.querySelector(".lg-squad-portrait img");
  portrait.src = character.artwork.src.replace(/^assets\//,"assets/thumbs/");
  api('progress').then(s=>{const skin=equipped(s,character.id);if(skin)portrait.src=skin.thumb}).catch(()=>{});
  portrait.alt = character.displayName;
  portrait.style.objectPosition = character.portrait.objectPosition;
  panel.querySelector(".lg-squad-name").textContent = character.displayName;
  panel.querySelector(".lg-squad-preset").textContent = `AI World · ${SKILLS[character.id].name} · ดูสถานะที่การ์ดและภารกิจ`;
  panel.dataset.state = "ready";
}
void renderCharacter();
addEventListener("palace-selection",renderCharacter);
addEventListener("pageshow", event => { if (event.persisted) void renderCharacter(); });
