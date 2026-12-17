# ติดตั้งอีเมล AI District ใน Supabase

1. Authentication → Email Templates → Confirm signup: Subject `ยืนยันอีเมลเพื่อเริ่มผจญภัยใน AI District`; วาง HTML จาก confirm-signup.html
2. Reset password: Subject `ตั้งรหัสผ่านใหม่สำหรับ AI District`; วาง HTML จาก reset-password.html
3. คง `{{ .ConfirmationURL }}` ในปุ่มทั้งสอง ห้ามเปลี่ยนเป็น URL เว็บธรรมดา เพราะต้องผ่านการยืนยัน token จริง
4. Authentication → URL Configuration: Site URL เป็นโดเมนเว็บจริง; Redirect URLs เพิ่ม URL เต็มของ confirm-email.html และ reset-password.html บนโดเมนจริง รวม localhost หากใช้ทดสอบ. authRedirectUrl ใน supabase-client.js ใช้เว็บและ directory ที่กำลังเปิดอยู่ รวม localhost และ dist แล้ว
5. Deploy ไฟล์ frontend ที่แก้ แล้วขออีเมลใหม่จากหน้าเข้าสู่ระบบ ลิงก์เก่าที่หมดอายุจะกลับมาใช้ไม่ได้แม้แก้ URL แล้ว

รอบนี้เตรียมไฟล์เท่านั้น ยังไม่ได้แก้ Dashboard หรือส่งอีเมลจริง. ห้ามเปิด Preview URL แล้วถือว่ายืนยันบัญชีหรือเปลี่ยนรหัสผ่านสำเร็จ. หน้าเว็บจะแสดง success หลังตรวจ Auth จริงเท่านั้น. เทมเพลตใช้สีธีมเดียวกับเกมและไม่มีภาพพื้นหลังเพื่อให้แสดงผลในโปรแกรมอีเมลได้สม่ำเสมอ; หน้า callback ใช้ภาพพื้นหลังเกมจริง

## กำหนดอายุลิงก์จริง 10 นาที (ต้องทำใน Dashboard)

Authentication → Sign In / Providers → Email → **Email OTP Expiration** ตั้ง **600 seconds** และ Save (ชื่อเมนูอาจเป็น Providers → Email). ค่านี้ใช้ร่วมกับลิงก์ยืนยันสมัคร/Magic Link/เปลี่ยนอีเมล/Recovery ไม่ใช่เฉพาะลืมรหัส. มีผลที่ระบบ Auth ฝั่ง Server; อย่าใช้เวลาใน browser หรือ localStorage แทนกติกานี้

Supabase ใช้ OTP ได้ครั้งเดียวตอน verify ลิงก์ ไม่ใช่ตอนบันทึกรหัส. หลัง verify แล้ว session ที่ออกมาอาจมีอายุนานกว่า600วินาที. หากต้องการบังคับ transaction ตั้งรหัสเพียงครั้งเดียวและหมดอายุนับจากส่งเมล แม้ verify ไปก่อนแล้ว ต้องมี backend recovery transaction ที่บันทึก issuedAt/consumedAt และ atomic consume เพิ่ม; ยังไม่ได้ทำส่วนนี้ใน static frontend patch

UI รอบนี้แสดงผลหลังบันทึกและเก็บ receipt ใน sessionStorage เฉพาะแท็บเพื่อให้ reload แล้วขึ้น "เปลี่ยนรหัสผ่านไปแล้ว" (ไม่ใช่หลักฐานสิทธิ์). เปิดลิงก์เดิมในอุปกรณ์อื่น Supabase อาจส่ง otp_expired เหมือนลิงก์หมดอายุ จึงแสดง "หมดอายุหรือถูกใช้แล้ว" ไม่อ้างว่าสามารถแยกเหตุผลได้เสมอ. ไม่ได้แก้ค่า600บน Dashboard อัตโนมัติ และไม่พิมพ์คำว่า10นาทีในอีเมลจนกว่าจะตั้งค่าสำเร็จ
