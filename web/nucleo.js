(function (raiz) {
  var ENVIO_LIMA = 1000;
  var ENVIO_PROVINCIAS = 1800;
  var GRATIS_DESDE = 25000;
  var AHORA = [2026, 12];
  var DEPARTAMENTOS = ["Amazonas", "Áncash", "Apurímac", "Arequipa", "Ayacucho", "Cajamarca", "Callao", "Cusco",
    "Huancavelica", "Huánuco", "Ica", "Junín", "La Libertad", "Lambayeque", "Lima", "Loreto",
    "Madre de Dios", "Moquegua", "Pasco", "Piura", "Puno", "San Martín", "Tacna", "Tumbes", "Ucayali"];
  var SIN_COBERTURA = ["Loreto", "Madre de Dios", "Ucayali"];
  var RECHAZADAS = {
    "4000000000000002": "Fondos insuficientes. Prueba con otra tarjeta.",
    "4000000000000119": "El banco no autorizó la operación. Llama a tu banco o usa otra tarjeta."
  };

  function precioFinal(p) { return p.oferta || p.precio; }

  function formatear(c) {
    c = Math.trunc(c);
    var soles = Math.floor(c / 100);
    var cent = c % 100;
    return "S/ " + String(soles).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + "," + (cent < 10 ? "0" : "") + cent;
  }

  function indice(catalogo) {
    var o = {};
    catalogo.forEach(function (p) { o[p.id] = p; });
    return o;
  }

  function subtotal(lineas, catalogo) {
    var ix = indice(catalogo);
    return lineas.reduce(function (s, l) { return s + precioFinal(ix[l.id]) * l.cant; }, 0);
  }

  function costoEnvio(depto, sub) {
    if (sub >= GRATIS_DESDE) return 0;
    return depto === "Lima" || depto === "Callao" ? ENVIO_LIMA : ENVIO_PROVINCIAS;
  }

  function resumen(lineas, catalogo, depto) {
    var sub = subtotal(lineas, catalogo);
    var envio = lineas.length ? costoEnvio(depto || "Lima", sub) : 0;
    return { subtotal: sub, envio: envio, total: sub + envio, faltan: lineas.length ? Math.max(0, GRATIS_DESDE - sub) : 0 };
  }

  function disponible(p, talla, extra) {
    var k = p.id + "|" + talla;
    if (extra && Object.prototype.hasOwnProperty.call(extra, k)) return extra[k];
    return p.stock[talla];
  }

  function stockTotal(p, extra) {
    return Object.keys(p.stock).reduce(function (s, t) { return s + disponible(p, t, extra); }, 0);
  }

  function filtrar(catalogo, f) {
    var salida = catalogo.filter(function (p) {
      if (f.categoria && p.categoria !== f.categoria) return false;
      if (f.talla && !(Object.prototype.hasOwnProperty.call(p.stock, f.talla) && p.stock[f.talla] > 0)) return false;
      if (f.color && !p.colores.some(function (c) { return c.nombre === f.color; })) return false;
      var precio = precioFinal(p);
      if (f.min != null && precio < f.min) return false;
      if (f.max != null && precio > f.max) return false;
      if (f.oferta && !p.oferta) return false;
      return true;
    });
    var orden = f.orden || "relevancia";
    if (orden === "precio-asc") salida.sort(function (a, b) { return precioFinal(a) - precioFinal(b) || (a.id < b.id ? -1 : 1); });
    else if (orden === "precio-desc") salida.sort(function (a, b) { return precioFinal(b) - precioFinal(a) || (a.id < b.id ? -1 : 1); });
    else if (orden === "novedades") salida.sort(function (a, b) { return a.id < b.id ? 1 : -1; });
    return salida.map(function (p) { return p.id; });
  }

  function luhn(numero) {
    var suma = 0;
    var d = numero.split("").reverse();
    for (var i = 0; i < d.length; i++) {
      var n = parseInt(d[i], 10);
      if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
      suma += n;
    }
    return suma % 10 === 0;
  }

  function digitos(t) { return String(t).replace(/\D/g, ""); }

  function validar(campo, valor) {
    var v = String(valor).trim();
    if (campo === "nombre") {
      if (v.split(/\s+/).filter(Boolean).length < 2 || v.length < 5) return "Escribe tu nombre y apellido, por ejemplo Lucía Paredes.";
    } else if (campo === "correo") {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v)) return "Revisa el correo: falta algo, por ejemplo nombre@correo.com.";
    } else if (campo === "telefono") {
      var d = digitos(v);
      if (d.length !== 9 || d.charAt(0) !== "9") return "El celular tiene 9 dígitos y empieza con 9.";
    } else if (campo === "dni") {
      if (!/^\d{8}$/.test(v)) return "El DNI tiene 8 dígitos, sin espacios.";
    } else if (campo === "direccion") {
      if (v.length < 8) return "Escribe la dirección completa: calle, número y referencia.";
    } else if (campo === "departamento") {
      if (DEPARTAMENTOS.indexOf(v) < 0) return "Elige un departamento de la lista.";
      if (SIN_COBERTURA.indexOf(v) >= 0) return "Todavía no llegamos a " + v + ". Elige otro destino o recoge en tienda.";
    } else if (campo === "distrito") {
      if (v.length < 3) return "Escribe el distrito.";
    } else if (campo === "tarjeta") {
      var t = digitos(v);
      if (t.length < 13 || t.length > 19 || !luhn(t)) return "El número de tarjeta no es válido. Revisa los dígitos.";
    } else if (campo === "vence") {
      var m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(v);
      if (!m || parseInt(m[1], 10) < 1 || parseInt(m[1], 10) > 12) return "Escribe el vencimiento como MM/AA, por ejemplo 08/29.";
      var anio = 2000 + parseInt(m[2], 10);
      var mes = parseInt(m[1], 10);
      if (anio < AHORA[0] || (anio === AHORA[0] && mes < AHORA[1])) return "La tarjeta está vencida.";
    } else if (campo === "cvv") {
      if (!/^\d{3}$/.test(v)) return "El código de seguridad tiene 3 dígitos.";
    }
    return "";
  }

  function pagar(numero) {
    var d = digitos(numero);
    if (Object.prototype.hasOwnProperty.call(RECHAZADAS, d)) return { ok: false, motivo: RECHAZADAS[d] };
    return { ok: true, motivo: "" };
  }

  function agregar(lineas, p, talla, color, cant, extra) {
    var existente = null;
    lineas.forEach(function (l) { if (l.id === p.id && l.talla === talla && l.color === color) existente = l; });
    var ya = existente ? existente.cant : 0;
    var tope = disponible(p, talla, extra);
    if (tope <= 0) return { ok: false, motivo: "agotado", lineas: lineas };
    var nueva = Math.min(ya + cant, tope);
    var nuevas = lineas.filter(function (l) { return l !== existente; }).map(function (l) { return Object.assign({}, l); });
    nuevas.push({ id: p.id, talla: talla, color: color, cant: nueva });
    return { ok: nueva === ya + cant, motivo: nueva === ya + cant ? "" : "tope", lineas: nuevas };
  }

  raiz.Telar = {
    ENVIO_LIMA: ENVIO_LIMA, ENVIO_PROVINCIAS: ENVIO_PROVINCIAS, GRATIS_DESDE: GRATIS_DESDE,
    DEPARTAMENTOS: DEPARTAMENTOS, SIN_COBERTURA: SIN_COBERTURA,
    precioFinal: precioFinal, formatear: formatear, subtotal: subtotal, costoEnvio: costoEnvio, resumen: resumen,
    disponible: disponible, stockTotal: stockTotal, filtrar: filtrar, validar: validar, pagar: pagar,
    agregar: agregar, indice: indice, digitos: digitos
  };
  if (typeof module !== "undefined" && module.exports) module.exports = raiz.Telar;
})(typeof globalThis !== "undefined" ? globalThis : this);
