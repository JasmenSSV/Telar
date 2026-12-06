(function () {
  var T = window.Telar;
  var main = document.getElementById("contenido");
  var aviso = document.getElementById("aviso");
  var D = null;
  var CATS = ["Jeans", "Polos", "Vestidos", "Casacas", "Accesorios"];
  var VISTAS = ["Frente", "Espalda", "Detalle"];
  var GUIA = {
    Jeans: { cab: ["Talla", "Cintura (cm)", "Cadera (cm)"], filas: [["26", "64", "90"], ["28", "68", "94"], ["30", "72", "98"], ["32", "76", "102"], ["34", "80", "106"]] },
    ropa: { cab: ["Talla", "Pecho (cm)", "Largo (cm)"], filas: [["S", "88", "64"], ["M", "94", "66"], ["L", "100", "68"], ["XL", "106", "70"]] }
  };
  var FLUJO = ["Pendiente de pago", "En preparación", "Enviado", "Entregado"];
  var GLIFO = { "Pendiente de pago": "○", "En preparación": "◐", "Enviado": "▶", "Entregado": "●", "Cancelado": "✕" };
  var CAMPOS_PASO = { 1: ["nombre", "correo", "telefono", "dni"], 2: ["direccion", "departamento", "distrito"], 3: ["tarjeta", "vence", "cvv"] };

  var memoria = {};
  function leer(k, def) {
    try { var v = localStorage.getItem(k); return v == null ? def : JSON.parse(v); } catch (e) { return k in memoria ? memoria[k] : def; }
  }
  function guardar(k, v) {
    memoria[k] = v;
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return; }
  }

  var est = {
    carrito: [], extra: {}, nuevos: [], estados: {},
    filtro: { orden: "relevancia" }, hoja: false,
    sel: { talla: "", color: "", cant: 1, vista: 0, error: "" },
    paso: 1, vals: {}, errs: {}, pago: null, procesando: false,
    off: false, admin: "productos", estadoAdmin: "En preparación", guardado: ""
  };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function anunciar(t) { aviso.textContent = ""; setTimeout(function () { aviso.textContent = t; }, 30); }
  function $(id) { return D.catalogo.filter(function (p) { return p.id === id; })[0]; }
  function porSlug(s) { return D.catalogo.filter(function (p) { return p.slug === s; })[0]; }
  function disp(p, t) { return T.disponible(p, t, est.extra); }
  function total(p) { return T.stockTotal(p, est.extra); }
  function dinero(c) { return T.formatear(c); }

  function tinta(hex) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? "#0E0F10" : "#FFFFFF";
  }
  function foto(hex, texto, clase, estilo) {
    return '<div class="foto ' + (clase || "") + '" style="background:' + hex + ";color:" + tinta(hex) + ";" + (estilo || "") + '" role="img" aria-label="' + esc(texto) + '">' +
      '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="0" x2="100" y2="100" stroke="currentColor" stroke-width=".4" vector-effect="non-scaling-stroke"/><line x1="100" y1="0" x2="0" y2="100" stroke="currentColor" stroke-width=".4" vector-effect="non-scaling-stroke"/></svg>' +
      "<span>" + esc(texto) + "</span></div>";
  }
  function fotoProducto(p, color, vista) {
    var c = p.colores.filter(function (x) { return x.nombre === color; })[0] || p.colores[0];
    return foto(c.hex, "Foto: " + p.nombre.toLowerCase() + ", " + c.nombre + ", vista " + VISTAS[vista || 0].toLowerCase(), "");
  }
  function precioHtml(p) {
    return p.oferta ? '<span class="precio"><span class="of">' + dinero(p.oferta) + "</span><s>" + dinero(p.precio) + "</s></span>" : '<span class="precio">' + dinero(p.precio) + "</span>";
  }
  function etiqueta(p) {
    var t = total(p);
    if (t === 0) return '<span class="etq rojo">Agotado</span>';
    if (t <= 6) return '<span class="etq">Poco stock</span>';
    return "";
  }

  function tarjeta(p, i) {
    var clase = i % 7 === 0 ? "ancha" : i % 3 === 1 ? "alta" : "";
    var puntos = p.colores.map(function (c) { return '<i class="pto" style="background:' + c.hex + '" title="' + esc(c.nombre) + '"></i>'; }).join("");
    return '<a class="card ' + clase + '" href="#producto/' + p.slug + '">' + fotoProducto(p, p.colores[0].nombre, 0) +
      "<h3>" + esc(p.nombre) + '</h3><div>' + precioHtml(p) + etiqueta(p) + '</div><div class="puntos" aria-label="Colores: ' + p.colores.map(function (c) { return c.nombre; }).join(", ") + '">' + puntos + "</div></a>";
  }

  function pintarPortada() {
    var h = '<section class="hero">' + foto("#2F3F63", "Foto: colección índigo, modelo de pie con casaca y jean de denim", "", "") +
      '<div class="wrap hero-tx"><span class="k" style="color:#fff">Colección Índigo · Diciembre 2026</span><h1>Todo lo que combina con el índigo</h1><p>Seis jeans, cuatro casacas y los básicos que los acompañan.</p><a class="btn" href="#catalogo" data-cat="color:índigo">Ver la colección</a></div></section><div class="wrap">';
    h += '<div class="cats">';
    CATS.forEach(function (c, i) {
      var n = D.catalogo.filter(function (p) { return p.categoria === c; });
      var color = n[0].colores[0].hex;
      h += '<a class="cat cat-' + (i + 1) + '" href="#catalogo" data-cat="cat:' + c + '">' + foto(color, "Foto: categoría " + c.toLowerCase(), "") + '<div class="cat-tx" style="color:' + tinta(color) + '"><b>' + c + "</b>" + n.length + " productos</div></a>";
    });
    h += "</div>";
    h += '<div class="envio"><span>Envío S/ 10 en Lima</span><span>S/ 18 a provincias</span><span>Gratis desde S/ 250</span></div></div>';
    main.innerHTML = h;
  }

  function filtrosHtml(n) {
    var f = est.filtro;
    var tallas = [];
    D.catalogo.forEach(function (p) { Object.keys(p.stock).forEach(function (t) { if (tallas.indexOf(t) < 0) tallas.push(t); }); });
    var colores = [];
    D.catalogo.forEach(function (p) { p.colores.forEach(function (c) { if (!colores.some(function (x) { return x.nombre === c.nombre; })) colores.push(c); }); });
    function chips(lista, clave, vacio) {
      return '<div class="chips">' + lista.map(function (x) {
        var v = x.nombre || x;
        return '<button type="button" class="chip" data-f="' + clave + '" data-v="' + esc(v) + '" aria-pressed="' + (f[clave] === v) + '">' + (x.hex ? '<i class="pto" style="background:' + x.hex + '"></i>' : "") + esc(v) + "</button>";
      }).join("") + "</div>";
    }
    return '<div class="filtros' + (est.hoja ? " abierta" : "") + '" id="filtros" role="' + (est.hoja ? "dialog" : "group") + '" aria-label="Filtros"' + (est.hoja ? ' aria-modal="true"' : "") + ">" +
      (est.hoja ? '<div style="display:flex;justify-content:space-between;align-items:center"><h2 style="font-size:32px">Filtros</h2><button type="button" class="btn s mini" data-accion="cerrar-hoja">Cerrar</button></div>' : "") +
      '<fieldset class="fg"><legend>Categoría</legend>' + chips(CATS, "categoria") + "</fieldset>" +
      '<fieldset class="fg"><legend>Talla</legend>' + chips(tallas, "talla") + "</fieldset>" +
      '<fieldset class="fg"><legend>Color</legend>' + chips(colores, "color") + "</fieldset>" +
      '<fieldset class="fg"><legend>Precio (S/)</legend><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label class="k" for="pmin">Desde</label><input id="pmin" class="inp" data-p="min" inputmode="numeric" value="' + (f.min != null ? f.min / 100 : "") + '"></div><div><label class="k" for="pmax">Hasta</label><input id="pmax" class="inp" data-p="max" inputmode="numeric" value="' + (f.max != null ? f.max / 100 : "") + '"></div></div></fieldset>' +
      '<label style="display:flex;gap:10px;align-items:center;min-height:44px"><input type="checkbox" data-oferta ' + (f.oferta ? "checked" : "") + ' style="width:22px;height:22px"> Solo en oferta</label>' +
      '<div><label class="k" for="orden">Ordenar por</label><select id="orden" class="inp" data-orden>' + [["relevancia", "Relevancia"], ["precio-asc", "Precio: menor a mayor"], ["precio-desc", "Precio: mayor a menor"], ["novedades", "Novedades"]].map(function (o) {
        return '<option value="' + o[0] + '"' + (f.orden === o[0] ? " selected" : "") + ">" + o[1] + "</option>";
      }).join("") + "</select></div>" +
      '<div class="acc"><button type="button" class="btn s mini" data-accion="limpiar">Limpiar filtros</button>' + (est.hoja ? '<button type="button" class="btn mini" data-accion="cerrar-hoja">Ver ' + n + " productos</button>" : "") + "</div></div>";
  }

  function nFiltros() {
    var f = est.filtro;
    return ["categoria", "talla", "color", "oferta"].filter(function (k) { return f[k]; }).length + (f.min != null ? 1 : 0) + (f.max != null ? 1 : 0);
  }

  function pintarCatalogo() {
    var ids = T.filtrar(D.catalogo, Object.assign({}, est.filtro));
    var lista = ids.map($);
    var h = '<div class="wrap"><div class="bar"><div><span class="k">Telar · 24 productos</span><h1>Catálogo</h1></div><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span id="cuenta" class="k" role="status">' + lista.length + " " + (lista.length === 1 ? "resultado" : "resultados") + '</span><button type="button" class="btn s mini hoja-bt" data-accion="abrir-hoja" aria-haspopup="dialog">Filtros' + (nFiltros() ? " (" + nFiltros() + ")" : "") + "</button></div></div>";
    h += '<div class="cat-lay">' + filtrosHtml(lista.length) + (est.hoja ? '<div class="fondo" data-accion="cerrar-hoja"></div>' : "") + "<div>";
    if (!lista.length) h += '<div class="vacio"><h2>Nada con estos filtros</h2><p>Prueba con otra talla o quita algún filtro.</p><button type="button" class="btn" data-accion="limpiar">Quitar los filtros</button></div>';
    else h += '<div class="grid">' + lista.map(tarjeta).join("") + "</div>";
    h += "</div></div></div>";
    main.innerHTML = h;
  }

  function guiaHtml(p) {
    if (p.categoria === "Accesorios") return "";
    var g = p.categoria === "Jeans" ? GUIA.Jeans : GUIA.ropa;
    return '<details class="guia"><summary>Guía de tallas</summary><div class="tw"><table class="tb"><thead><tr>' + g.cab.map(function (c) { return "<th>" + c + "</th>"; }).join("") + "</tr></thead><tbody>" +
      g.filas.map(function (f) { return "<tr>" + f.map(function (x) { return "<td>" + x + "</td>"; }).join("") + "</tr>"; }).join("") + '</tbody></table></div><p class="k" style="margin-top:8px">Medidas del cuerpo, en centímetros. Si dudas entre dos tallas, elige la mayor.</p></details>';
  }

  function pintarProducto(slug) {
    var p = porSlug(slug);
    if (!p) { main.innerHTML = '<div class="wrap"><h1>No existe</h1><p class="lead"><a href="#catalogo">Volver al catálogo</a></p></div>'; return; }
    var s = est.sel;
    if (s.id !== p.id) { est.sel = s = { id: p.id, talla: "", color: p.colores[0].nombre, cant: 1, vista: 0, error: "" }; }
    var agotado = total(p) === 0;
    var h = '<div class="wrap"><p class="k" style="margin-top:20px"><a href="#catalogo">Catálogo</a> / ' + esc(p.categoria) + '</p><div class="prod"><div class="gal">' + fotoProducto(p, s.color, s.vista) + '<div class="mini-g">' +
      VISTAS.map(function (v, i) { return '<button type="button" data-vista="' + i + '" aria-pressed="' + (s.vista === i) + '" aria-label="Vista ' + v.toLowerCase() + '">' + fotoProducto(p, s.color, i).replace("<span>", "<span>") + "</button>"; }).join("") + "</div></div>";
    h += '<div class="det"><span class="k">' + esc(p.categoria) + "</span><h1>" + esc(p.nombre) + "</h1><div>" + precioHtml(p) + etiqueta(p) + '</div><p>' + esc(p.descripcion) + "</p>";
    if (agotado) h += '<div class="alerta" role="status"><b>Agotado.</b> Ninguna talla tiene unidades. Mira productos parecidos más abajo.</div>';
    h += '<fieldset class="fg" style="margin-top:20px"><legend>Color: ' + esc(s.color) + '</legend><div class="chips" role="radiogroup" aria-label="Color">' +
      p.colores.map(function (c) { return '<button type="button" class="chip" role="radio" aria-checked="' + (s.color === c.nombre) + '" data-color="' + esc(c.nombre) + '"><i class="pto" style="background:' + c.hex + '"></i>' + esc(c.nombre) + "</button>"; }).join("") + "</div></fieldset>";
    h += '<fieldset class="fg" style="margin-top:16px"><legend>Talla</legend><div class="tallas" role="radiogroup" aria-label="Talla">' +
      Object.keys(p.stock).map(function (t) {
        var d = disp(p, t);
        var sub = d === 0 ? "Agotado" : d <= 3 ? "Quedan " + d : "";
        return '<button type="button" class="chip" role="radio" aria-checked="' + (s.talla === t) + '" data-talla="' + esc(t) + '"' + (d === 0 ? " disabled" : "") + ">" + esc(t) + (sub ? "<small>" + sub + "</small>" : "") + "</button>";
      }).join("") + "</div></fieldset>";
    if (s.talla) {
      var d = disp(p, s.talla);
      h += '<p role="status" class="' + (d <= 3 ? "err" : "k") + '" style="margin-top:10px">' + (d <= 3 ? "Quedan solo " + d + " unidad" + (d === 1 ? "" : "es") + " en talla " + esc(s.talla) + "." : "Disponible en talla " + esc(s.talla) + ".") + "</p>";
    }
    if (s.error) h += '<p class="err" role="alert">' + esc(s.error) + "</p>";
    h += '<div class="acc"><div class="stepper" role="group" aria-label="Cantidad"><button type="button" data-cant="-1" aria-label="Quitar una unidad">−</button><output aria-live="polite">' + s.cant + '</output><button type="button" data-cant="1" aria-label="Agregar una unidad">+</button></div><button type="button" class="btn rojo" data-accion="agregar"' + (agotado ? " disabled" : "") + ">Agregar al carrito</button></div>";
    h += guiaHtml(p) + '<details class="guia"><summary>Material y cuidado</summary><p>' + esc(p.material) + ". Lavar a máquina en frío, del revés.</p></details></div></div>";
    var rel = D.catalogo.filter(function (x) { return x.categoria === p.categoria && x.id !== p.id; }).slice(0, 4);
    h += '<section class="rel" aria-labelledby="rt"><h2 id="rt">También de ' + esc(p.categoria) + '</h2><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr));margin-top:20px">' + rel.map(function (x) { return tarjeta(x, 2); }).join("") + "</div></section></div>";
    main.innerHTML = h;
  }

  function nCarro() { return est.carrito.reduce(function (s, l) { return s + l.cant; }, 0); }
  function marcarCarro() { document.getElementById("n-carro").textContent = nCarro(); }
  function guardarCarro() { guardar("telar-carrito", est.carrito); marcarCarro(); }

  function resumenHtml(opciones) {
    opciones = opciones || {};
    var depto = est.vals.departamento && T.validar("departamento", est.vals.departamento) === "" ? est.vals.departamento : "";
    var r = T.resumen(est.carrito, D.catalogo, depto || "Lima");
    var envioTxt = !est.carrito.length ? dinero(0) : r.envio === 0 ? "Gratis" : depto ? dinero(r.envio) : "Desde " + dinero(T.ENVIO_LIMA);
    var h = '<aside class="resumen" aria-label="Resumen del pedido"><h2 style="font-size:30px">Resumen</h2><dl><dt>Subtotal</dt><dd>' + dinero(r.subtotal) + "</dd><dt>Envío</dt><dd>" + envioTxt + '</dd><dt class="total">Total</dt><dd class="total">' + dinero(depto || r.envio === 0 ? r.total : r.subtotal) + "</dd></dl>";
    if (est.carrito.length) {
      if (r.faltan > 0) h += '<p style="margin:12px 0 0">Te faltan <b>' + dinero(r.faltan) + '</b> para el envío gratis.</p><div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="' + T.GRATIS_DESDE + '" aria-valuenow="' + r.subtotal + '" aria-label="Avance hacia el envío gratis"><i style="width:' + Math.min(100, Math.round(r.subtotal / T.GRATIS_DESDE * 100)) + '%"></i></div>';
      else h += '<p style="margin:12px 0 0"><b>Tu envío es gratis.</b></p>';
      if (!depto) h += '<p class="k" style="margin-top:10px">Lima y Callao S/ 10 · provincias S/ 18</p>';
    }
    if (opciones.lineas) {
      h += '<ul class="lista" style="padding-left:0;list-style:none;border-top:1px solid var(--rule);margin-top:14px">' + est.carrito.map(function (l) {
        var p = $(l.id);
        return '<li style="display:flex;justify-content:space-between;gap:10px;padding:6px 0">' + "<span>" + l.cant + " × " + esc(p.nombre) + " · " + esc(l.color) + ", " + esc(l.talla) + "</span><span>" + dinero(T.precioFinal(p) * l.cant) + "</span></li>";
      }).join("") + "</ul>";
    }
    return h + "</aside>";
  }

  function pintarCarrito() {
    var h = '<div class="wrap"><div class="bar"><div><span class="k">Tu pedido</span><h1>Carrito</h1></div></div>';
    if (!est.carrito.length) {
      h += '<div class="vacio"><h2>Tu carrito está vacío</h2><p>Todavía no agregaste nada. El catálogo tiene 24 productos.</p><a class="btn" href="#catalogo">Ir al catálogo</a></div></div>';
      main.innerHTML = h; return;
    }
    h += '<div class="lay2"><div>';
    est.carrito.forEach(function (l, i) {
      var p = $(l.id);
      var tope = disp(p, l.talla);
      h += '<div class="linea">' + fotoProducto(p, l.color, 0) + '<div><a href="#producto/' + p.slug + '"><b>' + esc(p.nombre) + "</b></a><div class=\"k\" style=\"margin-top:4px\">" + esc(l.color) + " · talla " + esc(l.talla) + "</div><div style=\"margin-top:6px\">" + precioHtml(p) + '</div><div class="acc"><div class="stepper" role="group" aria-label="Cantidad de ' + esc(p.nombre) + '"><button type="button" data-lc="' + i + '" data-d="-1" aria-label="Quitar una unidad">−</button><output>' + l.cant + '</output><button type="button" data-lc="' + i + '" data-d="1" aria-label="Agregar una unidad"' + (l.cant >= tope ? " disabled" : "") + '>+</button></div><button type="button" class="btn s mini" data-quitar="' + i + '">Quitar</button></div>' +
        (l.cant >= tope ? '<p class="k" style="margin-top:6px">Es el máximo disponible: ' + tope + " en talla " + esc(l.talla) + ".</p>" : "") +
        '</div><div class="precio">' + dinero(T.precioFinal(p) * l.cant) + "</div></div>";
    });
    h += "</div><div>" + resumenHtml() + '<div class="acc"><a class="btn rojo" href="#compra" style="width:100%">Ir a comprar</a></div></div></div></div>';
    main.innerHTML = h;
  }

  function campo(id, etiqueta, extra) {
    extra = extra || {};
    var v = est.vals[id] || "";
    var e = est.errs[id] || "";
    var ctl;
    if (extra.select) {
      ctl = '<select class="inp" id="c-' + id + '" name="' + id + '"' + (e ? ' aria-invalid="true" aria-describedby="e-' + id + '"' : "") + '><option value="">Elige…</option>' + extra.select.map(function (o) {
        return '<option value="' + esc(o) + '"' + (v === o ? " selected" : "") + ">" + esc(o) + "</option>";
      }).join("") + "</select>";
    } else {
      ctl = '<input class="inp" id="c-' + id + '" name="' + id + '" value="' + esc(v) + '" autocomplete="' + (extra.auto || "off") + '"' + (extra.mode ? ' inputmode="' + extra.mode + '"' : "") + (extra.ph ? ' placeholder="' + extra.ph + '"' : "") + (e ? ' aria-invalid="true" aria-describedby="e-' + id + '"' : "") + ">";
    }
    return '<div><label class="fl" for="c-' + id + '">' + etiqueta + "</label>" + ctl + '<p class="err" id="e-' + id + '">' + esc(e) + "</p></div>";
  }

  function pintarCompra() {
    if (!est.carrito.length) { location.hash = "#carrito"; return; }
    var p = est.paso;
    var h = '<div class="wrap"><div class="bar"><div><span class="k">Compra</span><h1>Datos y pago</h1></div></div><ol class="pasos" aria-label="Pasos de la compra">' +
      ["Datos", "Entrega", "Pago"].map(function (n, i) { return "<li" + (p === i + 1 ? ' aria-current="step"' : "") + "><b>" + (i + 1) + "</b>" + n + (p > i + 1 ? " ✓" : "") + "</li>"; }).join("") + '</ol><div class="lay2"><form id="form" novalidate aria-label="Paso ' + p + ' de 3">';
    if (p === 1) h += '<div class="cols2">' + campo("nombre", "Nombre y apellido", { auto: "name" }) + campo("dni", "DNI", { mode: "numeric" }) + campo("correo", "Correo", { auto: "email", mode: "email" }) + campo("telefono", "Celular", { auto: "tel", mode: "tel", ph: "912 345 678" }) + "</div>";
    else if (p === 2) h += campo("direccion", "Dirección", { auto: "street-address" }) + '<div class="cols2">' + campo("departamento", "Departamento", { select: T.DEPARTAMENTOS }) + campo("distrito", "Distrito") + "</div>";
    else {
      h += '<p class="k" style="margin-top:16px">Pago simulado: no se cobra nada. Prueba con 4111 1111 1111 1111; la 4000 0000 0000 0002 simula un rechazo.</p>' +
        campo("tarjeta", "Número de tarjeta", { mode: "numeric", auto: "cc-number" }) + '<div class="cols2">' + campo("vence", "Vence (MM/AA)", { ph: "08/29", auto: "cc-exp" }) + campo("cvv", "Código de seguridad", { mode: "numeric", auto: "cc-csc" }) + "</div>";
      if (est.pago && !est.pago.ok) h += '<div class="alerta" role="alert"><b>No se pudo completar el pago.</b><p style="margin:6px 0 0">' + esc(est.pago.motivo) + '</p><div class="acc"><button type="button" class="btn mini" data-accion="pagar">Reintentar</button><button type="button" class="btn s mini" data-accion="cambiar-tarjeta">Cambiar tarjeta</button></div></div>';
    }
    h += '<div class="acc">' + (p > 1 ? '<button type="button" class="btn s" data-accion="atras">Atrás</button>' : "") +
      (p < 3 ? '<button type="submit" class="btn rojo">Siguiente</button>' : '<button type="submit" class="btn rojo"' + (est.off || est.procesando ? " disabled" : "") + ">" + (est.procesando ? "Procesando…" : "Pagar " + dinero(T.resumen(est.carrito, D.catalogo, est.vals.departamento).total) + " (simulado)") + "</button>") + "</div>" +
      (p === 3 && est.off ? '<p class="err">Sin conexión: el pago se habilita al volver a conectarte.</p>' : "") + "</form>" + resumenHtml({ lineas: true }) + "</div></div>";
    main.innerHTML = h;
  }

  function validarPaso(paso) {
    var primero = "";
    CAMPOS_PASO[paso].forEach(function (c) {
      var m = T.validar(c, est.vals[c] || "");
      if (m) { est.errs[c] = m; if (!primero) primero = c; } else delete est.errs[c];
    });
    return primero;
  }

  function numeroNuevo() {
    var mayor = 0;
    D.pedidos.concat(est.nuevos).forEach(function (x) { mayor = Math.max(mayor, parseInt(x.numero.slice(2), 10)); });
    return "T-" + String(mayor + 1).padStart(6, "0");
  }

  function pagar() {
    var primero = validarPaso(3);
    if (primero) { pintarCompra(); var el = document.getElementById("c-" + primero); if (el) el.focus(); return; }
    est.procesando = true;
    est.pago = null;
    pintarCompra();
    anunciar("Procesando el pago simulado.");
    setTimeout(function () {
      est.procesando = false;
      var r = T.pagar(est.vals.tarjeta);
      if (!r.ok) { est.pago = r; pintarCompra(); anunciar("Pago rechazado: " + r.motivo); var b = main.querySelector('[data-accion="pagar"]'); if (b) b.focus(); return; }
      var num = numeroNuevo();
      var res = T.resumen(est.carrito, D.catalogo, est.vals.departamento);
      est.carrito.forEach(function (l) {
        var p = $(l.id);
        est.extra[p.id + "|" + l.talla] = Math.max(0, disp(p, l.talla) - l.cant);
      });
      guardar("telar-stock", est.extra);
      est.nuevos.unshift({ numero: num, estado: "En preparación", cliente: D.cuenta, lineas: est.carrito.map(function (l) { return Object.assign({}, l); }), total: res.total, nuevo: true });
      guardar("telar-pedidos", est.nuevos);
      est.carrito = []; guardarCarro();
      est.paso = 1; est.pago = null; est.vals.tarjeta = ""; est.vals.vence = ""; est.vals.cvv = "";
      location.hash = "#confirmacion/" + num;
    }, 900);
  }

  function pintarConfirmacion(num) {
    var p = est.nuevos.filter(function (x) { return x.numero === num; })[0];
    if (!p) { location.hash = "#cuenta"; return; }
    main.innerHTML = '<div class="wrap"><div class="bar"><div><span class="k">Compra confirmada</span><h1>Pedido ' + num + ' recibido</h1></div></div><p class="lead">Total ' + dinero(p.total) + '. El estado es «En preparación». Pago simulado: no se cobró nada y no se enviará ningún paquete.</p><div class="acc"><a class="btn rojo" href="#cuenta">Ver mis pedidos</a><a class="btn s" href="#catalogo">Seguir mirando</a></div></div>';
    anunciar("Pedido " + num + " recibido.");
  }

  function selloEstado(e) {
    return '<span class="sello' + (e === "Cancelado" ? " r" : e === "Pendiente de pago" ? " s" : "") + '"><span aria-hidden="true">' + GLIFO[e] + "</span>" + e + "</span>";
  }
  function estadoDe(p) { return est.estados[p.numero] || p.estado; }

  function todosPedidos() {
    return est.nuevos.concat(D.pedidos);
  }

  function pintarCuenta() {
    var mios = todosPedidos().filter(function (p) { return p.cliente === D.cuenta; });
    var h = '<div class="wrap"><div class="bar"><div><span class="k">Cuenta de ejemplo · sin inicio de sesión real</span><h1>Mi cuenta</h1></div></div><p class="lead">' + esc(D.cuenta) + " · " + mios.length + " pedidos</p>";
    mios.forEach(function (p, i) {
      var e = estadoDe(p);
      var pos = FLUJO.indexOf(e);
      h += '<details class="ped"' + (i === 0 ? " open" : "") + "><summary><b>" + p.numero + "</b>" + selloEstado(e) + '<span style="margin-left:auto" class="precio">' + dinero(p.total) + '</span></summary><div class="ped-c">' +
        '<div class="tw"><table class="tb"><thead><tr><th>Producto</th><th>Color y talla</th><th class="n">Cant.</th><th class="n">Subtotal</th></tr></thead><tbody>' +
        p.lineas.map(function (l) { var pr = $(l.id); return "<tr><td>" + esc(pr.nombre) + "</td><td>" + esc(l.color) + ", " + esc(l.talla) + '</td><td class="n">' + l.cant + '</td><td class="n">' + dinero(T.precioFinal(pr) * l.cant) + "</td></tr>"; }).join("") + "</tbody></table></div>";
      if (e === "Cancelado") h += '<p class="err">Este pedido se canceló y no se cobró.</p>';
      else h += '<ol class="hilo" aria-label="Avance del pedido">' + FLUJO.map(function (f, j) { return '<li class="' + (j < pos ? "ok" : j === pos ? "ahora" : "") + '">' + f + (j === pos ? " (ahora)" : "") + "</li>"; }).join("") + "</ol>";
      h += "</div></details>";
    });
    main.innerHTML = h + "</div>";
  }

  function pintarAdmin() {
    var h = '<div class="wrap"><div class="bar"><div><span class="k">Panel de ejemplo</span><h1>Administración</h1></div><div class="chips" role="group" aria-label="Vista">' +
      '<button type="button" class="chip" data-admin="productos" aria-pressed="' + (est.admin === "productos") + '">Productos</button><button type="button" class="chip" data-admin="pedidos" aria-pressed="' + (est.admin === "pedidos") + '">Pedidos</button></div></div>';
    if (est.admin === "productos") {
      var unidades = D.catalogo.reduce(function (s, p) { return s + total(p); }, 0);
      h += '<p class="lead">24 productos · ' + unidades + ' unidades en stock. Cambia un número y se guarda al salir del campo.</p><p class="k" id="guardado" role="status">' + esc(est.guardado) + '</p><div class="tw"><table class="tb" style="margin-top:12px;min-width:760px"><thead><tr><th>Producto</th><th>Precio</th><th>Stock por talla</th><th class="n">Total</th></tr></thead><tbody>';
      D.catalogo.forEach(function (p) {
        h += "<tr><td><b>" + esc(p.nombre) + '</b><div class="k">' + p.categoria + "</div></td><td>" + precioHtml(p) + '</td><td><div style="display:flex;gap:6px;flex-wrap:wrap">' + Object.keys(p.stock).map(function (t) {
          return '<label class="k" style="display:flex;flex-direction:column;align-items:center">' + esc(t) + '<input class="inp stk" type="number" min="0" max="999" data-stk="' + p.id + "|" + esc(t) + '" value="' + disp(p, t) + '" aria-label="Stock de ' + esc(p.nombre) + ", talla " + esc(t) + '"></label>';
        }).join("") + '</div></td><td class="n"><b>' + total(p) + (total(p) === 0 ? '</b> <span class="etq rojo">Agotado</span>' : "</b>") + "</td></tr>";
      });
      h += "</tbody></table></div>";
    } else {
      var todos = todosPedidos();
      var cuenta = {};
      D.estados.forEach(function (e) { cuenta[e] = 0; });
      todos.forEach(function (p) { cuenta[estadoDe(p)]++; });
      h += '<p class="lead">' + todos.length + " pedidos. Cambia el estado desde la lista.</p><div class=\"chips\" style=\"margin-top:16px\" role=\"group\" aria-label=\"Estado\">" + D.estados.map(function (e) {
        return '<button type="button" class="chip" data-est="' + e + '" aria-pressed="' + (est.estadoAdmin === e) + '">' + e + " · " + cuenta[e] + "</button>";
      }).join("") + "</div>";
      var lista = todos.filter(function (p) { return estadoDe(p) === est.estadoAdmin; });
      h += '<div class="tw"><table class="tb" style="margin-top:12px;min-width:620px"><thead><tr><th>Pedido</th><th>Cliente</th><th>Estado</th><th class="n">Total</th><th>Cambiar a</th></tr></thead><tbody>';
      if (!lista.length) h += '<tr><td colspan="5">No hay pedidos en este estado.</td></tr>';
      lista.forEach(function (p) {
        h += "<tr><td><b>" + p.numero + "</b></td><td>" + esc(p.cliente) + "</td><td>" + selloEstado(estadoDe(p)) + '</td><td class="n">' + dinero(p.total) + '</td><td><select class="inp" style="min-width:170px" data-cambio="' + p.numero + '" aria-label="Estado del pedido ' + p.numero + '">' + D.estados.map(function (e) { return "<option" + (e === estadoDe(p) ? " selected" : "") + ">" + e + "</option>"; }).join("") + "</select></td></tr>";
      });
      h += "</tbody></table></div>";
    }
    main.innerHTML = h + "</div>";
  }

  function pintarMetodo() {
    main.innerHTML = '<div class="wrap"><div class="bar"><div><span class="k">Cómo está hecho</span><h1>Método y límites</h1></div></div><div class="cols2" style="margin-top:20px;gap:40px"><div><h2>Qué hay</h2><ul class="lista"><li>Catálogo de 24 productos con filtros por categoría, talla, color y precio.</li><li>Stock por talla: la talla agotada no se puede elegir y el aviso de poco stock aparece con 3 unidades o menos.</li><li>Carrito, compra en tres pasos con validación al salir de cada campo y envío calculado por destino.</li><li>Pedidos de la cuenta de ejemplo y un panel de administración para editar stock y estados.</li></ul><h2 style="margin-top:28px">Cómo se comprobó</h2><p>Las reglas de precios, envío, validación, filtros y pago existen en Python (<code>src/telar</code>) y en el navegador (<code>web/nucleo.js</code>). Las pruebas dan las mismas respuestas en ambos para filtros, carritos, validaciones y pagos.</p></div><div><h2>Lo que no hace</h2><ul class="lista"><li>El pago es simulado: no mueve dinero ni usa una pasarela real.</li><li>No hay cuentas reales ni inicio de sesión: la cuenta es de ejemplo.</li><li>No hay envío real ni correos de confirmación.</li><li>Productos, fotos y pedidos son inventados; las fotos son marcadores con su proporción.</li><li>El carrito, el stock editado y los pedidos nuevos viven solo en este navegador.</li></ul><p class="k" style="margin-top:20px">Estados para ver: producto agotado (Casaca de cuero vegano), carrito vacío, pago rechazado (tarjeta 4000 0000 0000 0002), destino sin cobertura (Loreto, Madre de Dios o Ucayali) y sin conexión (botón al pie).</p></div></div></div>';
  }

  var RUTAS = { portada: "Inicio", catalogo: "Catálogo", producto: "Producto", carrito: "Carrito", compra: "Compra", confirmacion: "Pedido recibido", cuenta: "Mi cuenta", admin: "Administración", metodo: "Método" };

  function ruta() {
    var partes = (location.hash || "#portada").slice(1).split("/");
    return { r: RUTAS[partes[0]] ? partes[0] : "portada", id: partes[1] || "" };
  }

  function pintar() {
    var r = ruta();
    document.querySelectorAll(".menu a").forEach(function (a) {
      var activa = a.getAttribute("data-ruta") === r.r || (r.r === "producto" && a.getAttribute("data-ruta") === "catalogo") || (r.r === "compra" && a.getAttribute("data-ruta") === "carrito");
      if (activa) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    document.title = RUTAS[r.r] + " · Telar";
    marcarCarro();
    if (!D) return;
    if (r.r === "portada") pintarPortada();
    else if (r.r === "catalogo") pintarCatalogo();
    else if (r.r === "producto") pintarProducto(r.id);
    else if (r.r === "carrito") pintarCarrito();
    else if (r.r === "compra") pintarCompra();
    else if (r.r === "confirmacion") pintarConfirmacion(r.id);
    else if (r.r === "cuenta") pintarCuenta();
    else if (r.r === "admin") pintarAdmin();
    else pintarMetodo();
  }

  function irA() {
    est.hoja = false;
    pintar();
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }

  function foco(sel) { var e = main.querySelector(sel); if (e) e.focus(); }

  function agregarAlCarrito() {
    var p = porSlug(ruta().id);
    var s = est.sel;
    if (!s.talla) { s.error = "Elige una talla para agregar el producto."; pintar(); foco('[data-talla]:not([disabled])'); return; }
    var r = T.agregar(est.carrito, p, s.talla, s.color, s.cant, est.extra);
    est.carrito = r.lineas;
    guardarCarro();
    s.error = r.motivo === "tope" ? "Solo hay " + disp(p, s.talla) + " unidades en talla " + s.talla + "; dejamos el máximo en tu carrito." : "";
    pintar();
    anunciar(s.error || (s.cant + " × " + p.nombre + " agregado al carrito. Total de artículos: " + nCarro()));
    if (!s.error) {
      var b = main.querySelector('[data-accion="agregar"]');
      if (b) b.insertAdjacentHTML("afterend", '<a class="btn s" href="#carrito">Ver carrito (' + nCarro() + ")</a>");
    }
  }

  function clic(ev) {
    var t = ev.target.closest("[data-f],[data-accion],[data-cat],[data-vista],[data-color],[data-talla],[data-cant],[data-lc],[data-quitar],[data-admin],[data-est]");
    if (!t) return;
    var f = est.filtro;
    if (t.hasAttribute("data-f")) {
      var k = t.getAttribute("data-f"), v = t.getAttribute("data-v");
      if (f[k] === v) delete f[k]; else f[k] = v;
      pintar(); foco('[data-f="' + k + '"][aria-pressed="true"]') || foco('[data-f="' + k + '"]');
    } else if (t.hasAttribute("data-cat")) {
      var par = t.getAttribute("data-cat").split(":");
      est.filtro = { orden: "relevancia" };
      est.filtro[par[0] === "cat" ? "categoria" : "color"] = par[1];
    } else if (t.hasAttribute("data-vista")) { est.sel.vista = +t.getAttribute("data-vista"); pintar(); }
    else if (t.hasAttribute("data-color")) { est.sel.color = t.getAttribute("data-color"); pintar(); foco('[data-color][aria-checked="true"]'); }
    else if (t.hasAttribute("data-talla")) { est.sel.talla = t.getAttribute("data-talla"); est.sel.error = ""; est.sel.cant = Math.min(est.sel.cant, Math.max(1, disp(porSlug(ruta().id), est.sel.talla))); pintar(); foco('[data-talla][aria-checked="true"]'); }
    else if (t.hasAttribute("data-cant")) {
      var p = porSlug(ruta().id);
      var max = est.sel.talla ? disp(p, est.sel.talla) : 10;
      est.sel.cant = Math.max(1, Math.min(max || 1, est.sel.cant + parseInt(t.getAttribute("data-cant"), 10)));
      pintar(); foco('[data-cant="' + t.getAttribute("data-cant") + '"]');
    } else if (t.hasAttribute("data-lc")) {
      var i = +t.getAttribute("data-lc"), l = est.carrito[i];
      var nuevo = l.cant + parseInt(t.getAttribute("data-d"), 10);
      if (nuevo < 1) est.carrito.splice(i, 1); else l.cant = Math.min(nuevo, disp($(l.id), l.talla));
      guardarCarro(); pintar(); foco('[data-lc="' + i + '"][data-d="' + t.getAttribute("data-d") + '"]');
    } else if (t.hasAttribute("data-quitar")) {
      var q = est.carrito.splice(+t.getAttribute("data-quitar"), 1)[0];
      guardarCarro(); pintar(); anunciar($(q.id).nombre + " quitado del carrito.");
    } else if (t.hasAttribute("data-admin")) { est.admin = t.getAttribute("data-admin"); pintar(); foco('[data-admin][aria-pressed="true"]'); }
    else if (t.hasAttribute("data-est")) { est.estadoAdmin = t.getAttribute("data-est"); pintar(); foco('[data-est][aria-pressed="true"]'); }
    else {
      var a = t.getAttribute("data-accion");
      if (a === "limpiar") { est.filtro = { orden: "relevancia" }; pintar(); }
      else if (a === "abrir-hoja") { est.hoja = true; pintar(); foco(".filtros .chip"); }
      else if (a === "cerrar-hoja") { est.hoja = false; pintar(); foco(".hoja-bt"); }
      else if (a === "agregar") agregarAlCarrito();
      else if (a === "atras") { est.paso = Math.max(1, est.paso - 1); pintarCompra(); }
      else if (a === "pagar") pagar();
      else if (a === "cambiar-tarjeta") { est.pago = null; est.vals.tarjeta = ""; pintarCompra(); foco("#c-tarjeta"); }
    }
  }

  function salida(ev) {
    var t = ev.target;
    if (ruta().r !== "compra" || !t.name || !CAMPOS_PASO[est.paso] || CAMPOS_PASO[est.paso].indexOf(t.name) < 0) return;
    est.vals[t.name] = t.value;
    var m = T.validar(t.name, t.value);
    if (m) est.errs[t.name] = m; else delete est.errs[t.name];
    var cont = t.parentNode;
    var p = cont.querySelector(".err");
    p.textContent = m;
    if (m) {
      t.setAttribute("aria-invalid", "true");
      t.setAttribute("aria-describedby", p.id);
    } else {
      t.removeAttribute("aria-invalid");
      t.removeAttribute("aria-describedby");
    }
  }

  function cambio(ev) {
    var t = ev.target;
    if (t.hasAttribute("data-orden")) { est.filtro.orden = t.value; pintar(); foco("#orden"); }
    else if (t.hasAttribute("data-oferta")) { if (t.checked) est.filtro.oferta = true; else delete est.filtro.oferta; pintar(); foco("[data-oferta]"); }
    else if (t.hasAttribute("data-p")) {
      var n = parseFloat(String(t.value).replace(",", "."));
      var k = t.getAttribute("data-p");
      if (isNaN(n) || t.value === "") delete est.filtro[k]; else est.filtro[k] = Math.round(n * 100);
      pintar(); foco('[data-p="' + k + '"]');
    } else if (t.hasAttribute("data-stk")) {
      var partes = t.getAttribute("data-stk").split("|");
      var v = Math.max(0, Math.min(999, parseInt(t.value, 10) || 0));
      est.extra[t.getAttribute("data-stk")] = v;
      guardar("telar-stock", est.extra);
      est.guardado = "Guardado: " + $(partes[0]).nombre + ", talla " + partes[1] + ", " + v + (v === 1 ? " unidad." : " unidades.");
      pintarAdmin(); anunciar(est.guardado);
    } else if (t.hasAttribute("data-cambio")) {
      est.estados[t.getAttribute("data-cambio")] = t.value;
      guardar("telar-estados", est.estados);
      pintarAdmin(); anunciar("Pedido " + t.getAttribute("data-cambio") + " pasó a " + t.value + ".");
    } else if (t.name === "departamento" && ruta().r === "compra") { salida({ target: t }); pintarCompra(); foco("#c-departamento"); }
  }

  function enviar(ev) {
    ev.preventDefault();
    var paso = est.paso;
    if (paso === 3) { pagar(); return; }
    var primero = validarPaso(paso);
    if (primero) { pintarCompra(); foco("#c-" + primero); anunciar("Hay campos por corregir."); return; }
    est.paso = paso + 1;
    pintarCompra();
    foco("input,select");
  }

  function teclado(ev) {
    if (ev.key === "Escape" && est.hoja) { est.hoja = false; pintar(); foco(".hoja-bt"); }
    if ((ev.key === "ArrowRight" || ev.key === "ArrowLeft") && ev.target.getAttribute && ev.target.getAttribute("role") === "radio") {
      var grupo = Array.prototype.slice.call(ev.target.parentNode.querySelectorAll('[role="radio"]:not([disabled])'));
      var i = grupo.indexOf(ev.target);
      var sig = grupo[(i + (ev.key === "ArrowRight" ? 1 : -1) + grupo.length) % grupo.length];
      ev.preventDefault();
      sig.click();
    }
  }

  function conexion() {
    var banda = document.getElementById("sin-conexion");
    var boton = document.getElementById("sim-off");
    function actualizar() {
      var off = est.off || !navigator.onLine;
      banda.hidden = !off;
      boton.setAttribute("aria-pressed", String(est.off));
      est.offReal = off;
      if (D && ruta().r === "compra" && est.paso === 3) pintarCompra();
    }
    boton.addEventListener("click", function () { est.off = !est.off; actualizar(); anunciar(est.off ? "Sin conexión simulada." : "Conexión restablecida."); });
    window.addEventListener("online", actualizar);
    window.addEventListener("offline", actualizar);
    actualizar();
  }

  function tema() {
    var boton = document.getElementById("tema");
    var guardado = null;
    try { guardado = localStorage.getItem("tema"); } catch (e) { guardado = null; }
    var oscuro = guardado ? guardado === "oscuro" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    function aplicar() {
      document.documentElement.setAttribute("data-tema", oscuro ? "oscuro" : "claro");
      boton.setAttribute("aria-pressed", String(oscuro));
      boton.textContent = oscuro ? "Tema claro" : "Tema oscuro";
    }
    boton.addEventListener("click", function () {
      oscuro = !oscuro;
      try { localStorage.setItem("tema", oscuro ? "oscuro" : "claro"); } catch (e) { aplicar(); return; }
      aplicar();
    });
    aplicar();
  }

  tema();
  conexion();
  main.addEventListener("click", clic);
  main.addEventListener("change", cambio);
  main.addEventListener("focusout", salida);
  main.addEventListener("submit", enviar);
  main.addEventListener("keydown", teclado);
  window.addEventListener("hashchange", irA);

  fetch("data.json").then(function (r) {
    if (!r.ok) throw new Error("data.json respondió " + r.status + ".");
    return r.json();
  }).then(function (d) {
    D = d;
    est.carrito = leer("telar-carrito", []);
    est.extra = leer("telar-stock", {});
    est.nuevos = leer("telar-pedidos", []);
    est.estados = leer("telar-estados", {});
    est.carrito = est.carrito.filter(function (l) { return $(l.id); });
    pintar();
  }).catch(function (e) {
    main.innerHTML = '<div class="wrap"><h1>No se pudo cargar</h1><p class="lead">' + esc(e.message || e) + ' Abre la página desde un servidor, por ejemplo con <code>python -m http.server 8000 --directory web</code>.</p></div>';
  });
})();
