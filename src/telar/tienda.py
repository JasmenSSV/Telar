import re

ENVIO_LIMA = 1000
ENVIO_PROVINCIAS = 1800
GRATIS_DESDE = 25000
AHORA = (2026, 12)

DEPARTAMENTOS = ["Amazonas", "Áncash", "Apurímac", "Arequipa", "Ayacucho", "Cajamarca", "Callao", "Cusco",
                 "Huancavelica", "Huánuco", "Ica", "Junín", "La Libertad", "Lambayeque", "Lima", "Loreto",
                 "Madre de Dios", "Moquegua", "Pasco", "Piura", "Puno", "San Martín", "Tacna", "Tumbes", "Ucayali"]
SIN_COBERTURA = ["Loreto", "Madre de Dios", "Ucayali"]
TARJETAS_RECHAZADAS = {
    "4000000000000002": "Fondos insuficientes. Prueba con otra tarjeta.",
    "4000000000000119": "El banco no autorizó la operación. Llama a tu banco o usa otra tarjeta.",
}


def precio_final(producto):
    return producto.get("oferta") or producto["precio"]


def formatear(centimos):
    soles, cent = divmod(int(centimos), 100)
    miles = f"{soles:,}".replace(",", " ")
    return f"S/ {miles},{cent:02d}"


def por_id(catalogo):
    return {p["id"]: p for p in catalogo}


def subtotal(lineas, catalogo):
    indice = por_id(catalogo)
    return sum(precio_final(indice[l["id"]]) * l["cant"] for l in lineas)


def costo_envio(departamento, sub):
    if sub >= GRATIS_DESDE:
        return 0
    return ENVIO_LIMA if departamento in ("Lima", "Callao") else ENVIO_PROVINCIAS


def resumen(lineas, catalogo, departamento="Lima"):
    sub = subtotal(lineas, catalogo)
    envio = costo_envio(departamento, sub) if lineas else 0
    return {"subtotal": sub, "envio": envio, "total": sub + envio, "faltan": max(0, GRATIS_DESDE - sub) if lineas else 0}


def stock_total(producto, extra=None):
    return sum(disponible(producto, t, extra) for t in producto["stock"])


def disponible(producto, talla, extra=None):
    clave = f"{producto['id']}|{talla}"
    if extra and clave in extra:
        return extra[clave]
    return producto["stock"][talla]


def filtrar(catalogo, filtro):
    salida = []
    for p in catalogo:
        if filtro.get("categoria") and p["categoria"] != filtro["categoria"]:
            continue
        if filtro.get("talla") and not (filtro["talla"] in p["stock"] and p["stock"][filtro["talla"]] > 0):
            continue
        if filtro.get("color") and filtro["color"] not in [c["nombre"] for c in p["colores"]]:
            continue
        precio = precio_final(p)
        if filtro.get("min") is not None and precio < filtro["min"]:
            continue
        if filtro.get("max") is not None and precio > filtro["max"]:
            continue
        if filtro.get("oferta") and "oferta" not in p:
            continue
        salida.append(p)
    orden = filtro.get("orden", "relevancia")
    if orden == "precio-asc":
        salida.sort(key=lambda p: (precio_final(p), p["id"]))
    elif orden == "precio-desc":
        salida.sort(key=lambda p: (-precio_final(p), p["id"]))
    elif orden == "novedades":
        salida.sort(key=lambda p: p["id"], reverse=True)
    return [p["id"] for p in salida]


def luhn(numero):
    digitos = [int(d) for d in numero][::-1]
    total = sum(d if i % 2 == 0 else (d * 2 - 9 if d * 2 > 9 else d * 2) for i, d in enumerate(digitos))
    return total % 10 == 0


def _solo_digitos(t):
    return re.sub(r"\D", "", str(t))


def validar(campo, valor):
    v = str(valor).strip()
    if campo == "nombre":
        if len(v.split()) < 2 or len(v) < 5:
            return "Escribe tu nombre y apellido, por ejemplo Lucía Paredes."
    elif campo == "correo":
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]{2,}", v):
            return "Revisa el correo: falta algo, por ejemplo nombre@correo.com."
    elif campo == "telefono":
        d = _solo_digitos(v)
        if len(d) != 9 or not d.startswith("9"):
            return "El celular tiene 9 dígitos y empieza con 9."
    elif campo == "dni":
        if not re.fullmatch(r"\d{8}", v):
            return "El DNI tiene 8 dígitos, sin espacios."
    elif campo == "direccion":
        if len(v) < 8:
            return "Escribe la dirección completa: calle, número y referencia."
    elif campo == "departamento":
        if v not in DEPARTAMENTOS:
            return "Elige un departamento de la lista."
        if v in SIN_COBERTURA:
            return f"Todavía no llegamos a {v}. Elige otro destino o recoge en tienda."
    elif campo == "distrito":
        if len(v) < 3:
            return "Escribe el distrito."
    elif campo == "tarjeta":
        d = _solo_digitos(v)
        if not 13 <= len(d) <= 19 or not luhn(d):
            return "El número de tarjeta no es válido. Revisa los dígitos."
    elif campo == "vence":
        m = re.fullmatch(r"(\d{2})\s*/\s*(\d{2})", v)
        if not m or not 1 <= int(m.group(1)) <= 12:
            return "Escribe el vencimiento como MM/AA, por ejemplo 08/29."
        anio, mes = 2000 + int(m.group(2)), int(m.group(1))
        if (anio, mes) < AHORA:
            return "La tarjeta está vencida."
    elif campo == "cvv":
        if not re.fullmatch(r"\d{3}", v):
            return "El código de seguridad tiene 3 dígitos."
    return ""


def pagar(numero):
    d = _solo_digitos(numero)
    if d in TARJETAS_RECHAZADAS:
        return {"ok": False, "motivo": TARJETAS_RECHAZADAS[d]}
    return {"ok": True, "motivo": ""}


def agregar(lineas, producto, talla, color, cant, extra=None):
    existente = next((l for l in lineas if l["id"] == producto["id"] and l["talla"] == talla and l["color"] == color), None)
    ya = existente["cant"] if existente else 0
    tope = disponible(producto, talla, extra)
    if tope <= 0:
        return {"ok": False, "motivo": "agotado", "lineas": lineas}
    nueva = min(ya + cant, tope)
    nuevas = [dict(l) for l in lineas if l is not existente]
    nuevas.append({"id": producto["id"], "talla": talla, "color": color, "cant": nueva})
    return {"ok": nueva == ya + cant, "motivo": "" if nueva == ya + cant else "tope", "lineas": nuevas}
