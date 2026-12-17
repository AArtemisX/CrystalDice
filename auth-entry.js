// Route Auth callbacks before the SDK can consume the URL or the home redirect drops it.
(()=>{
 const q=new URLSearchParams(location.search),h=new URLSearchParams(location.hash.replace(/^#/,''));
 if(q.get('oauth')==='google')return; // Login owns OAuth completion/errors; never route these to password recovery.
 const type=q.get('type')||h.get('type');
 const error=q.has('error')||h.has('error')||q.has('error_code')||h.has('error_code');
 const callback=type==='recovery'||type==='signup'||type==='email_change'||q.has('code')||error;
 if(callback){
  const page=type==='signup'||type==='email_change'?'confirm-email.html':'reset-password.html';
  location.replace(page+location.search+location.hash);
 }else if(/(?:\/|\/index\.html)$/.test(location.pathname))location.replace('login.html');
})();
