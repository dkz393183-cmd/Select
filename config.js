// ╔══════════════════════════════════════════════════════════════╗
// ║           SELECT STORE BOT — CONFIGURAÇÃO GERAL             ║
// ║  Tudo que você precisa mudar está aqui. Não mexa no index.js ║
// ╚══════════════════════════════════════════════════════════════╝

require("dotenv").config();

module.exports = {

  // ════════════════════════════════════════════════════════════
  //  🔑 TOKEN (lido do .env — não coloque o token aqui)
  // ════════════════════════════════════════════════════════════
  TOKEN: process.env.TOKEN,

  // ════════════════════════════════════════════════════════════
  //  💳 PURINCASH — PAGAMENTOS PIX
  // ════════════════════════════════════════════════════════════
  PURINCASH: {
    apiKey:               process.env.PURINCASH_KEY,
    baseUrl:              "https://api.purincash.com",
    timeoutMinutes:       10,
    checkIntervalSeconds: 5,
    waitingMsg:           "⏳ Aguardando pagamento... O PIX expira em **30 minutos**.",
    expiredMsg:           "❌ PIX expirado. Use **/comprar** novamente para gerar um novo.",
  },

  // ════════════════════════════════════════════════════════════
  //  🏪 IDENTIDADE DA LOJA
  // ════════════════════════════════════════════════════════════
  STORE: {
    name:        "Select Store",
    emoji:       "<:select:1523133620322304031>",
    footerText:  "Select Store • Entrega Automática ⚡",
    footerIcon:  "",
    channelName: "Select Store #Loja",
    activity:    "Select Store",
  },

  // ════════════════════════════════════════════════════════════
  //  🎨 CORES (hex como número)
  // ════════════════════════════════════════════════════════════
  COLORS: {
    primary: 0x9B59B6,
    success: 0x2ECC71,
    error:   0xE74C3C,
    warning: 0xF39C12,
    info:    0x3498DB,
  },

  // ════════════════════════════════════════════════════════════
  //  🆔 IDs DO DISCORD
  // ════════════════════════════════════════════════════════════
  IDS: {
    guild:       "ID_DO_SEU_SERVIDOR",
    adminRole:   "ID_DO_CARGO_ADMIN",
    logChannel:  "ID_DO_CANAL_DE_LOGS",
    shopChannel: "",
  },

  // ════════════════════════════════════════════════════════════
  //  📢 PAINEL PÚBLICO
  // ════════════════════════════════════════════════════════════
  PANEL: {
    bannerUrl:  "https://i.imgur.com/SUAIMAGEM.png",
    headerLine: "<:e1:1523134969285840936><:e2:1523134967679418480><:e3:1523134965829734560><:e4:1523134964282163221><:e5:1523134963229130873><:e6:1523134961744482324><:e7:1523134960557494315>",
    button: {
      label: "Ver opções",
      emoji: "<:1503486284616700004:1523133632779128962>",
      style: "Secondary",
    },
  },

  // ════════════════════════════════════════════════════════════
  //  📋 MENU DROPDOWN
  // ════════════════════════════════════════════════════════════
  MENU: {
    placeholder:        "Escolha uma opção",
    placeholderEmoji:   "<:1514325534048391229:1523133745463300248>",
    headerText:         "Escolha uma das opções abaixo",
    headerEmoji:        "<:1514325534048391229:1523133745463300248>",
    defaultOptionEmoji: "1513896070252335124",
  },

  // ════════════════════════════════════════════════════════════
  //  🛒 BOTÕES
  // ════════════════════════════════════════════════════════════
  BUTTONS: {
    buy: {
      label: "Comprar",
      emoji: "<:1514325534048391229:1523133745463300248>",
      style: "Success",
    },
    back: {
      label: "Voltar",
      emoji: "↩️",
      style: "Secondary",
    },
  },

  // ════════════════════════════════════════════════════════════
  //  💬 MENSAGENS DO SISTEMA
  // ════════════════════════════════════════════════════════════
  MESSAGES: {
    noStock:      "⚠️ Sem estoque no momento. Clique em **Comprar** e ative as notificações!",
    purchaseFail: "❌ Ocorreu um erro. Tente novamente.",
    dmClosed:     "❌ Não consegui te enviar DM. Habilite DMs do servidor e tente novamente.",
    stockAdded:   "✅ Estoque adicionado!",
    stockCleared: "🗑️ Estoque limpo!",
    onlyAdmin:    "❌ Você não tem permissão para isso.",
    purchaseDone: "✅ Compra realizada! Seu item foi enviado na sua DM 📩",
  },

  // ════════════════════════════════════════════════════════════
  //  📦 PRODUTOS
  // ════════════════════════════════════════════════════════════
  PRODUCTS: [
    {
      id:            "nitro_boost",
      name:          "Nitrada Garantia Boost",
      menuEmoji:     "1513896070252335124",
      price:         "1,99",
      bannerUrl:     "https://i.imgur.com/SUAIMAGEM.png",
      headerLine:    "<:e1:1523134969285840936><:e2:1523134967679418480><:e3:1523134965829734560><:e4:1523134964282163221><:e5:1523134963229130873><:e6:1523134961744482324><:e7:1523134960557494315>",
      title:         "Conta com N1tro",
      bulletEmoji:   "<:1503486284616700004:1523133632779128962>",
      bullets: [
        "| Conta Full Acesso, Muda Email, Senha etc...",
        "| Contas Nitradas Possui Nitro.",
        "| Não dou garantia dos Boost Livres",
        "| Formato: email:senha:token",
        "| 20 dias de garantia de nitro",
      ],
      loginSection:  "Sites para login:",
      loginSites:    ["@temp-mail.asia", "@outlook", "@firstmail", "@mail.zexory"],
      refundWarning: "Nenhum reembolso caso o discord revogue os nitros ou desabilite as contas.",
      stockWarning:  "Se não houver estoque aperte em comprar e ative as notificações.",
      priceLabel:    "A partir de",
      priceSubtext:  'Clique no botão "Ver opções" para ver as variações disponíveis',
      footerFormat:  "{channel} • {date} {time}",
      deliveryMsg:
        "✅ **Obrigado pela compra na Select Store!**\n\n" +
        "🎁 **Seu item:**\n```\n{item}\n```\n\n" +
        "❓ Dúvidas? Abra um ticket no servidor.",
      stock: [],
    },
    {
      id:            "nitro_1mes",
      name:          "Conta 1 Mês Nitro",
      menuEmoji:     "1513896070252335124",
      price:         "1,44",
      bannerUrl:     "",
      headerLine:    "<:e1:1523134969285840936><:e2:1523134967679418480><:e3:1523134965829734560><:e4:1523134964282163221><:e5:1523134963229130873><:e6:1523134961744482324><:e7:1523134960557494315>",
      title:         "Conta com N1tro — 1 Mês",
      bulletEmoji:   "<:1503486284616700004:1523133632779128962>",
      bullets: [
        "| Conta Full Acesso, Muda Email, Senha etc...",
        "| Contas Nitradas Possui Nitro.",
        "| Formato: email:senha:token",
        "| 20 dias de garantia de nitro",
      ],
      loginSection:  "Sites para login:",
      loginSites:    ["@temp-mail.asia", "@outlook", "@firstmail", "@mail.zexory"],
      refundWarning: "Nenhum reembolso caso o discord revogue os nitros ou desabilite as contas.",
      stockWarning:  "Se não houver estoque aperte em comprar e ative as notificações.",
      priceLabel:    "A partir de",
      priceSubtext:  'Clique no botão "Comprar" para finalizar',
      footerFormat:  "{channel} • {date} {time}",
      deliveryMsg:
        "✅ **Obrigado pela compra na Select Store!**\n\n" +
        "🎁 **Seu item:**\n```\n{item}\n```",
      stock: [],
    },
    {
      id:            "nitro_3meses",
      name:          "Conta 3 Meses Nitro",
      menuEmoji:     "1513896070252335124",
      price:         "4,30",
      bannerUrl:     "",
      headerLine:    "<:e1:1523134969285840936><:e2:1523134967679418480><:e3:1523134965829734560><:e4:1523134964282163221><:e5:1523134963229130873><:e6:1523134961744482324><:e7:1523134960557494315>",
      title:         "Conta com N1tro — 3 Meses",
      bulletEmoji:   "<:1503486284616700004:1523133632779128962>",
      bullets: [
        "| Conta Full Acesso, Muda Email, Senha etc...",
        "| Contas Nitradas Possui Nitro.",
        "| Formato: email:senha:token",
        "| 20 dias de garantia de nitro",
      ],
      loginSection:  "Sites para login:",
      loginSites:    ["@temp-mail.asia", "@outlook", "@firstmail", "@mail.zexory"],
      refundWarning: "Nenhum reembolso caso o discord revogue os nitros ou desabilite as contas.",
      stockWarning:  "Se não houver estoque aperte em comprar e ative as notificações.",
      priceLabel:    "A partir de",
      priceSubtext:  'Clique no botão "Comprar" para finalizar',
      footerFormat:  "{channel} • {date} {time}",
      deliveryMsg:
        "✅ **Obrigado pela compra na Select Store!**\n\n" +
        "🎁 **Seu item:**\n```\n{item}\n```",
      stock: [],
    },
    {
      id:            "nitro_1ano",
      name:          "Conta 1 Ano Nitro",
      menuEmoji:     "1513896070252335124",
      price:         "5,41",
      bannerUrl:     "",
      headerLine:    "<:e1:1523134969285840936><:e2:1523134967679418480><:e3:1523134965829734560><:e4:1523134964282163221><:e5:1523134963229130873><:e6:1523134961744482324><:e7:1523134960557494315>",
      title:         "Conta com N1tro — 1 Ano",
      bulletEmoji:   "<:1503486284616700004:1523133632779128962>",
      bullets: [
        "| Conta Full Acesso, Muda Email, Senha etc...",
        "| Contas Nitradas Possui Nitro.",
        "| Formato: email:senha:token",
        "| 20 dias de garantia de nitro",
      ],
      loginSection:  "Sites para login:",
      loginSites:    ["@temp-mail.asia", "@outlook", "@firstmail", "@mail.zexory"],
      refundWarning: "Nenhum reembolso caso o discord revogue os nitros ou desabilite as contas.",
      stockWarning:  "Se não houver estoque aperte em comprar e ative as notificações.",
      priceLabel:    "A partir de",
      priceSubtext:  'Clique no botão "Comprar" para finalizar',
      footerFormat:  "{channel} • {date} {time}",
      deliveryMsg:
        "✅ **Obrigado pela compra na Select Store!**\n\n" +
        "🎁 **Seu item:**\n```\n{item}\n```",
      stock: [],
    },
  ],
};
