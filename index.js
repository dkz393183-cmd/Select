// ============================================================
//  SELECT STORE BOT — NÚCLEO
//  Não precisa mexer aqui. Tudo fica no config.js
// ============================================================

// Servidor HTTP mínimo para o Render não matar o processo
const http = require("http");
http.createServer((_, res) => res.end("OK")).listen(process.env.PORT || 3000);

const {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionsBitField,
  REST,
  Routes,
  SlashCommandBuilder,
} = require("discord.js");

const fs   = require("fs");
const path = require("path");
const cfg  = require("./config");
const pc   = require("./purincash");

// ── Aliases ───────────────────────────────────────────────────
const S  = cfg.STORE;
const C  = cfg.COLORS;
const ID = cfg.IDS;
const M  = cfg.MESSAGES;
const PN = cfg.PANEL;
const MN = cfg.MENU;
const BT = cfg.BUTTONS;
const PC = cfg.PURINCASH;

// ════════════════════════════════════════════════════════════
//  ESTOQUE PERSISTENTE
// ════════════════════════════════════════════════════════════
const STOCK_FILE = path.join(__dirname, "stock.json");

function loadStock() {
  if (!fs.existsSync(STOCK_FILE)) return {};
  try { return JSON.parse(fs.readFileSync(STOCK_FILE, "utf8")); }
  catch { return {}; }
}
function saveStock(data) {
  fs.writeFileSync(STOCK_FILE, JSON.stringify(data, null, 2));
}

let stockData = loadStock();
for (const p of cfg.PRODUCTS) {
  if (!stockData[p.id]) stockData[p.id] = [...(p.stock || [])];
}
saveStock(stockData);

function getStock(id)       { return stockData[id] || []; }
function getProductById(id) { return cfg.PRODUCTS.find(p => p.id === id) || null; }

function peekItem(id)  { return (stockData[id] || [])[0] || null; } // só verifica, não remove

function popItem(id) {
  const arr = stockData[id] || [];
  if (!arr.length) return null;
  const item = arr.shift();
  stockData[id] = arr;
  saveStock(stockData);
  return item;
}
function addItems(id, items) {
  if (!stockData[id]) stockData[id] = [];
  stockData[id].push(...items);
  saveStock(stockData);
}
function clearStock(id) {
  stockData[id] = [];
  saveStock(stockData);
}

function isAdmin(member) {
  return (
    member.permissions.has(PermissionsBitField.Flags.Administrator) ||
    (ID.adminRole && member.roles.cache.has(ID.adminRole))
  );
}

// Pagamentos aguardando confirmação: Map<userId+productId, true>
const pendingPayments = new Map();

// ════════════════════════════════════════════════════════════
//  BUILDERS DE EMBED
// ════════════════════════════════════════════════════════════

function formatFooter(prod) {
  const fmt  = prod.footerFormat || "{channel} • {date} {time}";
  const now  = new Date();
  const date = now.toLocaleDateString("pt-BR");
  const time = now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return fmt
    .replace("{channel}", S.channelName)
    .replace("{date}",    date)
    .replace("{time}",    time)
    .replace("{store}",   S.name);
}

function buildProductDesc(prod, isPanel = false) {
  const lines = [];
  if (prod.headerLine)  lines.push(prod.headerLine, "");
  if (prod.title)       lines.push(`**${prod.title}**`, "");

  const bEmoji = prod.bulletEmoji || "🔘";
  for (const b of (prod.bullets || [])) lines.push(`${bEmoji} ${b}`);

  if ((prod.loginSites || []).length) {
    lines.push("");
    if (prod.loginSection) lines.push(prod.loginSection);
    for (const s of prod.loginSites) lines.push(s);
  }

  if (prod.refundWarning) lines.push("", `*${prod.refundWarning}*`);
  if (prod.stockWarning)  lines.push("", `⚠️ ${prod.stockWarning}`);

  lines.push("");
  const label = prod.priceLabel || "A partir de";
  const price = isPanel ? minPrice() : prod.price;
  lines.push(`**${label}** \`R$  ${price}\``);
  if (!isPanel) lines.push(`📦 Estoque: **${getStock(prod.id).length}**`);
  if (prod.priceSubtext) lines.push(prod.priceSubtext);

  return lines.join("\n");
}

function minPrice() {
  const prices = cfg.PRODUCTS.map(p => parseFloat(p.price.replace(",", ".")));
  return Math.min(...prices).toFixed(2).replace(".", ",");
}

function buildPanelEmbed() {
  const mainProd = cfg.PRODUCTS[0];
  const banner   = PN.bannerUrl || mainProd.bannerUrl || null;
  return new EmbedBuilder()
    .setDescription(buildProductDesc(mainProd, true))
    .setColor(C.primary)
    .setImage(banner || null)
    .setFooter({ text: formatFooter(mainProd), iconURL: S.footerIcon || undefined });
}

function buildProductEmbed(prod) {
  const banner = prod.bannerUrl || PN.bannerUrl || null;
  return new EmbedBuilder()
    .setDescription(buildProductDesc(prod, false))
    .setColor(C.primary)
    .setImage(banner || null)
    .setFooter({ text: formatFooter(prod), iconURL: S.footerIcon || undefined });
}

function buildSelectEmbed() {
  return new EmbedBuilder()
    .setDescription(`${MN.headerEmoji}  **${MN.headerText}**`)
    .setColor(C.primary);
}

// Embed do QR Code PIX enviado na DM
function buildPixEmbed(prod, cobranca) {
  const expira = new Date(cobranca.expiresAt);
  const expiraStr = expira.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const temQR = cobranca.pix.qrCodeImage && cobranca.pix.qrCodeImage !== "null";

  const embed = new EmbedBuilder()
    .setTitle(`💳 Pagamento PIX — ${prod.name}`)
    .setDescription(
      `**Valor:** \`R$ ${prod.price}\`\n\n` +
      `**PIX Copia e Cola:**\n\`\`\`\n${cobranca.pix.brCode}\n\`\`\`\n\n` +
      (temQR
        ? `⏰ Expira às **${expiraStr}** — escaneie o QR Code abaixo ou use o código acima.`
        : `⏰ Expira às **${expiraStr}** — copie o código acima e cole no seu app do banco (PIX → Copia e Cola).`)
    )
    .setColor(C.primary)
    .setFooter({ text: `${S.name} • Aguardando pagamento...` });

  if (temQR) embed.setImage(cobranca.pix.qrCodeImage);

  return embed;
}

// ════════════════════════════════════════════════════════════
//  BUILDERS DE COMPONENTES
// ════════════════════════════════════════════════════════════

function resolveStyle(name) {
  const map = {
    Primary:   ButtonStyle.Primary,
    Secondary: ButtonStyle.Secondary,
    Success:   ButtonStyle.Success,
    Danger:    ButtonStyle.Danger,
  };
  return map[name] || ButtonStyle.Secondary;
}

function buildPanelButton() {
  const btn = new ButtonBuilder()
    .setCustomId("open_shop")
    .setLabel(PN.button.label)
    .setStyle(resolveStyle(PN.button.style));

  // Aceita emoji unicode ou customizado (<:nome:id> ou só o ID numérico)
  if (PN.button.emoji) {
    const match = PN.button.emoji.match(/^<?(a?):?(\w+):(\d+)>?$/);
    if (match) {
      btn.setEmoji({ name: match[2], id: match[3], animated: match[1] === "a" });
    } else {
      btn.setEmoji(PN.button.emoji);
    }
  }

  return new ActionRowBuilder().addComponents(btn);
}

function buildProductMenu() {
  // Emoji customizado no menu precisa ser só o ID ou { name, id }
  function menuEmoji(e) {
    if (!e) return undefined;
    // Se for só número (ID puro)
    if (/^\d+$/.test(e)) return { id: e };
    // Se for formato <:nome:id>
    const match = e.match(/^<?(a?):?(\w*):(\d+)>?$/);
    if (match) return { name: match[2] || undefined, id: match[3], animated: match[1] === "a" };
    return e;
  }

  const options = cfg.PRODUCTS.map(p =>
    new StringSelectMenuOptionBuilder()
      .setLabel(p.name)
      .setDescription(`Preço: R$ ${p.price} | Estoque: ${getStock(p.id).length}`)
      .setValue(p.id)
      .setEmoji(menuEmoji(p.menuEmoji) || menuEmoji(MN.defaultOptionEmoji))
  );

  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId("select_product")
      .setPlaceholder(MN.placeholder)
      .addOptions(options)
  );
}

function buildBuyRow(productId) {
  // Helper para parsear emoji customizado ou unicode
  function parseEmoji(e) {
    if (!e) return null;
    const match = e.match(/^<?(a?):?(\w+):(\d+)>?$/);
    if (match) return { name: match[2], id: match[3], animated: match[1] === "a" };
    return e;
  }

  const buyBtn = new ButtonBuilder()
    .setCustomId(`buy_${productId}`)
    .setLabel(BT.buy.label)
    .setStyle(resolveStyle(BT.buy.style));
  if (BT.buy.emoji) buyBtn.setEmoji(parseEmoji(BT.buy.emoji));

  const backBtn = new ButtonBuilder()
    .setCustomId("back_to_menu")
    .setLabel(BT.back.label)
    .setStyle(resolveStyle(BT.back.style));
  if (BT.back.emoji) backBtn.setEmoji(parseEmoji(BT.back.emoji));

  return new ActionRowBuilder().addComponents(buyBtn, backBtn);
}

// ════════════════════════════════════════════════════════════
//  LOG DE COMPRA
// ════════════════════════════════════════════════════════════
async function logPurchase(client, user, prod, item, paymentId) {
  if (!ID.logChannel) return;
  const ch = await client.channels.fetch(ID.logChannel).catch(() => null);
  if (!ch) return;

  await ch.send({
    embeds: [
      new EmbedBuilder()
        .setTitle(`📋 Nova Compra — ${S.name}`)
        .addFields(
          { name: "👤 Comprador",    value: `${user.tag} (\`${user.id}\`)`,           inline: true },
          { name: "🛒 Produto",      value: prod.name,                                inline: true },
          { name: "💰 Preço",        value: `R$ ${prod.price}`,                       inline: true },
          { name: "🔖 Payment ID",   value: `\`${paymentId || "manual"}\``,           inline: false },
          { name: "📦 Item entregue",value: `\`\`\`${item}\`\`\`` },
        )
        .setColor(C.success)
        .setFooter({ text: S.footerText, iconURL: S.footerIcon || undefined })
        .setTimestamp(),
    ],
  }).catch(() => {});
}

// ════════════════════════════════════════════════════════════
//  FLUXO DE COMPRA COM PIX
// ════════════════════════════════════════════════════════════
async function iniciarCompraPix(interaction, prod, client) {
  const lockKey = `${interaction.user.id}_${prod.id}`;

  // Bloqueia duplo clique
  if (pendingPayments.has(lockKey)) {
    return interaction.reply({
      embeds: [new EmbedBuilder()
        .setDescription("⚠️ Você já tem um pagamento em andamento para este produto. Verifique sua DM.")
        .setColor(C.warning)],
      ephemeral: true,
    });
  }

  // Verifica estoque antes de gerar cobrança
  if (!peekItem(prod.id)) {
    return interaction.reply({
      embeds: [new EmbedBuilder().setDescription(M.noStock).setColor(C.warning)],
      ephemeral: true,
    });
  }

  // Tenta abrir DM primeiro
  let dmChannel;
  try {
    dmChannel = await interaction.user.createDM();
  } catch {
    return interaction.reply({
      embeds: [new EmbedBuilder().setDescription(M.dmClosed).setColor(C.error)],
      ephemeral: true,
    });
  }

  // Gera cobrança PIX
  let cobranca;
  try {
    const valorCentavos = Math.round(parseFloat(prod.price.replace(",", ".")) * 100);
    cobranca = await pc.criarCobranca({
      valueCents:  valorCentavos,
      description: `${S.name} — ${prod.name}`,
      externalId:  interaction.user.id,
    });
  } catch (err) {
    console.error("[PurinCash] Erro ao criar cobrança:", err.message);
    return interaction.reply({
      embeds: [new EmbedBuilder()
        .setDescription(`❌ Erro ao gerar PIX: ${err.message}`)
        .setColor(C.error)],
      ephemeral: true,
    });
  }

  // Confirma ao usuário no canal
  await interaction.reply({
    embeds: [new EmbedBuilder()
      .setDescription(`📩 PIX gerado! Verifique sua **DM** para o QR Code e o código Copia e Cola.`)
      .setColor(C.info)],
    ephemeral: true,
  });

  // Envia QR Code na DM
  let dmMsg;
  try {
    dmMsg = await dmChannel.send({ embeds: [buildPixEmbed(prod, cobranca)] });
  } catch {
    return; // DM fechada depois do primeiro envio — abandona
  }

  pendingPayments.set(lockKey, true);

  // Aguarda pagamento com polling
  const resultado = await pc.aguardarPagamento(cobranca.paymentId);

  pendingPayments.delete(lockKey);

  // ── Pagamento confirmado ──────────────────────────────────
  if (resultado.paid) {
    const item = popItem(prod.id);

    if (!item) {
      // Sem estoque no momento exato da entrega (raro)
      await dmChannel.send({
        embeds: [new EmbedBuilder()
          .setDescription("⚠️ Pagamento recebido, mas o estoque zerou. Entre em contato com o suporte!")
          .setColor(C.warning)],
      }).catch(() => {});

      // Loga sem item
      await logPurchase(client, interaction.user, prod, "[SEM ESTOQUE]", cobranca.paymentId);
      return;
    }

    // Entrega o item
    const dmMsg2 = prod.deliveryMsg.replace("{item}", item);
    await dmChannel.send(dmMsg2).catch(() => {});

    // Atualiza a mensagem do QR Code
    await dmMsg.edit({
      embeds: [new EmbedBuilder()
        .setTitle("✅ Pagamento Confirmado!")
        .setDescription(`Seu **${prod.name}** foi entregue abaixo. Obrigado pela compra! 🎉`)
        .setColor(C.success)
        .setFooter({ text: S.footerText })],
    }).catch(() => {});

    await logPurchase(client, interaction.user, prod, item, cobranca.paymentId);
    return;
  }

  // ── Pagamento não confirmado (timeout ou expirado) ────────
  const motivo = resultado.reason === "timeout"
    ? `⏰ Tempo limite atingido (${PC.timeoutMinutes} min). O PIX pode ter expirado.`
    : PC.expiredMsg;

  await dmMsg.edit({
    embeds: [new EmbedBuilder()
      .setTitle("❌ Pagamento não recebido")
      .setDescription(motivo)
      .setColor(C.error)
      .setFooter({ text: S.name })],
  }).catch(() => {});
}

// ════════════════════════════════════════════════════════════
//  SLASH COMMANDS
// ════════════════════════════════════════════════════════════
const commands = [
  new SlashCommandBuilder()
    .setName("painel")
    .setDescription(`Envia o painel da ${cfg.STORE.name}`)
    .toJSON(),

  new SlashCommandBuilder()
    .setName("comprar")
    .setDescription("Compra um produto e gera o PIX automaticamente")
    .addStringOption(o =>
      o.setName("produto")
       .setDescription("Qual produto deseja comprar?")
       .setRequired(true)
       .addChoices(...cfg.PRODUCTS.map(p => ({ name: `${p.name} — R$ ${p.price}`, value: p.id })))
    )
    .toJSON(),

  new SlashCommandBuilder()
    .setName("gerarpagamento")
    .setDescription("Gera um PIX com valor personalizado")
    .addNumberOption(o =>
      o.setName("valor")
       .setDescription("Valor em reais (ex: 15.90)")
       .setRequired(true)
       .setMinValue(1)
    )
    .addStringOption(o =>
      o.setName("descricao")
       .setDescription("Descrição do pagamento (opcional)")
       .setRequired(false)
    )
    .addUserOption(o =>
      o.setName("usuario")
       .setDescription("Usuário que vai pagar (opcional, padrão: você mesmo)")
       .setRequired(false)
    )
    .toJSON(),

  new SlashCommandBuilder()
    .setName("produto")
    .setDescription("Gerencia produtos da loja")
    .addSubcommand(sub =>
      sub.setName("preco")
        .setDescription("Altera o preço de um produto")
        .addStringOption(o =>
          o.setName("produto").setDescription("Produto").setRequired(true)
           .addChoices(...cfg.PRODUCTS.map(p => ({ name: p.name, value: p.id })))
        )
        .addStringOption(o =>
          o.setName("valor").setDescription("Novo preço (ex: 3,50)").setRequired(true)
        )
    )
    .addSubcommand(sub =>
      sub.setName("nome")
        .setDescription("Altera o nome de um produto")
        .addStringOption(o =>
          o.setName("produto").setDescription("Produto").setRequired(true)
           .addChoices(...cfg.PRODUCTS.map(p => ({ name: p.name, value: p.id })))
        )
        .addStringOption(o =>
          o.setName("valor").setDescription("Novo nome").setRequired(true)
        )
    )
    .addSubcommand(sub =>
      sub.setName("banner")
        .setDescription("Altera o banner/imagem de um produto")
        .addStringOption(o =>
          o.setName("produto").setDescription("Produto").setRequired(true)
           .addChoices(...cfg.PRODUCTS.map(p => ({ name: p.name, value: p.id })))
        )
        .addStringOption(o =>
          o.setName("url").setDescription("URL da nova imagem/GIF").setRequired(true)
        )
    )
    .addSubcommand(sub =>
      sub.setName("info")
        .setDescription("Vê as informações de um produto")
        .addStringOption(o =>
          o.setName("produto").setDescription("Produto").setRequired(true)
           .addChoices(...cfg.PRODUCTS.map(p => ({ name: p.name, value: p.id })))
        )
    )
    .toJSON(),

  new SlashCommandBuilder()
    .setName("estoque")
    .setDescription("Gerencia o estoque dos produtos")
    .addSubcommand(sub =>
      sub.setName("add")
        .setDescription("Adiciona itens ao estoque (separados por vírgula)")
        .addStringOption(o =>
          o.setName("produto").setDescription("Produto").setRequired(true)
           .addChoices(...cfg.PRODUCTS.map(p => ({ name: p.name, value: p.id })))
        )
        .addStringOption(o =>
          o.setName("itens").setDescription("ex: email:senha,email2:senha2").setRequired(true)
        )
    )
    .addSubcommand(sub =>
      sub.setName("ver")
        .setDescription("Vê a quantidade de itens em estoque")
        .addStringOption(o =>
          o.setName("produto").setDescription("Produto").setRequired(true)
           .addChoices(...cfg.PRODUCTS.map(p => ({ name: p.name, value: p.id })))
        )
    )
    .addSubcommand(sub =>
      sub.setName("limpar")
        .setDescription("Limpa todo o estoque de um produto")
        .addStringOption(o =>
          o.setName("produto").setDescription("Produto").setRequired(true)
           .addChoices(...cfg.PRODUCTS.map(p => ({ name: p.name, value: p.id })))
        )
    )
    .toJSON(),
];

async function registerCommands(clientId) {
  const rest = new REST({ version: "10" }).setToken(cfg.TOKEN);
  try {
    console.log("⏳ Registrando slash commands...");
    await rest.put(
      Routes.applicationGuildCommands(clientId, ID.guild),
      { body: commands }
    );
    console.log("✅ Slash commands registrados!");
  } catch (err) {
    console.error("❌ Erro ao registrar commands:", err);
  }
}

// ════════════════════════════════════════════════════════════
//  CLIENTE DISCORD
// ════════════════════════════════════════════════════════════
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
  partials: [Partials.Channel],
});

client.once("ready", async () => {
  console.log(`✅ Bot online como ${client.user.tag}`);
  console.log(`🛒 Loja: ${S.name}`);
  console.log(`💳 PurinCash: ${PC.apiKey ? "configurado ✅" : "⚠️  PURINCASH_KEY não definida!"}`);
  await registerCommands(client.user.id);
  client.user.setActivity(S.activity, { type: 3 });
});

// ════════════════════════════════════════════════════════════
//  HANDLER DE INTERAÇÕES
// ════════════════════════════════════════════════════════════
client.on("interactionCreate", async interaction => {

  // ── /painel ───────────────────────────────────────────────
  if (interaction.isChatInputCommand() && interaction.commandName === "painel") {
    if (!isAdmin(interaction.member))
      return interaction.reply({ content: M.onlyAdmin, ephemeral: true });

    const channel = ID.shopChannel
      ? await client.channels.fetch(ID.shopChannel).catch(() => null)
      : interaction.channel;

    if (!channel)
      return interaction.reply({ content: "❌ Canal não encontrado.", ephemeral: true });

    await channel.send({
      embeds:     [buildPanelEmbed()],
      components: [buildPanelButton()],
    });

    return interaction.reply({ content: "✅ Painel enviado!", ephemeral: true });
  }

  // ── /comprar ──────────────────────────────────────────────
  if (interaction.isChatInputCommand() && interaction.commandName === "comprar") {
    const pid  = interaction.options.getString("produto");
    const prod = getProductById(pid);
    if (!prod)
      return interaction.reply({ content: "❌ Produto não encontrado.", ephemeral: true });

    // Inicia o fluxo de pagamento (não-bloqueante para o bot)
    iniciarCompraPix(interaction, prod, client).catch(err => {
      console.error("[comprar] Erro inesperado:", err);
    });

    return; // resposta já tratada dentro de iniciarCompraPix
  }

  // ── /gerarpagamento ───────────────────────────────────────
  if (interaction.isChatInputCommand() && interaction.commandName === "gerarpagamento") {
    if (!isAdmin(interaction.member))
      return interaction.reply({ content: M.onlyAdmin, ephemeral: true });

    const valor     = interaction.options.getNumber("valor");
    const descricao = interaction.options.getString("descricao") || `Pagamento ${S.name}`;
    const alvo      = interaction.options.getUser("usuario") || interaction.user;

    await interaction.deferReply({ ephemeral: true });

    // Gera a cobrança
    let cobranca;
    try {
      cobranca = await pc.criarCobranca({
        valueCents:  Math.round(valor * 100),
        description: descricao,
        externalId:  alvo.id,
      });
    } catch (err) {
      return interaction.editReply({
        embeds: [new EmbedBuilder()
          .setDescription(`❌ Erro ao gerar PIX: ${err.message}`)
          .setColor(C.error)],
      });
    }

    const expira    = new Date(cobranca.expiresAt);
    const expiraStr = expira.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    const temQR     = cobranca.pix.qrCodeImage && cobranca.pix.qrCodeImage !== "null";
    const valorFmt  = valor.toFixed(2).replace(".", ",");

    const pixEmbed = new EmbedBuilder()
      .setTitle(`💳 Pagamento PIX — R$ ${valorFmt}`)
      .setDescription(
        `**Descrição:** ${descricao}\n` +
        `**Para:** ${alvo}\n\n` +
        `**PIX Copia e Cola:**\n\`\`\`\n${cobranca.pix.brCode}\n\`\`\`\n\n` +
        (temQR
          ? `⏰ Expira às **${expiraStr}** — escaneie o QR Code ou use o código acima.`
          : `⏰ Expira às **${expiraStr}** — cole o código acima no seu app do banco (PIX → Copia e Cola).`)
      )
      .setColor(C.primary)
      .setFooter({ text: `${S.name} • Aguardando pagamento...` });

    if (temQR) pixEmbed.setImage(cobranca.pix.qrCodeImage);

    // Tenta enviar na DM do alvo
    let enviouDM = false;
    if (alvo.id !== interaction.user.id) {
      try {
        const dm = await alvo.createDM();
        await dm.send({ embeds: [pixEmbed] });
        enviouDM = true;
      } catch { /* DM fechada, mostra no ephemeral */ }
    }

    await interaction.editReply({
      embeds: [
        new EmbedBuilder()
          .setDescription(
            enviouDM
              ? `✅ PIX de **R$ ${valorFmt}** enviado na DM de ${alvo}!`
              : `✅ PIX de **R$ ${valorFmt}** gerado!`
          )
          .setColor(C.info),
        ...(enviouDM ? [] : [pixEmbed]),
      ],
    });

    // Aguarda confirmação em background
    pc.aguardarPagamento(cobranca.paymentId).then(async resultado => {
      if (!resultado.paid) return;

      // Log no canal de logs
      const logCh = ID.logChannel
        ? await client.channels.fetch(ID.logChannel).catch(() => null)
        : null;

      if (logCh) {
        await logCh.send({
          embeds: [new EmbedBuilder()
            .setTitle(`✅ Pagamento Confirmado — R$ ${valorFmt}`)
            .addFields(
              { name: "👤 Pagador",     value: `${alvo.tag} (\`${alvo.id}\`)`, inline: true },
              { name: "💰 Valor",       value: `R$ ${valorFmt}`,               inline: true },
              { name: "📝 Descrição",   value: descricao,                       inline: true },
              { name: "🔖 Payment ID",  value: `\`${cobranca.paymentId}\`` },
            )
            .setColor(C.success)
            .setFooter({ text: S.footerText })
            .setTimestamp()],
        }).catch(() => {});
      }

      // Notifica na DM do alvo
      try {
        const dm = await alvo.createDM();
        await dm.send({
          embeds: [new EmbedBuilder()
            .setTitle("✅ Pagamento Confirmado!")
            .setDescription(`Seu pagamento de **R$ ${valorFmt}** foi recebido com sucesso!\n\n📝 ${descricao}`)
            .setColor(C.success)
            .setFooter({ text: S.footerText })],
        });
      } catch { /* DM fechada */ }

    }).catch(() => {});

    return;
  }

  // ── /produto ──────────────────────────────────────────────
  if (interaction.isChatInputCommand() && interaction.commandName === "produto") {
    if (!isAdmin(interaction.member))
      return interaction.reply({ content: M.onlyAdmin, ephemeral: true });

    const sub  = interaction.options.getSubcommand();
    const pid  = interaction.options.getString("produto");
    const prod = getProductById(pid);
    if (!prod)
      return interaction.reply({ content: "❌ Produto não encontrado.", ephemeral: true });

    if (sub === "preco") {
      const novoPreco = interaction.options.getString("valor").replace(".", ",");
      prod.price = novoPreco;
      return interaction.reply({
        embeds: [new EmbedBuilder()
          .setDescription(`✅ Preço de **${prod.name}** atualizado para **R$ ${novoPreco}**`)
          .setColor(C.success)],
        ephemeral: true,
      });
    }

    if (sub === "nome") {
      const novoNome = interaction.options.getString("valor");
      const nomeAntigo = prod.name;
      prod.name = novoNome;
      return interaction.reply({
        embeds: [new EmbedBuilder()
          .setDescription(`✅ Nome atualizado: **${nomeAntigo}** → **${novoNome}**`)
          .setColor(C.success)],
        ephemeral: true,
      });
    }

    if (sub === "banner") {
      const url = interaction.options.getString("url");
      prod.bannerUrl = url;
      return interaction.reply({
        embeds: [new EmbedBuilder()
          .setTitle(`🖼️ Banner atualizado — ${prod.name}`)
          .setImage(url)
          .setColor(C.success)],
        ephemeral: true,
      });
    }

    if (sub === "info") {
      return interaction.reply({
        embeds: [new EmbedBuilder()
          .setTitle(`📦 ${prod.name}`)
          .addFields(
            { name: "💰 Preço",   value: `R$ ${prod.price}`,              inline: true },
            { name: "📦 Estoque", value: `${getStock(pid).length} itens`,  inline: true },
            { name: "🖼️ Banner",  value: prod.bannerUrl || "padrão",       inline: false },
          )
          .setColor(C.info)],
        ephemeral: true,
      });
    }
  }

  // ── /estoque ──────────────────────────────────────────────
  if (interaction.isChatInputCommand() && interaction.commandName === "estoque") {
    if (!isAdmin(interaction.member))
      return interaction.reply({ content: M.onlyAdmin, ephemeral: true });

    const sub  = interaction.options.getSubcommand();
    const pid  = interaction.options.getString("produto");
    const prod = getProductById(pid);
    if (!prod)
      return interaction.reply({ content: "❌ Produto não encontrado.", ephemeral: true });

    if (sub === "add") {
      const raw   = interaction.options.getString("itens");
      const items = raw.split(",").map(i => i.trim()).filter(Boolean);
      addItems(pid, items);
      return interaction.reply({
        embeds: [new EmbedBuilder()
          .setDescription(`${M.stockAdded}\n\n**Produto:** ${prod.name}\n**Adicionados:** ${items.length}\n**Total:** ${getStock(pid).length}`)
          .setColor(C.success)],
        ephemeral: true,
      });
    }

    if (sub === "ver") {
      return interaction.reply({
        embeds: [new EmbedBuilder()
          .setDescription(`📦 **${prod.name}** — **${getStock(pid).length}** item(s) em estoque`)
          .setColor(C.info)],
        ephemeral: true,
      });
    }

    if (sub === "limpar") {
      clearStock(pid);
      return interaction.reply({
        embeds: [new EmbedBuilder()
          .setDescription(`${M.stockCleared}\n\n**Produto:** ${prod.name}`)
          .setColor(C.warning)],
        ephemeral: true,
      });
    }
  }

  // ── Botão: abrir menu ─────────────────────────────────────
  if (interaction.isButton() && interaction.customId === "open_shop") {
    return interaction.reply({
      embeds:     [buildSelectEmbed()],
      components: [buildProductMenu()],
      ephemeral:  true,
    });
  }

  // ── Botão: voltar ao menu ─────────────────────────────────
  if (interaction.isButton() && interaction.customId === "back_to_menu") {
    return interaction.update({
      embeds:     [buildSelectEmbed()],
      components: [buildProductMenu()],
    });
  }

  // ── Select menu: produto escolhido ───────────────────────
  if (interaction.isStringSelectMenu() && interaction.customId === "select_product") {
    const pid  = interaction.values[0];
    const prod = getProductById(pid);
    if (!prod) return interaction.update({ content: "❌ Inválido.", components: [] });

    return interaction.update({
      embeds:     [buildProductEmbed(prod)],
      components: [buildBuyRow(pid)],
    });
  }

  // ── Botão: comprar (via menu) ────────────────────────────
  if (interaction.isButton() && interaction.customId.startsWith("buy_")) {
    const pid  = interaction.customId.replace("buy_", "");
    const prod = getProductById(pid);
    if (!prod)
      return interaction.reply({ content: "❌ Produto inválido.", ephemeral: true });

    iniciarCompraPix(interaction, prod, client).catch(err => {
      console.error("[buy_] Erro inesperado:", err);
    });

    return;
  }

});

client.login(cfg.TOKEN);
