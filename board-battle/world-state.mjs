import {TILES} from './catalog.mjs';
import {BOARD_TILES,buildTilePath} from '../map-3d/board-data.js';

const looks={
 MAINFRAME:['#137e8b','#004656','⌂','START'],
 DATA_NODE:['#3780da','#164590','◆','DATA'],
 SECURITY_CHECK:['#7757cc','#422695','⬡','CHECK'],
 ETHICS_COUNCIL:['#379b74','#0c6244','⚖','ETHICS'],
 BLACK_MARKET:['#eb8e28','#994708','▣','SHOP'],
 CRISIS_ZONE:['#dc5264','#9d203f','!','CRISIS'],
 CORE_CHAMBER:['#ad56bf','#6b247f','✦','CORE']
};
export const teamColors={Guardian:'#008c91',Rogue:'#dc4262'};
export const seatColors=['#06bed0','#fa5670','#2566dc','#ff9036'];
export function pawnColor(players,i){
 const team=players[i].faction;
 return seatColors[(team==='Guardian'?0:1)+(players.slice(0,i).some(p=>p.faction===team)?2:0)];
}
export function worldTiles(match){
 return TILES.map(t=>{
  const node=match.nodes[t.index];
  const [base,dark,glyph,label]=looks[t.type];
  const locked=node&&Math.max(node.lockedUntil,match.dataDisabledUntil)>match.round;
  const color=locked?'#687c88':teamColors[node?.faction]||base;
  const shortLabel=locked?'LOCK':node?.faction?.toUpperCase()||label;
  return {...t,position:BOARD_TILES[t.index].position,visual:{color,dark,glyph,shortLabel}};
 });
}
// A single update may include several bot turns. Animate only paths whose
// endpoint still agrees with the authoritative position after all effects.
export function frameChanges(previous,match){
 const entries=previous?match.audit.slice(previous.audit.length):[];
 const moves={};
 for(const p of match.players){
  const from=previous?.players.find(v=>v.id===p.id)?.position;
  if(from===undefined||from===p.position)continue;
  const roll=entries.find(e=>e.actor===p.id&&e.type==='ROLL');
  if(!roll||!roll.steps)continue;
  const path=buildTilePath(from,roll.steps);
  if(path.at(-1)===p.position)moves[p.id]={id:roll.sequence,from,path,duration:Math.min(.22,1.45/path.length)};
 }
 const last=match.audit.findLast(e=>e.type==='ROLL');
 return {moves,dice:(last?.dice||match.dice).map(value=>({value,id:last?.sequence||0}))};
}
