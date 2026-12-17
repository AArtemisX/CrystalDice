import {callback,recoveryFailure,usedRecovery} from './recovery-status.mjs';
import {saveNewPassword} from './auth-feedback.mjs';
import { supabase } from "./supabase-client.js";

const icon = document.querySelector("#auth-icon");
const title = document.querySelector("#auth-title");
const description = document.querySelector("#auth-description");
const form = document.querySelector("#reset-form");
const password = document.querySelector("#new-password");
const confirmPassword = document.querySelector("#confirm-password");
const message = document.querySelector("#reset-message");
const backButton = document.querySelector("#back-button");
const submitButton = form.querySelector("button[type='submit']");
let completed=false;
const receiptKey='aiDistrict.recovery.completed';
function showStatus(status){
 icon.dataset.state=status.state;icon.textContent=status.icon;title.textContent=status.title;
 description.textContent=status.description;form.hidden=true;backButton.hidden=false;
 password.value='';confirmPassword.value='';
 document.querySelector('#recovery-policy').hidden=true;
}
function readReceipt(){try{return Boolean(sessionStorage.getItem(receiptKey));}catch{return false;}}


function showError(text) {
  icon.dataset.state = "error";
  icon.textContent = "!";
  title.textContent = "ลิงก์ตั้งรหัสผ่านใช้ไม่ได้";
  description.textContent = text;
  form.hidden = true;
  backButton.hidden = false;
}

async function prepareRecovery() {
  const query = new URLSearchParams(window.location.search);
  if(callback.error){showStatus(recoveryFailure(callback.error));return;}
  if(callback.fresh){try{sessionStorage.removeItem(receiptKey);}catch{}}
  else if(readReceipt()){completed=true;showStatus(usedRecovery);return;}
  const code = query.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      showError("ไม่สามารถเปิดลิงก์นี้ได้ กรุณาขอลิงก์ตั้งรหัสผ่านใหม่อีกครั้ง");
      return;
    }
  }

  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.user) {
    window.setTimeout(async () => {
      const { data: retry } = await supabase.auth.getSession();
      if (!retry.session?.user) {
        showError("ไม่พบสิทธิ์สำหรับเปลี่ยนรหัสผ่าน กรุณาขอลิงก์ใหม่และเปิดด้วยเบราว์เซอร์เดิม");
        return;
      }
      showForm();
    }, 900);
    return;
  }
  showForm();
}

async function showForm() {
  try { const {data,error}=await supabase.auth.getUser(); if(error||!data.user){showError("ลิงก์หรือสิทธิ์ตั้งรหัสผ่านหมดอายุ กรุณาขอลิงก์ใหม่");return;} } catch {showError("ตรวจสอบบัญชีไม่ได้ กรุณาตรวจการเชื่อมต่อแล้วเปิดลิงก์อีกครั้ง");return;}
  icon.dataset.state = "success";
  icon.textContent = "✦";
  description.textContent = "สร้างรหัสผ่านใหม่ที่จำง่ายสำหรับคุณและคาดเดายากสำหรับผู้อื่น";
  form.hidden = false;
  password.focus();
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if(completed){showStatus(usedRecovery);return;}
  if(submitButton.disabled)return;
  message.classList.remove("success");
  if (password.value.length < 8) {
    message.textContent = "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร";
    return;
  }
  if (password.value !== confirmPassword.value) {
    message.textContent = "รหัสผ่านทั้งสองช่องไม่ตรงกัน";
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "กำลังบันทึก…";
  const result = await saveNewPassword(supabase.auth,password.value,confirmPassword.value);
  if (!result.ok) {
    message.textContent = result.message;
    submitButton.disabled = false;
    submitButton.textContent = "บันทึกรหัสผ่านใหม่";
    return;
  }
  completed=true;
  try{sessionStorage.setItem(receiptKey,String(Date.now()));}catch{}
  password.value = ''; confirmPassword.value = '';
  try { await supabase.auth.signOut({ scope: "local" }); } catch {}
  form.hidden = true;
  icon.dataset.state = "success";
  icon.textContent = "✓";
  title.textContent = "เปลี่ยนรหัสผ่านสำเร็จแล้ว!";
  description.textContent = "บันทึกรหัสผ่านใหม่แล้ว ลิงก์นี้ใช้ซ้ำไม่ได้ คุณสามารถกลับไปเข้าสู่ระบบได้ทันที";
  document.querySelector("#recovery-policy").hidden=true;
  backButton.hidden = false;
});

prepareRecovery().catch(()=>showError("เชื่อมต่อไม่ได้ กรุณาตรวจอินเทอร์เน็ตแล้วเปิดลิงก์ใหม่อีกครั้ง"));

document.querySelector('#show-password').addEventListener('change',event=>{password.type=confirmPassword.type=event.target.checked?'text':'password';});
