# ZEC AI VIDEO — Creative Studio

ต้นแบบสตูดิโอสร้างวิดีโอแนวตั้ง 9:16 ความยาว 30 วินาที

## แนวทาง
- รักษาแนวคิดเดิมและประสบการณ์ใช้งานที่ลื่นไหล
- วางโครงสร้างฉากและไทม์ไลน์แบบ 30 วินาที
- แยก UI prototype ออกจากการเชื่อมต่อ AI generation engine
- พัฒนาต่อแบบ incremental โดยไม่ทับของเดิมบน `main`

## ทดลองใช้งาน
เปิดไฟล์ `index.html` ในเบราว์เซอร์ได้โดยตรง ไม่ต้องติดตั้ง dependencies

## สถานะ v0.1
- [x] Responsive creative-studio layout
- [x] Project prompt and visual-style controls
- [x] 9:16 preview mockup
- [x] 30-second timeline overview
- [x] Select and add scene interactions
- [x] Basic scene naming interaction (double-click a scene title)
- [ ] Real AI image/video generation provider
- [ ] Persistent project storage
- [ ] Real video preview and MP4 export

> หมายเหตุ: เวอร์ชันนี้เป็น UI/interaction prototype เท่านั้น ปุ่มจัดโครงเรื่องยังไม่เรียกโมเดลสร้างวิดีโอจริง

## Development
เริ่มจาก branch `feat/zec-ai-video-studio` เพื่อให้ branch `main` เดิมปลอดภัยระหว่างพัฒนาและทดสอบ
