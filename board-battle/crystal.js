// Shared shelf and five-step patterns. Only the server changes balances.
export const shelf={
 card:['เศษการ์ดที่เลือก ×1',100],wild:['เศษกลาง ×1',150],box:['กล่องสุ่มเศษ ×3',250],
 frame:['กรอบโปรไฟล์อรุณทอง',500],aura:['วงแสงคริสตัล',1000]
};
export const rewardGuide=[
 'ตัวละครครั้งแรก 150 · การ์ดครั้งแรก 100 · คดีครั้งแรก 200',
 'เล่นซ้ำต่อภารกิจวันละ 2 รอบ · การ์ด 25 · คดี 50',
 'ช่วยลูมิ 50 สูงสุด 3 รอบ · ซุ้มละ 40 วันละครั้ง',
 'จบกระดาน 80 ชนะเพิ่ม 40 รวม 5 แมตช์ต่อวัน'
];
export function pattern(stage,seed){
 const unit=[[0,1],[0,0,1],[0,0,1],[0,1,2],[0,1,1,2]][stage];
 const cycle=unit.map(n=>(n+seed+Math.max(0,stage-2))%3);
 return {
  target:stage===2?cycle:stage===4?cycle.slice(1):cycle.slice(-1),
  sample:stage===2?[...cycle,...cycle]:stage===4?[...cycle,cycle[0]]:[...cycle,...cycle.slice(0,-1)]
 };
}
