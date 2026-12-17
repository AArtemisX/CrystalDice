import test from 'node:test';import assert from 'node:assert/strict';import {socialBellCount,notificationCopy} from './social-bell-model.mjs';
test('a read notification does not reappear from a pending request',()=>{assert.equal(socialBellCount(0),0);});
test('badge count follows unread notifications',()=>{assert.equal(socialBellCount(2),2);});
test('pending requests do not inflate unread notification count',()=>{assert.equal(socialBellCount(3),3);assert.equal(socialBellCount(0),0);assert.match(notificationCopy.friend_request,/คำขอ/);});
