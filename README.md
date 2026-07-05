# 🛒 Select Store Bot

Bot de loja automática para Discord com entrega automática via DM.

---

## 📦 Instalação

1. Instale o [Node.js](https://nodejs.org) (versão 18 ou superior)
2. Abra o terminal na pasta do bot e rode:

```
npm install
```

---

## ⚙️ Configuração (`config.js`)

Abra o arquivo `config.js` e edite:

| Campo | O que é |
|---|---|
| `TOKEN` | Token do seu bot (portal de desenvolvedores Discord) |
| `STORE_NAME` | Nome da loja (padrão: `Select Store`) |
| `STORE_EMOJI` | Emoji da loja |
| `GUILD_ID` | ID do seu servidor Discord |
| `ADMIN_ROLE_ID` | ID do cargo que pode usar comandos admin |
| `LOG_CHANNEL_ID` | ID do canal de logs de compra |
| `SHOP_CHANNEL_ID` | ID do canal onde o painel fica |
| `BANNER_URL` | URL da imagem do banner |
| `PRODUCTS` | Array de produtos (veja abaixo) |

### Adicionar/editar produtos

Cada produto em `PRODUCTS` tem:

```js
{
  id: "id_unico",           // chave única, sem espaços
  name: "Nome do Produto",  // nome exibido
  emoji: "💜",              // emoji do menu
  price: "1,44",            // preço em reais
  description: "...",       // descrição no embed
  deliveryMsg: "...",       // mensagem na DM ({item} = o conteúdo entregue)
  stock: [],                // deixe vazio, use /estoque add para adicionar
}
```

---

## ▶️ Iniciar o bot

```
npm start
```

---

## 🤖 Comandos

| Comando | Quem pode usar | O que faz |
|---|---|---|
| `/painel` | Admin | Envia o painel da loja no canal configurado |
| `/estoque add <produto> <itens>` | Admin | Adiciona itens (separados por vírgula) |
| `/estoque ver <produto>` | Admin | Vê quantos itens tem no estoque |
| `/estoque limpar <produto>` | Admin | Limpa todo o estoque do produto |
| `/produto <id>` | Todos | Mostra informações de um produto |

---

## 🔄 Fluxo de compra

1. Admin usa `/painel` → bot envia embed com botão "Ver opções"
2. Usuário clica → vê menu dropdown com todos os produtos
3. Usuário seleciona → vê embed do produto com preço e estoque
4. Usuário clica "Comprar" → bot envia o item via DM e loga a compra

---

## 📁 Arquivos

- `config.js` — todas as configurações
- `index.js` — código principal (não precisa mexer)
- `stock.json` — estoque salvo automaticamente (gerado ao rodar)
- `package.json` — dependências
