# สเปกภาพการ์ดพลัง 12 ใบ (CRD-01 ถึง CRD-12)

อัปเดต 13 ธันวาคม 2026 · ใช้กับการ์ดใน Board Battle / AI World และหน้า "การ์ดและภารกิจ"
ข้อมูลการ์ดอ้างอิงจาก `board-battle/catalog.mjs` และภารกิจ/บัฟจาก `board-battle/card-missions.mjs`

เอกสารนี้แทน `ACTION_CARD_ARTWORK_LIST_TH.txt` (ชุดต้นแบบ 10 ใบเดิม ซึ่งไม่ได้ใช้ในเกมแล้ว)

---

## 1. สเปกร่วมทุกใบ

### ขนาดและไฟล์
| รายการ | ค่า |
|---|---|
| ไฟล์ต้นฉบับ | PNG 1122 × 1402 px (แนวตั้ง 4:5 เท่าภาพการ์ดชุดเดิมใน `assets/`) |
| ไฟล์ที่ใช้ในเกม | WebP คุณภาพ ~82 ขนาดไม่เกิน 300 KB |
| ภาพย่อ | WebP 512 × 640 px ไม่เกิน 60 KB |
| ที่วางไฟล์ | `assets/cards/<ชื่อไฟล์>.webp` และ `assets/cards/thumbs/<ชื่อไฟล์>.webp` |
| ชื่อไฟล์ | ตามตารางแต่ละใบด้านล่าง ตัวพิมพ์เล็ก คั่นด้วย `-` |

### พื้นที่ปลอดภัย (สำคัญ: เกมตัดภาพ 3 แบบ)
ให้วางจุดเด่นของภาพตามพื้นที่ปลอดภัยด้านล่าง เพราะเกมตัดภาพไปใช้ 3 แบบ

```
┌────────── 1122 ──────────┐
│     ท้องฟ้า / ฉากหลัง      │  0–400 px    ถูกตัดทิ้งในคลังการ์ด
│ ┌──────────────────────┐ │
│ │   แถบกลาง 1122 × 600   │ │  400–1000 px ← คลังการ์ดแสดงแค่แถบนี้ (อัตราส่วน ~1.9:1)
│ │    ┌────────────┐    │ │
│ │    │ จุดเด่นหลัก │    │ │  สี่เหลี่ยมจัตุรัสกลาง 600 × 600 (x 261–861, y 400–1000)
│ │    │  600 × 600  │    │ │  ← ไอคอนในหน้าภารกิจและบนการ์ดในมือ
│ │    └────────────┘    │ │
│ └──────────────────────┘ │
│     พื้น / เกาะลอยฟ้า      │  1000–1402 px ถูกตัดทิ้งในคลังการ์ด
└──────────────────────────┘
```
- **สัญลักษณ์หลัก** (โล่ แม่กุญแจ กล่อง ลูกเต๋า ฯลฯ) ต้องอยู่ครบในสี่เหลี่ยมกลาง 600 × 600
- **องค์ประกอบรอง** (แสง เศษผลึก เกาะ เส้นเครือข่าย) วางในแถบกลาง 1122 × 600
- ด้านบนและล่างนอกแถบกลาง ใช้เป็นฉากหลังที่ถูกตัดทิ้งได้
- ตัดเป็นจัตุรัส 600 × 600 ขนาด 54 px แล้วยังต้องดูออกว่าเป็นการ์ดใบไหน: ใช้รูปทรงเดียวชัดๆ ตัดกับพื้นหลัง

### ห้ามมีในภาพ (เกมวาดส่วนนี้เอง)
- ตัวอักษร ตัวเลข ชื่อการ์ด ราคา Coins ทุกภาษา รวมถึงตัวหนังสือบนหน้าจอหรือป้ายในภาพ
- กรอบการ์ด มุมการ์ด ไอคอนประเภท หรือแถบ UI
- โลโก้หรือเครื่องหมายการค้าจริง ใบหน้าคนจริง และตัวละครจากเกมหรือการ์ตูนเรื่องอื่น
- ความรุนแรงที่ไม่เหมาะกับนักเรียน: เลือด หัวกะโหลก อาวุธเล็งใส่คน และใบหน้าน่ากลัว
  - ฝ่าย Rogue ให้ดู "ซน เจ้าเล่ห์ ลึกลับ" ไม่ใช่ "น่ากลัว"

### สไตล์ร่วม (ให้ทั้ง 12 ใบดูเป็นชุดเดียวกัน)
- **โลก:** "Dreamy AI Sky City" เมืองคริสตัลบนเกาะลอยฟ้า มีเมฆ น้ำตกจากเกาะ และขอบทองฉลุ ต่อเนื่องจากภาพชุดเดิม `assets/Cyan Firewall Protecting a Luminous AI City-2.png`
- **ลายเส้น:** ภาพวาดดิจิทัลกึ่งสมจริงแบบอนิเมะเกม แสงเรืองนุ่ม ผลึกเหลี่ยมเพชร ขอบทอง ความละเอียดสูง และไม่มีรอยแตกของภาพ
- **แสง:** แสงหลักอุ่นจากซ้ายบน ส่วนพลังของการ์ดเป็นแสงเรืองจากตัววัตถุเอง
- **มุมกล้อง:** มองเฉียงจากด้านหน้าเล็กน้อย ระยะกลาง จุดเด่นใหญ่และอ่านง่าย
- **สีตามฝ่าย** ต้องเห็นได้ทันทีแม้ภาพเล็ก:

| ฝ่าย | สีหลัก | สีรอง | อารมณ์ |
|---|---|---|---|
| Guardian (CRD-01 ถึง 04) | ฟ้าอมเขียว / Teal #2CBAA9 · ฟ้า #5FE2D8 | ทอง #F6C453 · ขาวคริสตัล | ปกป้อง มั่นคง อบอุ่น |
| Rogue (CRD-05 ถึง 08) | แดงชมพู / Crimson #BC4858 · ม่วงเข้ม #4B2A6B | ส้มเรือง #FF8A5B · ทอง | ซน เจ้าเล่ห์ ยามพลบค่ำ |
| Neutral (CRD-09 ถึง 12) | ม่วงลาเวนเดอร์ #6754A5 · ม่วงอ่อน #B9A7F0 | ทอง · ชมพูพาสเทล | ลึกลับ ใช้ได้ทั้งสองฝ่าย |

### Prompt ส่วนท้ายที่ใช้ต่อท้ายทุกใบ (สำหรับเครื่องมือสร้างภาพ)
```
dreamy AI sky city with floating crystal islands, faceted gemstone architecture with gold filigree trim,
soft volumetric glow, warm key light from upper left, painterly semi-realistic anime game card illustration,
centered single hero object, vertical 4:5 composition, clean silhouette readable at small size,
no text, no letters, no numbers, no logo, no card frame, no UI, no watermark, no real people
```
Negative prompt (ถ้าเครื่องมือรองรับ): `text, letters, numbers, watermark, logo, frame, border, skull, blood, gore, weapon, realistic human face, extra limbs, blurry, low detail`

---

## 2. รายละเอียดรายใบ

### CRD-01 · Firewall Overdrive
| | |
|---|---|
| ฝ่าย / ประเภท / ราคา | Guardian · DEFENSE · 15 Coins |
| ผลในเกม | ฟื้น Firewall 2 และกันการแฮกจนจบเทิร์นถัดไป |
| ภารกิจที่ผูก | ด่านกรองเครือข่าย (กรองภัยโดยไม่ปิดงานเรียน) |
| ชื่อไฟล์ | `crd-01-firewall-overdrive` |

- **จุดเด่น:** ประตูหอคอยเซิร์ฟเวอร์สีฟ้าบนเกาะลอยฟ้า มีกำแพงพลังงานรูปหกเหลี่ยมซ้อนกันหลายชั้นพุ่งขึ้นจากพื้นรอบประตู แสงแรงที่สุดตรงกลาง ให้รู้สึกว่ากำลังเร่งพลังเต็มที่ ตรงกลางกำแพงมีตราโล่สีทอง
- **รอง:** เศษพิกเซลสีแดงจากขอบภาพกระเด้งออกเมื่อชนกำแพง ส่วนจดหมายและหนังสือดิจิทัลสีฟ้าผ่านเข้าไปได้ (สื่อว่ากรองแต่ไม่ปิดทุกอย่าง)
- **ต่างจากภาพเดิม:** ภาพชุดเดิมเป็นโดมครอบเมือง ใบนี้ให้เป็นกำแพงด่านหน้าประตูที่ "กำลังเร่งพลัง"

```
Prompt: a glowing teal server-tower gate on a floating island, multiple layered hexagonal energy walls surging upward around it like an overdrive power-up, golden shield emblem at the center of the wall, small red pixel shards bouncing off the barrier while soft blue mail and book icons pass through, + [ส่วนท้ายร่วม]
```

### CRD-02 · Subnet Lockdown
| | |
|---|---|
| ฝ่าย / ประเภท / ราคา | Guardian · CONTROL · 25 Coins |
| ผลในเกม | ปิด Data Node ที่เลือก 2 รอบ |
| ภารกิจที่ผูก | แยกวงเครือข่าย (แยกระบบสำคัญออกจากระบบสาธารณะ) |
| ชื่อไฟล์ | `crd-02-subnet-lockdown` |

- **จุดเด่น:** ผลึกข้อมูลรูปเพชรลอยอยู่บนแท่น ถูกล้อมด้วยวงแหวนล็อกสีทองกับฟ้าที่หมุนซ้อนกัน 3 วง ตรงหน้ามีรูปแม่กุญแจโฮโลแกรม
- **รอง:** เส้นเครือข่ายเรืองแสงที่เชื่อมไปเกาะอื่นถูกตัดขาดเป็นช่วงๆ ขณะที่เกาะรอบนอกยังเชื่อมกันตามปกติ (สื่อว่าแยกวง ไม่ใช่ปิดทั้งเมือง)

```
Prompt: a diamond-shaped data crystal on a floating pedestal sealed inside three rotating gold and teal lock rings, a holographic padlock in front, glowing network lines to neighbouring islands cut into dashed broken segments around it while distant islands stay connected, + [ส่วนท้ายร่วม]
```

### CRD-03 · Algorithm Audit
| | |
|---|---|
| ฝ่าย / ประเภท / ราคา | Guardian · UTILITY · 10 Coins |
| ผลในเกม | ตรวจการ์ดคู่แข่งสูงสุด 2 ใบ ถ้าพบ Attack ยึด 10 Coins |
| ภารกิจที่ผูก | กล้องหน้าโรงเรียน (ข้อมูลฝึกต้องครอบคลุมทุกกลุ่ม) |
| ชื่อไฟล์ | `crd-03-algorithm-audit` |

- **จุดเด่น:** ซุ้มสแกนรูปโค้งสีฟ้ายิงลำแสงตรวจผ่านการ์ด 3 ใบที่คว่ำลอยอยู่ ใบกลางถูกแสงส่องจนเห็นสัญลักษณ์สายฟ้าสีแดงจางๆ
- **รอง:** ข้างซุ้มมีกราฟแท่งโฮโลแกรม 4 แท่ง 4 สี (แดด กลางคืน ฝน หมอก) ความสูงเท่ากัน สื่อถึงการตรวจข้อมูลให้ครบทุกกลุ่ม
- **ต่างจากภาพเดิม:** ภาพชุดเดิม (`Spotting the Odd Data Crystal-7.png`) ใช้แว่นขยาย ใบนี้ห้ามใช้แว่นขยาย ให้ใช้ซุ้มสแกนแทน

```
Prompt: a teal arch-shaped scanner gate projecting an audit light beam across three face-down floating cards, the middle card revealing a faint red lightning glyph, beside it four equal-height holographic bar columns in sun-yellow, night-blue, rain-cyan and fog-grey, no magnifying glass, + [ส่วนท้ายร่วม]
```

### CRD-04 · Ethics Shield
| | |
|---|---|
| ฝ่าย / ประเภท / ราคา | Guardian · SUPPORT · 20 Coins |
| ผลในเกม | ฟื้น Core 8% และยุติผลปิดโหนดจากวิกฤต |
| ภารกิจที่ผูก | สายข่าวตัวจริง (ตรวจต้นทางก่อนเชื่อและแชร์) |
| ชื่อไฟล์ | `crd-04-ethics-shield` |

- **จุดเด่น:** โล่ทองโปร่งแสงตรงกลางมีตาชั่งสมดุล ตั้งอยู่หน้าแกน AI (หัวใจคริสตัลขนาดใหญ่) รอยร้าวบนแกนกำลังประสานด้วยแสงสีมิ้นต์
- **รอง:** ม้วนกระดาษและแผ่นข่าวโฮโลแกรมลอยรอบโล่ แต่ละแผ่นมีเส้นแสงบางๆ โยงกลับไปหาหอคอยต้นทาง (สื่อว่าตรวจแหล่งข่าวแล้ว) ห้ามมีตัวหนังสือบนแผ่นข่าว

```
Prompt: a translucent golden shield bearing a balance-scale emblem standing before a large crystal AI heart core, cracks on the core healing with soft mint light, blank holographic news scrolls orbiting the shield each linked by a thin light thread back to a distant source tower, + [ส่วนท้ายร่วม]
```

### CRD-05 · Brute Force Injection
| | |
|---|---|
| ฝ่าย / ประเภท / ราคา | Rogue · ATTACK · 20 Coins |
| ผลในเกม | ลด Firewall เป้าหมาย 2 หรือลด Core 6% |
| ภารกิจที่ผูก | ห้องทดสอบรหัสผ่าน (รหัสที่เดาง่ายแพ้การสุ่มเดา) |
| ชื่อไฟล์ | `crd-05-brute-force-injection` |

- **จุดเด่น:** แผงประตูล็อกคริสตัลทรงกลม ถูกฝูงกุญแจแสงสีแดงชมพูจำนวนมากพุ่งเข้าใส่พร้อมกัน แต่ละดอกต่างทรงกัน แผงเริ่มมีรอยร้าวเรืองส้ม
- **รอง:** ปุ่มกดลอยกระจาย (ปุ่มเปล่า ไม่มีตัวเลข) เป็นวงรอบประตู ฉากหลังเป็นท้องฟ้าพลบค่ำสีม่วง
- **โทน:** ดูเร็วและวุ่นวาย แต่ไม่รุนแรง

```
Prompt: a round crystal vault-lock panel being swarmed by dozens of glowing crimson and pink keys of different shapes rushing in at once, faint orange cracks spreading on the panel, blank floating keypad buttons spiralling around it, violet dusk sky, energetic but not violent, + [ส่วนท้ายร่วม]
```

### CRD-06 · Trojan Beacon
| | |
|---|---|
| ฝ่าย / ประเภท / ราคา | Rogue · SABOTAGE · 30 Coins |
| ผลในเกม | วางกับดักบนช่องที่เลือก โอน 25 Coins จากผู้เหยียบ |
| ภารกิจที่ผูก | ตู้ไปรษณีย์หลอก (ตรวจผู้ส่งจริงก่อนกดลิงก์) |
| ชื่อไฟล์ | `crd-06-trojan-beacon` |

- **จุดเด่น:** กล่องของขวัญน่ารักวางบนช่องกระดานหกเหลี่ยม ผูกริบบิ้นทอง แต่จากรอยแง้มฝากล่องมีแสงสัญญาณสีแดงเต้นเป็นวงคลื่นออกมา
- **รอง:**
  - ซองจดหมายดิจิทัลลอยวนรอบกล่อง บางซองมีเงาเป็นรูปตะขอเบ็ด (สื่อถึง phishing)
  - เหรียญทองเล็กๆ ถูกดูดเข้าหากล่อง
- **โทน:** ดูน่าเปิดแต่มีพิรุธ ห้ามใช้ม้าไม้แบบตำนานเป็นจุดเด่น (ซ้ำกับภาพทั่วไปมากเกินไป)

```
Prompt: a cute gift box with golden ribbon sitting on a hexagonal board-game tile, a pulsing red beacon light leaking from under the lid in concentric rings, digital envelopes orbiting it with fish-hook shaped shadows, small gold coins being pulled toward the box, tempting but suspicious mood, + [ส่วนท้ายร่วม]
```

### CRD-07 · Zero-Day Exploit
| | |
|---|---|
| ฝ่าย / ประเภท / ราคา | Rogue · ATTACK · 35 Coins |
| ผลในเกม | เจาะ Core โดยตรง 12% |
| ภารกิจที่ผูก | คลังแพตช์ (อัปเดตปิดช่องโหว่ที่รู้แล้ว) |
| ชื่อไฟล์ | `crd-07-zero-day-exploit` |

- **จุดเด่น:** กำแพงคริสตัลขนาดใหญ่มีรอยแยกบางเฉียบที่มีแสงแดงลอดออกมา ตรงกลางรอยแยกเป็นรูกุญแจรูปวงรีเรืองแสงทะลุถึงแกน AI ด้านหลัง
- **รอง:** แผ่นแพตช์โฮโลแกรมสีฟ้า (ทรงพลาสเตอร์) ลอยอยู่ไม่ถึงรอยแยก สื่อว่าช่องโหว่นี้ยังไม่มีใครแก้ ฉากหลังเป็นพายุสีม่วงและฟ้าแลบเบาๆ
- **โทน:** ระดับความแรงสูงสุดของฝ่าย Rogue แต่ยังเป็นภาพแฟนตาซี

```
Prompt: a massive crystal wall split by a razor-thin glowing red fissure, an oval keyhole of light at its center piercing through to a glowing AI core behind, a blue holographic bandage-shaped patch floating just out of reach of the crack, violet storm clouds with soft lightning, + [ส่วนท้ายร่วม]
```

### CRD-08 · Data Phantom
| | |
|---|---|
| ฝ่าย / ประเภท / ราคา | Rogue · STEALTH · 15 Coins |
| ผลในเกม | พรางตัวจนจบเทิร์นถัดไปและเดินเพิ่ม 2 ช่อง |
| ภารกิจที่ผูก | เกราะข้อมูล (เปิดเฉพาะข้อมูลที่จำเป็น) |
| ชื่อไฟล์ | `crd-08-data-phantom` |

- **จุดเด่น:** ร่างผ้าคลุมมีฮู้ดโปร่งแสง ประกอบจากอนุภาคข้อมูลสีม่วงแดง ภายใต้ฮู้ดว่างเปล่า ไม่มีใบหน้า ร่างกำลังร่อนข้ามช่องกระดาน 2 ช่องโดยทิ้งภาพเงาซ้อนไว้ข้างหลัง
- **รอง:** บัตรประจำตัวโฮโลแกรมที่ถูกเบลอหรือปิดทับ (ไม่มีชื่อหรือรูปคน) ลอยหายไปในหมอก
- **ข้อห้าม:** ห้ามมีใบหน้าคน ห้ามทำเป็นผี

```
Prompt: a translucent hooded cloak made of crimson-violet data particles with an empty hood and no face, gliding across two hexagonal board tiles leaving fading afterimages, blurred blank holographic ID cards dissolving into mist around it, sly and mysterious not scary, + [ส่วนท้ายร่วม]
```

### CRD-09 · System Reboot
| | |
|---|---|
| ฝ่าย / ประเภท / ราคา | Neutral · RESET · 20 Coins |
| ผลในเกม | ย้ายทุกคนไปเมนเฟรมที่ใกล้ที่สุด ไม่มีโบนัสผ่านทาง |
| ภารกิจที่ผูก | ห้องสำรองข้อมูล (สำรองไฟล์ให้ย้อนกลับได้) |
| ชื่อไฟล์ | `crd-09-system-reboot` |

- **จุดเด่น:** วงแหวนลูกศรวนกลับขนาดใหญ่สีลาเวนเดอร์กับทอง หมุนรอบหอเมนเฟรมคริสตัล มีคลื่นแสงแผ่จากกลางวงออกไป
- **รอง:**
  - ตัวหมากกระดาน 4 ตัว (ทรงหมากทั่วไป ไม่ใช่ตัวละคร) ถูกคลื่นแสงพากลับมาที่ฐานหอ
  - ฉากหลังมีหน้าปัดนาฬิกาจางๆ ที่เข็มหมุนย้อน (ไม่มีตัวเลขบนหน้าปัด)

```
Prompt: a giant lavender and gold circular restore-arrow ring spinning around a crystal mainframe tower, a wave of light expanding outward, four simple generic board-game pawns being carried back to the tower base by the wave, a faint numberless clock face with hands turning backward in the sky, + [ส่วนท้ายร่วม]
```

### CRD-10 · Quantum Compute
| | |
|---|---|
| ฝ่าย / ประเภท / ราคา | Neutral · BUFF · 25 Coins |
| ผลในเกม | ทอย 2D6 ใน 2 เทิร์นถัดไป |
| ภารกิจที่ผูก | ฟาร์มคำนวณ (แบ่งงานให้ทุกเครื่องเท่ากัน) |
| ชื่อไฟล์ | `crd-10-quantum-compute` |

- **จุดเด่น:** ลูกเต๋าคริสตัล 2 ลูกลอยอยู่เหนือวงแหวนโปรเซสเซอร์ควอนตัม แต่ละลูกมีเงาซ้อนโปร่งแสงหลายมุม สื่อถึงหลายสถานะพร้อมกัน หน้าลูกเต๋าเป็นจุดแสง ไม่ใช่ตัวเลข
- **รอง:**
  - คิวบิตเป็นลูกแก้วเล็กๆ โคจรรอบวงแหวน
  - เครื่องคำนวณ 4 เครื่อง 4 สี (แดง ฟ้า เขียว เหลือง) อยู่บนเกาะรอบๆ ส่งลำแสงขนาดเท่ากันเข้าหาลูกเต๋า

```
Prompt: two crystal dice hovering above a glowing quantum processor ring, each die shown with several translucent ghost copies at different rotations suggesting superposition, dice faces with light pips only, small glass qubit orbs circling the ring, four computer nodes in red, blue, green and yellow on surrounding islands sending equal beams to the dice, + [ส่วนท้ายร่วม]
```

### CRD-11 · Black Box Mystery
| | |
|---|---|
| ฝ่าย / ประเภท / ราคา | Neutral · GAMBLE · 10 Coins |
| ผลในเกม | 50% รับ 40 Coins / 50% ทิ้งการ์ดอีก 1 ใบ |
| ภารกิจที่ผูก | กล่องปริศนา (ต้องลองหลายครั้งถึงรู้โอกาสจริง) |
| ชื่อไฟล์ | `crd-11-black-box-mystery` |

- **จุดเด่น:** ลูกบาศก์สีดำเงาวาวมีรอยต่อสีทอง ฝาแง้มเพียงครึ่งเดียว มีแสงสีทองกับม่วงสาดออกมา
- **รอง:** ภาพแบ่งสองฝั่งแบบสมดุล
  - ฝั่งซ้าย: เหรียญทองพรั่งพรูออกมา
  - ฝั่งขวา: การ์ดคว่ำใบหนึ่งกลายเป็นควันลอยหายไป
  - เหนือกล่องมีกลุ่มดาวเรียงเป็นรูปเครื่องหมายคำถาม (ทำจากดาว ไม่ใช่ตัวอักษร)

```
Prompt: a glossy black cube with glowing gold seams, lid half open spilling gold and violet light, a balanced split composition with gold coins pouring out on the left and a face-down card dissolving into smoke on the right, stars arranged into a question-mark shaped constellation above the box, + [ส่วนท้ายร่วม]
```

### CRD-12 · Singularity Surge
| | |
|---|---|
| ฝ่าย / ประเภท / ราคา | Neutral · ULTIMATE · 45 Coins |
| ผลในเกม | เปิดวิกฤต 2 ครั้งและรับ 30 Coins |
| ภารกิจที่ผูก | สนามทดสอบทุกพื้นที่ (ทดสอบ AI ให้ครบทุกสภาพก่อนปล่อย) |
| ชื่อไฟล์ | `crd-12-singularity-surge` |

- **จุดเด่น:** วังวนแสงขนาดใหญ่เหนือเมืองลอยฟ้า ใจกลางเป็นจุดสว่างจ้า มีวงแหวนพลังงานซ้อนกันหลายชั้นและสายฟ้าสีม่วงทอง
- **รอง:**
  - เกาะ 4 แบบ (เมือง ทุ่งนา ภูเขาหิมะ ชายหาด) ถูกดึงเข้าโคจรรอบวังวน สื่อว่าทดสอบทุกพื้นที่
  - เหรียญทองหมุนวนอยู่ในวง
- **โทน:** ใบที่อลังการที่สุดในชุด แสงและรายละเอียดมากที่สุด แต่จุดเด่นยังต้องอยู่ในจัตุรัสกลาง

```
Prompt: a colossal vortex of light above the floating sky city with a blinding bright core, many layered energy rings and violet-gold lightning, four different floating islands (city, farmland, snowy mountain, beach) pulled into orbit around the vortex, gold coins swirling in the rings, the most epic and radiant of the set, + [ส่วนท้ายร่วม]
```

---

## 3. ตรวจก่อนส่งภาพ

- [ ] ไฟล์ต้นฉบับ PNG 1122 × 1402 และไฟล์ WebP กับภาพย่อ 512 × 640 ครบ 12 ใบ ชื่อไฟล์ตรงตาราง
- [ ] ไม่มีตัวอักษร ตัวเลข โลโก้ กรอบการ์ด หรือลายน้ำ
- [ ] สัญลักษณ์หลักอยู่ในจัตุรัสกลาง 600 × 600 และย่อเหลือ 54 px แล้วยังดูออก
- [ ] ครอปเป็นแถบกลาง 1122 × 600 แล้วยังเห็นเรื่องราวครบ
- [ ] สีตามฝ่ายถูกต้อง: Guardian ฟ้าอมเขียว/ทอง · Rogue แดงชมพู/ม่วงเข้ม · Neutral ม่วงลาเวนเดอร์/ทอง
- [ ] วางเรียงกันทั้ง 12 ใบแล้วดูเป็นชุดเดียวกัน (แสง ลายเส้น และโลกเดียวกัน)
- [ ] ไม่มีความรุนแรง ใบหน้าคนจริง หรือองค์ประกอบที่ลอกจากงานของผู้อื่น
- [ ] CRD-01 และ CRD-03 ไม่ซ้ำกับภาพชุดเดิม (โดมกันไฟ และแว่นขยาย)

## 4. นำภาพเข้าเกม

วางไฟล์ไว้ที่ `assets/cards/` และ `assets/cards/thumbs/` ตามชื่อในตาราง
- ตอนนี้โค้ดยังแสดงเป็นไอคอนอีโมจิ (`CARD_SYMBOLS` ใน `board-battle/card-missions.mjs`)
- เมื่อมีไฟล์แล้วต้องต่อโค้ดให้แสดงภาพใน 3 จุด:
  - คลังการ์ด `card-inventory.js`
  - หน้า "การ์ดและภารกิจ" `board-battle/lab.js`
  - การ์ดในมือบนกระดาน `board-battle/battle.js`
- ใบที่ยังไม่มีไฟล์ให้กลับไปแสดงไอคอนเดิม
