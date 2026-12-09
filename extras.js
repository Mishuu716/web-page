/* ====== EXTRAS: edita aquí tu información ====== */

/* --- INDICADOR "EN VIVO" (punto verde parpadeante) ---
   Solo aparece cuando estás transmitiendo. Por plataforma:
   - auto: true  -> la página consulta sola si estás en directo (solo Twitch; usa el servicio gratuito decapi.me).
   - manual: true -> fuerza el aviso. Cámbialo a true al empezar el directo y a false al terminar.
   Kick y TikTok no permiten consultarse desde una página web sin servidor, así que en esas dos se usa solo el
   modo manual: cámbialo a true al empezar el directo y a false al terminar. */
const VIVO = {
  twitch: { canal: "mishuu716", url: "https://www.twitch.tv/mishuu716", auto: true, manual: false },
  kick:   { canal: "mishuu716", url: "https://kick.com/mishuu716", manual: false },
  tiktok: { canal: "mishu.716", url: "https://www.tiktok.com/@mishu.716/live", manual: false }
};

/* --- VIDEO DESTACADO ---
   Cada elemento de la lista es una pestaña. Las que dejes con "id" vacío no se muestran.
   - "youtube-ultimo": se actualiza solo con tu último video. Necesita YOUTUBE_CANAL_ID (empieza con "UC").
   - "youtube":     un video específico. id = lo que va después de v= en el enlace.
   - "twitch-clip": id = el nombre del clip (clips.twitch.tv/NOMBRE-DEL-CLIP).
   - "tiktok":      id = el número largo del video (tiktok.com/@usuario/video/NUMERO). */
const YOUTUBE_CANAL_ID = "UCLy4BtfnWmMVVOkiBbl7wvg"; // ID de tu canal (empieza con "UC")
const VIDEOS = [
  { etiqueta: "Último video", tipo: "youtube-ultimo" },
  { etiqueta: "Mejor video", tipo: "youtube", id: "" },
  { etiqueta: "Clip de Twitch", tipo: "twitch-clip", id: "" },
  { etiqueta: "Clip de TikTok", tipo: "tiktok", id: "" }
];

/* --- META DE SUSCRIPTORES DE YOUTUBE ---
   La barra sube con cada suscriptor. Hay dos formas de actualizarla:
   1) A mano: cambia "actual" por tu número de suscriptores.
   2) Automática (opcional): pon una clave de la API de YouTube en YOUTUBE_API_KEY y la página consulta tus
      suscriptores sola cada 10 minutos (usa tu usuario de "usuario", o YOUTUBE_CANAL_ID si lo rellenaste arriba).
      Cómo conseguir la clave: console.cloud.google.com > nuevo proyecto > activar "YouTube Data API v3" >
      Credenciales > Crear clave de API. Restríngela a tu dirección web (restricción de HTTP referrers) para que
      nadie más pueda usarla. Ojo: YouTube redondea los suscriptores a 3 cifras significativas cuando pasan de 1.000.
   Si la consulta falla (sin conexión, límite de la API...), se queda el número de "actual". */
const YOUTUBE_API_KEY = "AIzaSyDm2fDH1gk7WchEmB5IiNG488wmImPx9A8";
const META = {
  titulo: "Meta: 1.000 suscriptores",
  nombre: "IMishuu716YT",                            // nombre de tu canal
  usuario: "@mishu716",                             // tu @ de YouTube
  canalUrl: "https://www.youtube.com/@mishu716",    // enlace de tu canal (el botón "Suscribirme")
  avatar: "imagenes/youtube.jpg",                   // foto de tu canal (guardada en la carpeta "imagenes")
  actual: 99,                                       // tus suscriptores ahora mismo (se usa si la consulta automática falla)
  objetivo: 1000                                    // la meta
};

/* --- MURO DE COMUNIDAD ---
   Los mensajes se añaden a mano. Pon primero los más recientes; solo se muestran los primeros MAX_MENSAJES.
   Pide permiso antes de publicar el nombre o el mensaje de alguien. Copia esta línea dentro de la lista
   (sin las barras //) y cambia los datos:
   // { nombre: "Nombre o nick", mensaje: "Su mensaje" },
*/
const MAX_MENSAJES = 12;
const MURO = [
];

/* ====== LÓGICA (no necesitas tocar de aquí para abajo) ====== */
(function () {
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const enc = encodeURIComponent;
  const host = location.hostname || "localhost"; // Twitch exige saber en qué dominio se incrusta

  /* ---- Indicador "En vivo" ---- */

  // Ilumina en el horario (solo en la tarjeta de HOY) las plataformas en las que estás en directo
  function iluminarHorario(estado) {
    document.querySelectorAll("#lista-horario .plataforma").forEach((bloque) => {
      if (!bloque.querySelector(".plat")) {   // la primera vez separa "Twitch, TikTok, Kick" en una línea por plataforma
        const nombres = bloque.innerHTML.split(/<br\s*\/?>|,/i).map((n) => n.replace(/<[^>]*>/g, "").trim()).filter(Boolean);
        bloque.innerHTML = nombres.map((n) => `<span class="plat" data-plat="${esc(n.toLowerCase())}">${esc(n)}</span>`).join("");
      }
      const esHoy = !!bloque.closest(".es-hoy");
      bloque.querySelectorAll(".plat").forEach((s) => s.classList.toggle("en-directo", esHoy && !!estado[s.dataset.plat]));
    });
  }

  function pintarIndicador(twitch, kick, tiktok) {
    const plataformas = [];
    if (twitch) plataformas.push("Twitch");
    if (kick) plataformas.push("Kick");
    if (tiktok) plataformas.push("TikTok");
    // "Twitch", "Twitch y Kick", "Twitch, Kick y TikTok"
    const lista = plataformas.length > 1
      ? plataformas.slice(0, -1).join(", ") + " y " + plataformas[plataformas.length - 1]
      : plataformas.join("");
    // El enlace lleva a la primera plataforma en la que estés en directo
    const url = twitch ? VIVO.twitch.url : kick ? VIVO.kick.url : VIVO.tiktok.url;
    document.querySelectorAll(".js-vivo").forEach((a) => {
      a.hidden = plataformas.length === 0;
      a.href = url;
    });
    document.querySelectorAll(".js-vivo-texto").forEach((t) => { t.textContent = "En vivo en " + lista; });
    iluminarHorario({ twitch, kick, tiktok });
  }

  async function twitchEnVivo() {
    if (!VIVO.twitch.auto) return VIVO.twitch.manual;
    try {
      const r = await fetch("https://decapi.me/twitch/uptime/" + enc(VIVO.twitch.canal), { cache: "no-store" });
      const txt = (await r.text()).toLowerCase();
      if (txt.includes("offline")) return VIVO.twitch.manual; // el manual permite forzar el aviso
      if (/(second|minute|hour|segundo|minuto|hora)/.test(txt)) return true;
    } catch (e) { /* sin conexión con el servicio: se usa el manual */ }
    return VIVO.twitch.manual;
  }

  async function revisarVivo() { pintarIndicador(await twitchEnVivo(), VIVO.kick.manual, VIVO.tiktok.manual); }
  pintarIndicador(VIVO.twitch.manual, VIVO.kick.manual, VIVO.tiktok.manual); // estado inicial inmediato
  revisarVivo();
  if (VIVO.twitch.auto) setInterval(revisarVivo, 120000); // revisa cada 2 minutos

  /* ---- Video incrustado con pestañas ---- */
  function datosVideo(v) {
    if (v.tipo === "youtube-ultimo" && /^UC[\w-]{22}$/.test(YOUTUBE_CANAL_ID))
      return { src: "https://www.youtube-nocookie.com/embed/videoseries?list=UU" + YOUTUBE_CANAL_ID.slice(2) };
    if (v.tipo === "youtube" && v.id)
      return { src: "https://www.youtube-nocookie.com/embed/" + enc(v.id) };
    if (v.tipo === "twitch-clip" && v.id)
      return { src: "https://clips.twitch.tv/embed?clip=" + enc(v.id) + "&parent=" + enc(host) + "&autoplay=false" };
    if (v.tipo === "tiktok" && v.id)
      return { src: "https://www.tiktok.com/embed/v2/" + enc(v.id), vertical: true };
    return null;
  }

  const disponibles = VIDEOS.map((v) => ({ v, d: datosVideo(v) })).filter((x) => x.d);
  const caja = document.getElementById("video-caja");
  const pestanas = document.getElementById("video-pestanas");

  function mostrarVideo(i) {
    const { v, d } = disponibles[i];
    caja.classList.toggle("vertical", !!d.vertical);
    caja.innerHTML = `<iframe src="${d.src}" title="${esc(v.etiqueta)}" loading="lazy" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    pestanas.querySelectorAll(".pestana").forEach((b, n) => b.setAttribute("aria-pressed", n === i));
  }

  if (disponibles.length === 0) {
    caja.innerHTML = '<div class="video-vacio"><strong>Próximamente</strong><p>Aquí aparecerá mi último video o mi mejor clip.</p></div>';
  } else {
    if (disponibles.length > 1) {
      pestanas.innerHTML = disponibles.map((x, i) => `<button type="button" class="pestana" aria-pressed="false" data-i="${i}">${esc(x.v.etiqueta)}</button>`).join("");
      pestanas.addEventListener("click", (e) => {
        const b = e.target.closest(".pestana");
        if (b) mostrarVideo(Number(b.dataset.i));
      });
    }
    mostrarVideo(0);
  }

  /* ---- Meta de suscriptores de YouTube ---- */
  (function () {
    const cont = document.getElementById("meta-caja");
    if (!cont) return;
    const fmt = (n) => Number(n).toLocaleString("es");
    cont.innerHTML = `<article class="meta-yt">
      <div class="yt-cabeza">
        <div class="yt-avatar" data-inicial="${esc(META.nombre.charAt(0))}"><img src="${esc(META.avatar)}" alt="" onerror="this.remove()"></div>
        <div class="yt-datos"><h3>${esc(META.nombre)}</h3><p class="yt-sub">${esc(META.usuario)} · <span id="yt-cuenta"></span> suscriptores</p></div>
        <a class="yt-boton" href="${esc(META.canalUrl)}?sub_confirmation=1" target="_blank" rel="noopener">Suscribirme</a>
      </div>
      <div class="yt-titulo"><strong>${esc(META.titulo)}</strong><span class="yt-cifras" id="yt-cifras"></span></div>
      <div class="yt-barra" id="yt-barra" role="progressbar" aria-label="${esc(META.titulo)}" aria-valuemin="0" aria-valuemax="${META.objetivo}"><div class="yt-relleno" id="yt-relleno"><span class="yt-punto"></span></div></div>
      <p class="yt-resto" id="yt-resto"></p>
    </article>`;

    function pintar(actual) {
      const pct = META.objetivo > 0 ? Math.max(0, Math.min(100, (actual / META.objetivo) * 100)) : 0;
      document.getElementById("yt-cuenta").textContent = fmt(actual);
      document.getElementById("yt-cifras").textContent = fmt(actual) + " / " + fmt(META.objetivo);
      document.getElementById("yt-barra").setAttribute("aria-valuenow", actual);
      document.getElementById("yt-resto").textContent = actual >= META.objetivo
        ? "¡Meta cumplida! 🎉 Gracias a todos por suscribirse."
        : "Faltan " + fmt(META.objetivo - actual) + " suscriptores para la meta (" + pct.toLocaleString("es", { maximumFractionDigits: 1 }) + "%).";
      document.getElementById("yt-relleno").style.width = pct + "%";
    }
    pintar(0);   // arranca en cero y sube hasta el número real (animación de la barra)
    requestAnimationFrame(() => requestAnimationFrame(() => pintar(META.actual)));

    // Consulta automática (opcional): solo si hay clave de la API.
    // Para ver qué pasa si no funciona, abre tu página con  ?depurar  al final de la dirección (aparece un diagnóstico).
    const depurar = /[?&]depurar\b/.test(location.search);
    function aviso(texto) {
      console.warn("[Meta de YouTube] " + texto);
      if (!depurar) return;
      let d = document.getElementById("yt-depurar");
      if (!d) { d = document.createElement("p"); d.id = "yt-depurar"; d.className = "yt-depurar"; cont.querySelector(".meta-yt").appendChild(d); }
      d.textContent = "Diagnóstico: " + texto + " (clave en uso: " + (YOUTUBE_API_KEY ? YOUTUBE_API_KEY.slice(0, 10) + "…" + YOUTUBE_API_KEY.slice(-4) : "ninguna") + ")";
    }
    async function consultarYoutube() {
      if (!YOUTUBE_API_KEY) { aviso("falta YOUTUBE_API_KEY."); return; }
      const filtros = [];
      if (/^UC[\w-]{22}$/.test(YOUTUBE_CANAL_ID)) filtros.push("id=" + enc(YOUTUBE_CANAL_ID));
      filtros.push("forHandle=" + enc(META.usuario));
      for (const filtro of filtros) {
        try {
          const r = await fetch("https://www.googleapis.com/youtube/v3/channels?part=statistics&" + filtro + "&key=" + enc(YOUTUBE_API_KEY));
          const datos = await r.json().catch(() => ({}));
          if (!r.ok) {
            const e = datos.error || {};
            const razon = (e.errors && e.errors[0] && e.errors[0].reason) || (e.details && e.details[0] && e.details[0].reason) || e.status || "";
            aviso("YouTube respondió " + r.status + ": " + (e.message || "error desconocido") + (razon ? " [" + razon + "]" : ""));
            continue;
          }
          const canal = datos.items && datos.items[0];
          if (!canal) { aviso("YouTube no encontró el canal con " + filtro.split("=")[0] + "."); continue; }
          if (canal.statistics.hiddenSubscriberCount) { aviso("tu canal tiene OCULTO el número de suscriptores; YouTube no lo entrega por la API."); return; }
          pintar(Number(canal.statistics.subscriberCount));
          aviso("todo bien: leí " + canal.statistics.subscriberCount + " suscriptores con " + filtro.split("=")[0] + ".");
          return;
        } catch (e) { aviso("no se pudo conectar con YouTube (" + e.message + ")."); }
      }
    }
    if (YOUTUBE_API_KEY) { consultarYoutube(); setInterval(consultarYoutube, 600000); }   // cada 10 minutos
    else if (depurar) aviso("falta YOUTUBE_API_KEY.");
  })();

  /* ---- Muro de comunidad ---- */
  const mensajes = MURO.slice(0, MAX_MENSAJES);
  const listaMuro = document.getElementById("muro-lista");
  if (listaMuro) {
    // Sin mensajes no se muestra nada; en cuanto añadas alguno a MURO, aparece solo.
    if (mensajes.length) listaMuro.innerHTML = mensajes.map((m) => `<li><p>${esc(m.mensaje)}</p><strong>${esc(m.nombre)}</strong></li>`).join("");
    else listaMuro.remove();
  }
})();
