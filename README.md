# LFG Discord Bot

Discord bot สำหรับจัดการปาร์ตี้และหาเพื่อนเล่นเกม

## Features
- สร้างปาร์ตี้สำหรับเกมต่างๆ (VALORANT, TFT, MINECRAFT, ROBLOX, LOL, Apex, FiveM)
- ระบบจัดการสมาชิกในปาร์ตี้
- ระบบ Quick Create สำหรับ VALORANT
- Auto-cleanup ปาร์ตี้ที่หมดอายุ

## Setup

1. Clone repository
```bash
git clone https://github.com/neckttiie090520/LFG_discord_bot.git
cd LFG_discord_bot
```

2. Install dependencies
```bash
npm install
```

3. Create `.env` file
```env
DISCORD_TOKEN=your_bot_token
CHANNEL_CREATE=channel_id_for_create
CHANNEL_PARTY=channel_id_for_parties
```

4. Run bot locally
```bash
node index.js
```

## Deployment on Vercel

1. Fork หรือ clone repository นี้
2. Import project ใน Vercel
3. เพิ่ม Environment Variables:
   - `DISCORD_TOKEN`
   - `CHANNEL_CREATE`
   - `CHANNEL_PARTY`
4. Deploy

## Note
Discord bot ไม่เหมาะกับการ deploy บน Vercel เนื่องจาก:
- Vercel เป็น serverless platform ที่ไม่รองรับ persistent connections
- Bot ต้องการ WebSocket connection ตลอดเวลา
- แนะนำใช้ VPS, Heroku, Railway หรือ hosting ที่รองรับ Node.js แทน