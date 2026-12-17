export function passwordValidation(password,confirmation){
 if(password.length<8)return 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร';
 if(password!==confirmation)return 'รหัสผ่านทั้งสองช่องไม่ตรงกัน';
 return '';
}
export function passwordError(error){
 return ({same_password:'รหัสใหม่นี้ซ้ำกับรหัสเดิม กรุณาเลือกรหัสผ่านอื่น',weak_password:'รหัสผ่านนี้ยังไม่ปลอดภัยเพียงพอ กรุณาใช้รหัสที่ยาวและคาดเดายากขึ้น',session_not_found:'สิทธิ์ตั้งรหัสผ่านหมดอายุ กรุณาขอลิงก์ใหม่',session_expired:'สิทธิ์ตั้งรหัสผ่านหมดอายุ กรุณาขอลิงก์ใหม่',reauthentication_needed:'กรุณาขอลิงก์ตั้งรหัสผ่านใหม่เพื่อยืนยันตัวตนอีกครั้ง',over_request_rate_limit:'ลองบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่'})[error?.code]||'ยังบันทึกรหัสผ่านไม่ได้ กรุณาตรวจการเชื่อมต่อแล้วลองใหม่';
}
export async function saveNewPassword(auth,password,confirmation){
 const validation=passwordValidation(password,confirmation);if(validation)return {ok:false,message:validation};
 try{const {error}=await auth.updateUser({password});return error?{ok:false,message:passwordError(error)}:{ok:true};}
 catch{return {ok:false,message:'เชื่อมต่อไม่สำเร็จ กรุณาลองอีกครั้ง รหัสผ่านยังไม่ได้รับการยืนยันว่าบันทึกแล้ว'};}
}
