let todosProdutos = [];
let carrinho = [];
let filtrosAtivos = { categoria: "all", precoMax: Infinity };

function carregarProdutos() {
  return fetch("produtos.json")
    .then((res) => {
      if (!res.ok) throw new Error("Falha ao carregar produtos");
      return res.json();
    })
    .then((dados) => {
      todosProdutos = dados;
      return dados;
    });
}

function salvarCarrinho() {
  localStorage.setItem("ecotrend_carrinho", JSON.stringify(carrinho));
}

function recuperarCarrinho() {
  const salvo = localStorage.getItem("ecotrend_carrinho");
  carrinho = salvo ? JSON.parse(salvo) : [];
}

function labelCategoria(cat) {
  const mapa = {
    moda: "Roupas & Acessórios",
    beleza: "Beleza",
    casa: "Casa Sustentável",
    tecnologia: "Tecnologia",
  };
  return mapa[cat] || cat;
}

function obterImagemProduto(cat, imagem) {
  if (imagem) {
    if (imagem.includes(".") || imagem.includes("/")) {
      return `<img src="${imagem}" alt="${labelCategoria(cat)}" />`;
    }
    return `<span class="emoji-produto">${imagem}</span>`;
  }
  return `<span class="emoji-produto">🌿</span>`;
}

function renderizarProdutos(produtos) {
  const grade = document.getElementById("grade-produtos");
  const estadoVazio = document.getElementById("estado-vazio");

  grade.innerHTML = "";

  if (produtos.length === 0) {
    estadoVazio.style.display = "flex";
    return;
  }
  estadoVazio.style.display = "none";

  produtos.forEach((produto, i) => {
    const cartao = document.createElement("article");
    cartao.className = "cartao-produto";
    cartao.style.animationDelay = `${i * 60}ms`;
    cartao.dataset.id = produto.id;

    const noCarrinho = carrinho.find((c) => c.id === produto.id);
    const qtd = noCarrinho ? noCarrinho.qtd : 0;

    const etiqueta = produto.badge
      ? `<div class="etiqueta-produto">${produto.badge}</div>`
      : "";

    cartao.innerHTML = `
      ${etiqueta}
      <div class="imagem-produto">${obterImagemProduto(produto.category, produto.image)}</div>
      <div class="info-produto">
        <span class="categoria-produto">${labelCategoria(produto.category)}</span>
        <h3 class="nome-produto">${produto.name}</h3>
        <p class="descricao-produto">${produto.description}</p>
        <div class="avaliacao-produto">
          ${renderizarEstrelas(produto.rating)}
          <span>(${produto.reviews})</span>
        </div>
        <div class="rodape-produto">
          <span class="preco-produto">R$ ${produto.price.toFixed(2).replace(".", ",")}</span>
          <div class="controles-quantidade">
            ${
              qtd > 0
                ? `<button class="btn-quantidade" onclick="alterarQuantidade(${produto.id}, -1)">−</button>
                   <span class="numero-quantidade">${qtd}</span>
                   <button class="btn-quantidade" onclick="alterarQuantidade(${produto.id}, 1)">+</button>`
                : `<button class="btn-adicionar" onclick="adicionarAoCarrinho(${produto.id})">
                     <span>+ Carrinho</span>
                   </button>`
            }
          </div>
        </div>
      </div>
    `;

    grade.appendChild(cartao);
  });
}

function renderizarEstrelas(nota) {
  const cheias = Math.floor(nota);
  const metade = nota % 1 >= 0.5;
  let estrelas = "";
  for (let i = 0; i < 5; i++) {
    if (i < cheias) estrelas += `<span class="estrela cheia">★</span>`;
    else if (i === cheias && metade)
      estrelas += `<span class="estrela metade">★</span>`;
    else estrelas += `<span class="estrela vazia">★</span>`;
  }
  return estrelas;
}

function obterProdutosFiltrados() {
  return todosProdutos.filter((p) => {
    const catOk =
      filtrosAtivos.categoria === "all" ||
      p.category === filtrosAtivos.categoria;
    return catOk && p.price <= filtrosAtivos.precoMax;
  });
}

function aplicarFiltros() {
  const filtrados = obterProdutosFiltrados();
  renderizarProdutos(filtrados);
  atualizarContagemProdutos(filtrados.length);
}

function atualizarContagemProdutos(total) {
  const el = document.getElementById("contagem-produtos");
  if (el)
    el.textContent = `${total} produto${total !== 1 ? "s" : ""} encontrado${total !== 1 ? "s" : ""}`;
}

document.querySelectorAll(".btn-filtro").forEach((btn) => {
  btn.addEventListener("click", function () {
    document
      .querySelectorAll(".btn-filtro")
      .forEach((b) => b.classList.remove("active"));
    this.classList.add("active");
    filtrosAtivos.categoria = this.dataset.categoria;
    aplicarFiltros();
  });
});

function adicionarAoCarrinho(idProduto) {
  const produto = todosProdutos.find((p) => p.id === idProduto);
  if (!produto) return;

  const existente = carrinho.find((c) => c.id === idProduto);
  if (existente) {
    existente.qtd++;
  } else {
    carrinho.push({ ...produto, qtd: 1 });
  }

  salvarCarrinho();
  renderizarProdutos(obterProdutosFiltrados());
  atualizarPainelCarrinho();
  mostrarFeedback(produto.name);
  animarIconeCarrinho();
}

function alterarQuantidade(idProduto, delta) {
  const item = carrinho.find((c) => c.id === idProduto);
  if (!item) return;

  item.qtd += delta;

  if (item.qtd <= 0) {
    carrinho = carrinho.filter((c) => c.id !== idProduto);
  }

  salvarCarrinho();
  renderizarProdutos(obterProdutosFiltrados());
  atualizarPainelCarrinho();
}

function removerDoCarrinho(idProduto) {
  carrinho = carrinho.filter((c) => c.id !== idProduto);
  salvarCarrinho();
  renderizarProdutos(obterProdutosFiltrados());
  atualizarPainelCarrinho();
}

function limparCarrinho() {
  carrinho = [];
  salvarCarrinho();
  renderizarProdutos(obterProdutosFiltrados());
  atualizarPainelCarrinho();
}

function atualizarPainelCarrinho() {
  const totalItens = carrinho.reduce((soma, c) => soma + c.qtd, 0);
  const totalPreco = carrinho.reduce((soma, c) => soma + c.price * c.qtd, 0);

  const contador = document.getElementById("contador-carrinho");
  contador.textContent = totalItens;
  contador.style.display = totalItens > 0 ? "flex" : "none";

  const listaItens = document.getElementById("itens-carrinho");
  const totalEl = document.getElementById("total-carrinho");
  const vazio = document.getElementById("carrinho-vazio");
  const rodape = document.getElementById("rodape-carrinho");

  listaItens.innerHTML = "";

  if (carrinho.length === 0) {
    vazio.style.display = "flex";
    rodape.style.display = "none";
  } else {
    vazio.style.display = "none";
    rodape.style.display = "block";

    carrinho.forEach((item) => {
      const li = document.createElement("li");
      li.className = "item-carrinho";
      li.innerHTML = `
        <span class="item-imagem">${obterImagemProduto(item.category, item.image)}</span>
        <div class="item-info">
          <span class="item-nome">${item.name}</span>
          <span class="item-preco">R$ ${(item.price * item.qtd).toFixed(2).replace(".", ",")}</span>
        </div>
        <div class="item-quantidade">
          <button onclick="alterarQuantidade(${item.id}, -1)">−</button>
          <span>${item.qtd}</span>
          <button onclick="alterarQuantidade(${item.id}, 1)">+</button>
        </div>
        <button class="item-remover" onclick="removerDoCarrinho(${item.id})" title="Remover">✕</button>
      `;
      listaItens.appendChild(li);
    });
  }

  totalEl.textContent = `R$ ${totalPreco.toFixed(2).replace(".", ",")}`;
}

const painelCarrinho = document.getElementById("painel-carrinho");
const fundoCarrinho = document.getElementById("fundo-carrinho");

document
  .getElementById("btn-carrinho")
  .addEventListener("click", abrirCarrinho);
document
  .getElementById("fechar-carrinho")
  .addEventListener("click", fecharCarrinho);
fundoCarrinho.addEventListener("click", fecharCarrinho);
document
  .getElementById("btn-limpar-carrinho")
  .addEventListener("click", limparCarrinho);

function abrirCarrinho() {
  painelCarrinho.classList.add("aberto");
  fundoCarrinho.classList.add("visivel");
  document.body.style.overflow = "hidden";
}

function fecharCarrinho() {
  painelCarrinho.classList.remove("aberto");
  fundoCarrinho.classList.remove("visivel");
  document.body.style.overflow = "";
}

document.getElementById("btn-finalizar").addEventListener("click", () => {
  if (carrinho.length === 0) return;
  finalizarCompra()
    .then((msg) => mostrarToast(msg, "sucesso"))
    .catch((err) => mostrarToast(err, "erro"));
});

function finalizarCompra() {
  return new Promise((resolve, reject) => {
    if (carrinho.length === 0) {
      reject("Seu carrinho está vazio!");
      return;
    }

    mostrarToast("Processando seu pedido...", "info");

    setTimeout(() => {
      const total = carrinho.reduce((soma, c) => soma + c.price * c.qtd, 0);
      limparCarrinho();
      fecharCarrinho();
      resolve(
        `Pedido confirmado! Total: R$ ${total.toFixed(2).replace(".", ",")}. Obrigado por comprar de forma sustentável!`,
      );
    }, 1800);
  });
}

function mostrarFeedback(nomeProduto) {
  mostrarToast(`"${nomeProduto}" adicionado ao carrinho`, "sucesso");
}

function animarIconeCarrinho() {
  const icone = document.getElementById("btn-carrinho");
  icone.classList.add("quicar");
  setTimeout(() => icone.classList.remove("quicar"), 400);
}

function mostrarToast(mensagem, tipo = "info") {
  const container = document.getElementById("area-toast");
  const toast = document.createElement("div");
  toast.className = `toast ${tipo}`;
  toast.textContent = mensagem;
  container.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add("visivel"));

  setTimeout(() => {
    toast.classList.remove("visivel");
    toast.addEventListener("transitionend", () => toast.remove());
  }, 3500);
}

const campoBusca = document.getElementById("campo-busca");
if (campoBusca) {
  campoBusca.addEventListener("input", function () {
    const termo = this.value.toLowerCase().trim();
    const base = obterProdutosFiltrados();
    const resultados = termo
      ? base.filter(
          (p) =>
            p.name.toLowerCase().includes(termo) ||
            p.description.toLowerCase().includes(termo) ||
            labelCategoria(p.category).toLowerCase().includes(termo),
        )
      : base;

    renderizarProdutos(resultados);
    atualizarContagemProdutos(resultados.length);
  });
}

async function inicializar() {
  recuperarCarrinho();

  try {
    await carregarProdutos();
    renderizarProdutos(todosProdutos);
    atualizarContagemProdutos(todosProdutos.length);
    atualizarPainelCarrinho();
    mostrarToast("Produtos carregados com sucesso");
  } catch (err) {
    console.error(err);
    mostrarToast(
      "Erro ao carregar produtos. Tente recarregar a página.",
      "erro",
    );
  }
}

inicializar();
