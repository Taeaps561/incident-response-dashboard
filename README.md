# Incident Response Dashboard

ระบบ **Incident Response & Case Triage Dashboard** บน **Next.js (App Router + TypeScript + Tailwind CSS)** ออกแบบตามมาตรฐานหน้าจอ **Elastic Security (Detection & Response Overview)** ผสานเวิร์กโฟลว์การรับมือเหตุการณ์จริงระดับองค์กร (NIST / SANS IR Lifecycle) รองรับข้อมูลจาก **Wazuh SIEM/EDR** และ **Suricata IDS** พร้อมระบบ Fallback จำลองอัตโนมัติ

---

## ฟีเจอร์หลัก (สำหรับสาธิตส่งอาจารย์)

1. **Detection & Response Overview (สไตล์เดียวกับ Elastic Security UI)**
   - **Alerts Summary Card**: กราฟวงแหวน 3 สถานะ (`Open`, `Acknowledged`, `Closed`) แยกระดับความรุนแรง (`Critical`, `High`, `Medium`, `Low`) คลิกกรองได้ทันที
   - **Cases Summary Card**: กราฟแท่งแนวนอนแสดงสัดส่วนเคสตาม Incident Lifecycle (`Open`, `In progress`, `Contained`, `Closed`)
   - **Open alerts by rule**: จัดกลุ่ม Alert ตาม Detection Rule ของ Wazuh / Suricata พร้อมรหัส MITRE ATT&CK
   - **Recently created cases**: รายการเคสล่าสุดพร้อมคะแนนความเสี่ยง (`Risk Score`), ผู้สร้าง และสถานะเคส
   - **Hosts & Users by alert severity**: ตารางวิเคราะห์ความเสี่ยงสะสมรายเครื่อง (Asset) และรายบัญชีผู้ใช้ (Identity)

2. **Interactive Flyout Drawers (คลิกเจาะลึกได้โดยไม่ต้องเปลี่ยนหน้า)**
   - **Case Detail Flyout**: เปลี่ยนสถานะ Lifecycle (`Open` → `In progress` → `Contained` → `Closed / PIR`), ติ๊ก **Response Playbook Checklist**, คัดลอก **IOCs**, สั่ง **SOAR Contain Host & Block IOC**, และเพิ่มบันทึกใน **Incident Timeline**
   - **Alert Detail Flyout**: ดู Raw Wazuh / Suricata JSON Event, เปลี่ยนสถานะ Alert (`Acknowledge` / `Close`), และกด **Escalate to Incident Case** เพื่อยกระดับ Alert เป็นเคสใหม่ทันที
   - **Entity Risk Context Flyout**: คลิกชื่อเครื่องหรือผู้ใช้เพื่อดูคะแนนความเสี่ยงสะสม (UEBA Risk Score 0–100) และสั่งกักกันเครื่อง (`Isolate Endpoint` / `Suspend Account`)

3. **Live Attack Simulator & Real Backend Connector (`/api/incidents`)**
   - ปุ่ม **`Simulate Attack`** บนมุมขวาบนสำหรับจำลองเหตุการณ์โจมตีสดตอนพรีเซนต์ (เช่น Ransomware Shadow Copy Deletion หรือ Container Escape) ตัวเลขและกราฟทั้งหมดจะอัปเดตทันที
   - รองรับการต่อ **Wazuh Indexer API** หรือไฟล์ **Suricata `eve.json`** จริงผ่าน `.env.local` (ดูตัวอย่างใน `.env.example` และไฟล์ตัวอย่าง `sample-logs/eve.json`)

---

## วิธีรันโปรเจกต์

```bash
npm install
npm run dev
```

เปิดเบราว์เซอร์ไปที่ `http://localhost:3000`
