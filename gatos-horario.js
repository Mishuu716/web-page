/* ====== GATOS DEL HORARIO ======
   Pone un dibujo de tu gato arriba de cada tarjeta del horario.
   Guarda los dibujos en la carpeta "imagenes", en PNG con fondo transparente:

   - gato-durmiendo.png  -> se usa en los días "Sin directo"
   - gato-lunes.png, gato-martes.png, gato-miercoles.png, gato-jueves.png,
     gato-viernes.png, gato-sabado.png, gato-domingo.png
                         -> uno por día de directo (el que mejor represente ese directo)
   - gato-jugando.png    -> se usa si falta el dibujo de ese día

   Si no existe ninguna imagen, la tarjeta se ve igual que antes (no se rompe nada).
   Si quieres repetir un dibujo en varios días, indícalo aquí sin cambiar nombres de archivo:
   const GATO_POR_DIA = { jueves: "gato-gameplay.png", viernes: "gato-gameplay.png" };
*/
const CARPETA_GATOS = "imagenes/";
const GATO_DURMIENDO = "gato-durmiendo.png";
const GATO_GENERICO = "gato-jugando.png";
const GATO_POR_DIA = {};

const sinTildes = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

document.querySelectorAll("#lista-horario .dia").forEach((tarjeta) => {
  const titulo = tarjeta.querySelector("h3");
  if (!titulo) return;
  const dia = sinTildes(titulo.childNodes[0].textContent);
  const candidatos = tarjeta.classList.contains("descanso")
    ? [GATO_DURMIENDO]
    : [GATO_POR_DIA[dia] || "gato-" + dia + ".png", GATO_GENERICO];

  const img = document.createElement("img");
  img.className = "dia-gato";
  img.alt = "";
  img.decoding = "async";
  let i = 0;
  // Si una imagen no existe, prueba con la siguiente; si no hay ninguna, la quita.
  img.addEventListener("error", () => {
    i++;
    if (i < candidatos.length) img.src = CARPETA_GATOS + candidatos[i];
    else img.remove();
  });
  img.src = CARPETA_GATOS + candidatos[0];
  tarjeta.prepend(img);
});
