// Presentation only: the server remains authoritative for token expiry and consumption.
export function recoveryFailure(code){
 if(code==='otp_expired')return {title:'ลิงก์หมดอายุหรือถูกใช้แล้ว',description:'ลิงก์นี้ไม่สามารถใช้ตั้งรหัสผ่านได้อีก กรุณาขอลิงก์ใหม่จากหน้าเข้าสู่ระบบ',state:'expired',icon:'⌛'};
 return {title:'ลิงก์ตั้งรหัสผ่านใช้ไม่ได้',description:'ไม่สามารถยืนยันลิงก์นี้ได้ กรุณาขอลิงก์ใหม่จากหน้าเข้าสู่ระบบ',state:'error',icon:'!'};
}
export const usedRecovery={title:'ลิงก์นี้เปลี่ยนรหัสผ่านไปแล้ว',description:'คุณบันทึกรหัสผ่านใหม่สำเร็จแล้ว ลิงก์นี้ใช้ซ้ำไม่ได้ หากต้องการเปลี่ยนอีกครั้ง กรุณาขอลิงก์ใหม่',state:'used',icon:'✓'};
// Capture before the Auth client consumes URL tokens; never persist a raw credential.
export function recoveryCallback(search,hash){const q=new URLSearchParams(search),h=new URLSearchParams(hash.replace(/^#/,''));return {error:q.get('error_code')||h.get('error_code')||q.get('error')||h.get('error')||q.get('error_description')||h.get('error_description'),fresh:Boolean(q.get('code')||(h.get('type')==='recovery'&&h.get('access_token')))};}
export const callback=typeof window==='undefined'?null:recoveryCallback(window.location.search,window.location.hash);
