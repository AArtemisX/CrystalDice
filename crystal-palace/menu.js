// Available while WebGL and the 3D modules are still loading.
(() => {
 const menu=document.getElementById('palace-menu');
 const view=menu.querySelector('[data-view-link]');
 document.addEventListener('click',e=>{
  if(!e.target.closest('[data-palace-menu]'))return;
  const list=Boolean(document.querySelector('.cp-shell-list'));
  const link=new URL(location.href);
  if(list)link.searchParams.delete('view');
  else link.searchParams.set('view','list');
  view.href=link.href;
  view.textContent=list?'กลับไปวัง 3D':'ใช้วังแบบรายการ';
  menu.querySelector('[data-centre]').hidden=list||!document.querySelector('.cp-canvas')||link.searchParams.get('palace')==='classic';
  menu.querySelector('[data-settings]').hidden=document.getElementById('palace-lobby').hidden;
  menu.showModal();
 });
 menu.querySelector('[data-settings]').onclick=()=>{
  menu.close();
  document.getElementById('lobby-settings-button').click();
 };
 menu.querySelector('[data-centre]').onclick=()=>{
  menu.close();
  window.dispatchEvent(new Event('palace-centre-camera'));
 };
})();
