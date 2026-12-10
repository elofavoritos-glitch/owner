// Tema natalino (moldura, pisca-pisca, azevinho, laço e neve). Remova este arquivo e natal.css para desligar de vez.
(() => {
  const q = new URLSearchParams(location.search).get("natal");
  const d = new Date(), m = d.getMonth() + 1, dia = d.getDate();
  const epoca = (m === 12) || (m === 1 && dia <= 6);
  if (q === "0" || (!epoca && q !== "1")) return;
  document.body.classList.add("natal");

  const azevinho = `<svg viewBox="0 0 100 100" class="canto CLS"><g>
    <path d="M62 30c8-10 22-12 30-8-6 2-8 8-6 13-6-1-11 2-12 8-4-4-10-5-14-2 2-4 2-8 2-11z" fill="#1E7B45" stroke="#0F5132" stroke-width="2"/>
    <path d="M58 34c-2-13 6-25 14-29-1 6 3 11 8 12-4 4-4 10 0 14-6 0-10 4-11 9-2-3-7-6-11-6z" fill="#249154" stroke="#0F5132" stroke-width="2"/>
    <path d="M60 36c-12-4-26 2-31 9 6-1 10 4 10 9 5-3 11-2 14 3 1-6 6-10 11-10-3-3-4-7-4-11z" fill="#1B6E3F" stroke="#0F5132" stroke-width="2"/>
    <circle cx="60" cy="38" r="6" fill="#C8102E"/><circle cx="68" cy="42" r="5.5" fill="#E0233F"/><circle cx="64" cy="31" r="5" fill="#B30E28"/>
    <circle cx="58" cy="36" r="1.8" fill="#fff" opacity=".7"/><circle cx="66.5" cy="40.5" r="1.5" fill="#fff" opacity=".7"/></g></svg>`;
  const laco = `<svg viewBox="0 0 140 70" class="laco">
    <path d="M70 30C55 8 22 4 14 18c-6 11 6 26 28 22 12-2 22-6 28-10z" fill="#C8102E" stroke="#8E0B20" stroke-width="2.5"/>
    <path d="M70 30c15-22 48-26 56-12 6 11-6 26-28 22-12-2-22-6-28-10z" fill="#C8102E" stroke="#8E0B20" stroke-width="2.5"/>
    <path d="M64 34 48 66l12-4 6 8 4-36zM76 34l16 32-12-4-6 8-4-36z" fill="#B00D26" stroke="#8E0B20" stroke-width="2"/>
    <rect x="61" y="22" width="18" height="18" rx="6" fill="#E0233F" stroke="#8E0B20" stroke-width="2.5"/>
    <path d="M30 18c8-2 18 2 26 8M110 18c-8-2-18 2-26 8" stroke="#F26A7E" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;

  const cores = ["#FF3B3B", "#FFC83D", "#33D17A", "#4DA3FF", "#FF7AD9"];
  const luzes = (cls, n) => `<div class="luzes ${cls}">${Array.from({ length: n }, (_, i) =>
    `<b style="--c:${cores[i % cores.length]};--d:${((i % 4) * .6).toFixed(1)}s"></b>`).join("")}</div>`;

  const moldura = document.createElement("div");
  moldura.className = "moldura";
  moldura.setAttribute("aria-hidden", "true");
  moldura.innerHTML = `<div class="guirlanda"></div><div class="fita"></div>
    ${luzes("top", 46)}${luzes("bot", 46)}${luzes("esq", 22)}${luzes("dir", 22)}
    ${["no", "ne", "so", "se"].map(c => azevinho.replace("CLS", c)).join("")}${laco}`;
  document.body.appendChild(moldura);

  // neve leve (poucos flocos para não pesar na TV)
  const neve = document.createElement("div");
  neve.className = "neve";
  neve.setAttribute("aria-hidden", "true");
  neve.innerHTML = Array.from({ length: 40 }, () => {
    const s = 0.25 + Math.random() * 0.45, dur = 14 + Math.random() * 16;
    return `<i style="left:${(Math.random() * 100).toFixed(1)}vw;width:calc(var(--u)*${s.toFixed(2)});height:calc(var(--u)*${s.toFixed(2)});animation-duration:${dur.toFixed(1)}s;animation-delay:-${(Math.random() * dur).toFixed(1)}s;--dx:${(Math.random() * 10 - 5).toFixed(1)}vw"></i>`;
  }).join("");
  document.body.prepend(neve);

  // mensagem no rodapé
  const r = document.querySelector(".rodape span");
  if (r) r.insertAdjacentHTML("afterend", `<span class="boas-festas"><svg viewBox="0 0 20 24" class="arvore"><path d="M10 1 3 10h4l-5 7h16l-5-7h4z" fill="#1E7B45"/><rect x="8.5" y="17" width="3" height="5" fill="#8B5A2B"/><circle cx="10" cy="2" r="1.6" fill="#FFC83D"/><circle cx="7" cy="9" r="1" fill="#E0233F"/><circle cx="13" cy="13" r="1" fill="#FFC83D"/><circle cx="8" cy="15" r="1" fill="#4DA3FF"/></svg> Boas festas, equipe SVC!</span>`);
})();
