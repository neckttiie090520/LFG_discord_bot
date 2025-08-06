// 📦 Imports
const { Client, GatewayIntentBits, Events, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, EmbedBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, Partials } = require('discord.js');
require('dotenv').config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages, // ✅ เพิ่ม
    GatewayIntentBits.MessageContent // ✅ เพิ่ม
  ],
  partials: [Partials.Channel],
});



// 🎮 เกมที่รองรับ
const games = [
  { name: 'VALORANT', value: 'Valorant', icon: 'https://img.icons8.com/arcade/64/valorant.png' },
  { name: 'WATCH PARTY', value: 'WATCH PARTY', icon: 'https://img.icons8.com/external-wanicon-flat-wanicon/64/external-watching-daily-routine-wanicon-flat-wanicon.png' },
  { name: 'TFT', value: 'TFT', icon: 'https://img.icons8.com/nolan/64/teamfight-tactics.png' },
  { name: 'MINECRAFT', value: 'MINECRAFT', icon: 'https://img.icons8.com/color/48/minecraft-grass-cube.png' },
  { name: 'ROBLOX', value: 'ROBLOX', icon: 'https://img.icons8.com/nolan/64/roblox.png' },
  { name: 'LOL', value: 'LOL', icon: 'https://static.cdnlogo.com/logos/l/77/lol-8211-league-of-legends.png' },
  { name: 'Apex', value: 'Apex', icon: 'https://static.cdnlogo.com/logos/a/3/apex-legends.svg' },
  { name: 'FiveM', value: 'FiveM', icon: 'https://img.icons8.com/color/48/fivem.png' },
];

const selections = {}; // userId => { game, size, type, note, time, code }
const parties = {};    // messageId => party info

// 🟢 On ready
client.once(Events.ClientReady, async () => {
  console.log(`✅ Logged in as ${client.user.tag}`);
  const ch = await client.channels.fetch(process.env.CHANNEL_CREATE);
  if (!ch) return console.error("❌ ไม่พบห้องสร้างตี้");

  const embed = new EmbedBuilder()
    .setTitle('นี่คือระบบจัดตี้')
    .setDescription(
      `กดปุ่มด้านล่างเพื่อเริ่มสร้างปาร์ตี้ หรือหาคนเล่นด้วยได้ทันที\n\n` +
      `📌 รองรับการเลือกเกม, จำนวนคน, การระบุโค้ดห้อง, หมายเหตุ และอื่น ๆ อย่างครบถ้วน`
    )
    .setColor(0x00BFFF)
    .setThumbnail('https://img.icons8.com/color-glass/48/dancing-party.png')
    .setFooter({ text: 'Nextzus LFG System', iconURL: client.user.displayAvatarURL() });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('start_create')
      .setLabel('⊹ สร้างปาร์ตี้ใหม่')
      .setStyle(ButtonStyle.Primary)
  );

  await ch.send({
    embeds: [embed],
    components: [row]
  });
});


// 🔔 ตรวจจับการ mention @VALORANT และถามว่าสร้างตี้ไหม
client.on('messageCreate', async message => {
  if (message.author.bot) return;

  const isTargetChannel = message.channel.id === process.env.CHANNEL_PARTY;
  if (!isTargetChannel) return;

  const valorantRole = message.guild.roles.cache.find(role => role.name.toLowerCase() === 'valorant');
  if (!valorantRole) return;

  const mentionedRoles = message.mentions.roles;
  if (mentionedRoles.has(valorantRole.id)) {
    const embed = new EmbedBuilder()
      .setTitle('📣 สร้างปาร์ตี้ VALORANT')
      .setDescription(`คุณต้องการสร้างปาร์ตี้ไหม?\n\nกดปุ่ม **"สร้างปาร์ตี้แบบกำหนดเอง"** หรือ **"สร้างแบบด่วน"** ได้เลย 👇`)
      .setColor(0xFF4655)
      .setFooter({ text: '⏳ ข้อความนี้จะหายไปภายใน 30 นาทีหากไม่มีการตอบสนอง' });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`quick_create_valorant_${message.author.id}`)
        .setLabel('⚡ สร้างแบบด่วน')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId('start_create')
        .setLabel('🎮 สร้างปาร์ตี้แบบกำหนดเอง')
        .setStyle(ButtonStyle.Primary)
    );

    const reply = await message.reply({
      embeds: [embed],
      components: [row]
    }).catch(console.error);

    // ลบอัตโนมัติใน 30 นาที
    if (reply && reply.deletable) {
      setTimeout(() => {
        reply.delete().catch(() => {});
      }, 30 * 60 * 1000);
    }
  }
});

// 🧠 Interaction
client.on(Events.InteractionCreate, async i => {
  const uid = i.user.id;

  // STEP 0.5: Quick Create via @VALORANT
  if (i.isButton() && i.customId.startsWith('quick_create_valorant_')) {
    const btnUid = i.customId.split('_').pop();
    if (uid !== btnUid) return i.reply({ content: '⛔ เฉพาะผู้ที่ mention เท่านั้นที่สร้างได้', ephemeral: true });

    const valorantGame = games.find(g => g.value === 'Valorant');
    selections[uid] = { game: valorantGame, size: 5, type: 'ฟูลปาร์ตี้ (5 คน)', note: '', time: 'ตอนนี้', code: '' };

    const confirmBtn = new ButtonBuilder().setCustomId('confirm_create').setLabel('✅ ยืนยันสร้างตี้ VALORANT').setStyle(ButtonStyle.Success);
    const embed = new EmbedBuilder()
      .setTitle('📋 ยืนยันการสร้างตี้')
      .addFields(
        { name: '🎮 เกม', value: valorantGame.name, inline: true },
        { name: '👥 จำนวน', value: `5 คน (ฟูลปาร์ตี้)`, inline: true },
        { name: '🕓 เวลา', value: 'ตอนนี้', inline: false },
        { name: '💬 ข้อความ', value: 'ไม่มี', inline: false }
      )
      .setThumbnail(valorantGame.icon)
      .setFooter({ text: '⏳ ตี้นี้จะถูกลบภายใน 10 ชั่วโมงหากไม่มีการเคลื่อนไหว' })
      .setColor(0xFF4655);
      
    return i.reply({ embeds: [embed], components: [new ActionRowBuilder().addComponents(confirmBtn)], ephemeral: true });
  }

  // STEP 1: Start Create Manual
  if (i.isButton() && i.customId === 'start_create') {
    const menu = new StringSelectMenuBuilder()
      .setCustomId('select_game')
      .setPlaceholder('🎮 เลือกเกม')
      .addOptions(games.map(g => ({ label: g.name, value: g.value })));
    return i.reply({ components: [new ActionRowBuilder().addComponents(menu)], ephemeral: true });
  }

  // STEP 2: Select Game
  if (i.isStringSelectMenu() && i.customId === 'select_game') {
    const game = games.find(g => g.value === i.values[0]);
    selections[uid] = { game };
    const menu = new StringSelectMenuBuilder()
      .setCustomId('select_size')
      .setPlaceholder('👥 เลือกจำนวนคน')
      .addOptions([
        { label: 'ดูโอ้ (2)', value: '2' },
        { label: 'ทรีโอ้ (3)', value: '3' },
        { label: 'ฟูลปาร์ตี้ (5)', value: '5' },
        { label: 'ไม่จำกัด', value: 'unlimited' }
      ]);
    return i.update({ components: [new ActionRowBuilder().addComponents(menu)] });
  }

  // STEP 3: Select Size
  if (i.isStringSelectMenu() && i.customId === 'select_size') {
    const size = i.values[0] === 'unlimited' ? 99 : parseInt(i.values[0]);
    const type = size === 2 ? 'ดูโอ้' : size === 3 ? 'ทรีโอ้' : size === 5 ? 'ฟูลปาร์ตี้' : 'ไม่จำกัด';
    Object.assign(selections[uid], { size, type });

    const modal = new ModalBuilder().setCustomId('extra_info').setTitle('📋 เพิ่มข้อมูลเพิ่มเติม')
      .addComponents(
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('note').setLabel('ข้อความ (ไม่บังคับ)').setStyle(TextInputStyle.Short).setRequired(false)),
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('time').setLabel('เวลา (ไม่บังคับ)').setStyle(TextInputStyle.Short).setRequired(false)),
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('code').setLabel('โค้ด (ไม่บังคับ)').setStyle(TextInputStyle.Short).setRequired(false))
      );
    return i.showModal(modal);
  }

  // STEP 4: Modal Submit
  if (i.isModalSubmit() && i.customId === 'extra_info') {
    selections[uid].note = i.fields.getTextInputValue('note');
    selections[uid].time = i.fields.getTextInputValue('time');
    selections[uid].code = i.fields.getTextInputValue('code');

    const confirmBtn = new ButtonBuilder().setCustomId('confirm_create').setLabel('✅ ยืนยันสร้างตี้').setStyle(ButtonStyle.Success);
    const embed = new EmbedBuilder()
      .setTitle('📋 ยืนยันการสร้างตี้')
      .addFields(
        { name: '🎮 เกม', value: selections[uid].game.name, inline: true },
        { name: '👥 จำนวน', value: `${selections[uid].size} คน (${selections[uid].type})`, inline: true },
        { name: '🕓 เวลา', value: selections[uid].time || 'ไม่ได้ระบุ' },
        { name: '💬 ข้อความ', value: selections[uid].note || 'ไม่มี' }
      )
      .setThumbnail(selections[uid].game.icon)
      .setColor(0xFF4655);
    return i.reply({ embeds: [embed], components: [new ActionRowBuilder().addComponents(confirmBtn)], ephemeral: true });
  }

// STEP 5: Confirm info
if (i.isModalSubmit() && i.customId === 'extra_info') {
  Object.assign(selections[uid], {
    note: i.fields.getTextInputValue('note'),
    time: i.fields.getTextInputValue('time'),
    code: i.fields.getTextInputValue('code')
  });

  const s = selections[uid];

  const embed = new EmbedBuilder()
    .setTitle('📋 ตรวจสอบข้อมูลก่อนสร้างตี้')
    .addFields(
      { name: '🎮 เกม', value: s.game.name, inline: true },
      { name: '👥 จำนวน', value: `${s.size} คน (${s.type})`, inline: true },
      { name: '🕓 เวลา', value: s.time || 'ไม่ได้ระบุ', inline: false },
      { name: '💬 ข้อความ', value: s.note || 'ไม่ได้ระบุ', inline: false },
      ...(s.code ? [{ name: '🔐 โค้ดเข้าห้อง', value: `\`\`\`${s.code}\`\`\`` }] : [])
    )
    .setThumbnail(s.game.icon)
    .setColor(0x00BFFF)
    .setFooter({ text: 'หากถูกต้องแล้วให้กดยืนยันด้านล่าง' });

  const btn = new ButtonBuilder()
    .setCustomId('confirm_create')
    .setLabel('✅ ยืนยันสร้างปาร์ตี้')
    .setStyle(ButtonStyle.Success);

  return i.reply({
    embeds: [embed],
    components: [new ActionRowBuilder().addComponents(btn)],
    ephemeral: true
  });
}


// STEP 6: Confirm create
if (i.isButton() && i.customId === 'confirm_create') {
  const s = selections[uid];
  const ch = await client.channels.fetch(process.env.CHANNEL_PARTY);


  const embed = new EmbedBuilder()
    .setTitle(`(1/${s.size}) ${s.game.name}`)
    .setThumbnail(s.game.icon)
    .setColor(0x00BFFF)
    .setDescription(
      `👑 โดย <@${uid}>\n` +
      `👥 จำนวนผู้เล่น : ${s.type}\n\n` +
      `🕒 เวลานัด : ${s.time || 'ไม่ได้ระบุ'}\n` +
      `💬 ข้อความ : ${s.note || 'ไม่มี'}\n\n` +
      `👤 คนพร้อมลุย:\n• <@${uid}>\n\n` +
      `${s.code ? `\n🔐 โค้ดห้อง:\n\`\`\`${s.code}\`\`\`` : ''}`
    );

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('join').setLabel('🙋‍♂️ เล่นด้วย').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('reserve').setLabel('🪑 รอเสียบ').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('in_game').setLabel('🟢 อยู่ในเกมแล้ว').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('watch').setLabel('👀 ไลฟ์ให้ดูด้วย').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('leave').setLabel('❌ ออกตี้').setStyle(ButtonStyle.Danger)
  );

  const msg = await ch.send({ embeds: [embed], components: [row] });

parties[msg.id] = {
  host: uid,
  max: s.size,
  game: s.game.name,
  icon: s.game.icon,
  type: s.type,
  note: s.note,
  time: s.time,
  code: s.code,
  players: [uid],
  inGame: [],
  reserves: [],
  watchers: [],
  createdAt: Date.now(),
  updatedAt: Date.now()
};


  return i.reply({ content: '✅ สร้างตี้เรียบร้อย!', ephemeral: true });
}


// STEP 7: Party update

if (i.isButton()) {
  const p = parties[i.message.id];
  if (!p) return i.reply({ content: '❌ ไม่พบตี้นี้', ephemeral: true });

  const uid = i.user.id;

  // 🔴 ลบปาร์ตี้ (เฉพาะ host เท่านั้น)
  if (i.customId === 'end_party') {
    if (uid !== p.host) {
      return i.reply({ content: '⛔ คุณไม่ใช่เจ้าของตี้นี้', ephemeral: true });
    }
    await i.message.delete().catch(() => {});
    delete parties[i.message.id];
    return i.reply({ content: '🧹 ลบปาร์ตี้เรียบร้อยแล้ว', ephemeral: true });
  }

  // ✅ ล้างสถานะเก่าก่อน
  p.players = p.players.filter(id => id !== uid);
  p.reserves = p.reserves.filter(id => id !== uid);
  p.inGame = p.inGame.filter(id => id !== uid);
  p.watchers = p.watchers.filter(id => id !== uid);

// ✅ จัดการตามปุ่ม
if (i.customId === 'join') {
  if (p.players.length < p.max) {
    p.players.push(uid);
  } else {
    p.reserves.push(uid);
  }
  p.updatedAt = Date.now(); // อัปเดต timestamp เมื่อมีคน join
}
  if (i.customId === 'reserve') {
    p.reserves.push(uid);
  }

  if (i.customId === 'in_game') {
    if (!p.players.includes(uid)) {
      if (p.players.length < p.max) {
        p.players.push(uid);
      } else {
        p.reserves.push(uid);
      }
    }
    if (!p.inGame.includes(uid)) p.inGame.push(uid);
  }

  if (i.customId === 'watch') {
    p.watchers.push(uid);
  }

  // 📢 Dynamic header message
  const current = p.players.length;
  const max = p.max;
  let moodLine = '';
  if (current === max) {
    moodLine = 'ตีเต็มแล้วจ้า (แต่รอเสียบได้นะ)';
  } else {
    const left = max - current;
    moodLine = left === 1
      ? 'เราต้องการคนที่ 5 อย่างด่วนนน !!!'
      : left === 2
        ? 'ขาดอีก 3 คนมาเล่นด้วยกันหน่อยยยย'
        : left === 4
          ? 'ขาดอีก 4 คนมีใครเล่นมั้ยค้าบ'
          : `ขาดอีก ${left} คน มีใครว่างบ้าง!`;
  }

  // 📦 Embed
  const embed = new EmbedBuilder()
    .setTitle(`(${current}/${max}) ${p.game}`)
    .setThumbnail(p.icon)
    .setColor(0x00BFFF)
    .setFooter({ text: '⏳ ตี้นี้จะถูกลบภายใน 10 ชั่วโมงหากไม่มีการเคลื่อนไหว' })
    .setDescription(
      `📣 ${moodLine}\n\n` +
      `👑 ผู้สร้างตี้ : <@${p.host}>\n` +
      `👥 จำนวนผู้เล่น : ${p.type}\n\n` +
      `💬 ข้อความ : ${p.note || 'ไม่มี'}\n` +
      `🕒 เวลา : ${p.time || 'ไม่ได้ระบุ'}\n\n` +
      `👤 คนพร้อมลุย (${p.players.length}):\n${p.players.map(id => `• <@${id}>${p.inGame.includes(id) ? ' [In-game]' : ''}`).join('\n') || 'ไม่มี'}\n\n` +
      `🪑 คนรอเสียบ :\n${p.reserves.map(id => `• <@${id}>`).join('\n') || 'ไม่มี'}\n\n` +
      `👀 มาดูเฉยๆ :\n${p.watchers.map(id => `• <@${id}>`).join('\n') || 'ไม่มี'}\n\n` +
      `${p.code ? `\n🔐 โค้ดปาร์ตี้ :\n\`\`\`${p.code}\`\`\`` : ''}`
    );

  // 📦 Button
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('join').setLabel('🙋‍♂️ เล่นด้วย').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('reserve').setLabel('🪑 รอเสียบ').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('in_game').setLabel('🟢 อยู่ในเกมแล้ว').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('watch').setLabel('👀 ไลฟ์ให้ดูด้วย').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('leave').setLabel('❌ ออกตี้').setStyle(ButtonStyle.Danger)
  );

  const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('end_party').setLabel('💥 ตี้แตกแล้ว').setStyle(ButtonStyle.Danger)
  );

  // 🪄 Move message to bottom (re-send)
  const channel = i.channel;
  const oldMsg = i.message;

  await oldMsg.delete().catch(() => {});
  const newMsg = await channel.send({ embeds: [embed], components: [row, row2] });
  parties[newMsg.id] = p;
  delete parties[oldMsg.id];

  await i.deferUpdate();

}


});

const CLEANUP_INTERVAL = 60 * 60 * 1000; // 1 ชม.
const PARTY_TIMEOUT = 10 * 60 * 60 * 1000; // 10 ชม.

setInterval(async () => {
  const now = Date.now();

  for (const [msgId, party] of Object.entries(parties)) {
    if (now - (party.updatedAt || party.createdAt || now) > PARTY_TIMEOUT) {
      try {
        const ch = await client.channels.fetch(process.env.CHANNEL_PARTY);
        const msg = await ch.messages.fetch(msgId);
        await msg.delete();
        delete parties[msgId];
        console.log(`🗑 ลบตี้หมดอายุ: ${msgId}`);
      } catch (err) {
        console.error(`❌ ลบตี้ไม่ได้ (${msgId}):`, err.message);
      }
    }
  }
}, CLEANUP_INTERVAL);



client.login(process.env.DISCORD_TOKEN);
