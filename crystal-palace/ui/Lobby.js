import {mountHub} from './PalaceHub.js';
import {mountShop} from './CrystalShop.js';
// The DOM remains mounted across camera and zone changes, just like the chat widget.
export function mountLobby(player) {
  const hud = document.getElementById("palace-lobby");
  const { profile } = player;
  const name = profile.display_name || profile.username || "Player";
  document.getElementById("nav-player-name").textContent = name;
  document.getElementById("avatar-letter").textContent = name.slice(0, 1);
  document.getElementById("player-level").textContent = profile.level ?? "–";
  document.getElementById("player-xp").textContent = profile.xp ?? "–";
  mountHub();
  mountShop();

  hud.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.open) document.getElementById(button.dataset.open).showModal();
    if (button.matches("[data-close]")) button.closest("dialog").close();

  });
  hud.hidden = false;
  // A failed secondary query must not block walking or opening the other menus.
  return Promise.all([
    import("../../lobby.js").then(({ loadLobby }) => loadLobby(player)),
    import("../../lobby-deck.js"),
    import("../../friend-room-ui.js"),
    import("../../social-bell.js"),
    import("../../avatar-picker.js"),
    import("../../lobby-settings.js"),
  ]);
}
