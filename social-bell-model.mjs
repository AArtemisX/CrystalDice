// The badge follows persisted unread notifications only. Pending requests remain
// visible in the bell panel, but reading one must not make its badge reappear.
export function socialBellCount(unreadCount){return Math.max(0,Number(unreadCount)||0);}
export const notificationCopy={friend_request:'ส่งคำขอเป็นเพื่อนถึงคุณ',friend_accepted:'ตอบรับเป็นเพื่อนแล้ว',direct_message:'ส่งข้อความใหม่ถึงคุณ',room_invite:'คำเชิญห้องเดิม'};
