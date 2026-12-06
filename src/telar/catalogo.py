import random

SEMILLA = 20261206

COLORES = {
    "índigo": "#2F3F63", "negro": "#1B1C1E", "celeste": "#8FA9C4", "gris": "#8A8E93", "arena": "#C9B99A",
    "blanco": "#E9EAEB", "cereza": "#9C1B28", "marino": "#1E2B45", "crudo": "#D9D2C3", "verde": "#4A5D4C",
    "camel": "#A27B52", "mostaza": "#B8923A",
}

TALLAS_JEAN = ["26", "28", "30", "32", "34"]
TALLAS_ROPA = ["S", "M", "L", "XL"]
TALLAS_UNICA = ["Única"]

PRODUCTOS = [
    ("Jean recto tiro alto", "Jeans", 12990, None, ["índigo", "negro"], "Denim de 12 oz con tiro alto y pierna recta.", "98 % algodón, 2 % elastano"),
    ("Jean mom", "Jeans", 13990, None, ["celeste", "índigo"], "Corte holgado en la cadera y pierna que se afina al tobillo.", "100 % algodón"),
    ("Jean skinny", "Jeans", 11990, None, ["negro", "gris"], "Ajustado de tiro medio con elastano para moverse.", "92 % algodón, 6 % poliéster, 2 % elastano"),
    ("Jean ancho", "Jeans", 14990, None, ["índigo", "arena"], "Pierna ancha de tiro alto y largo completo.", "100 % algodón"),
    ("Jean corto", "Jeans", 9990, 7990, ["celeste"], "Short de denim con dobladillo vuelto.", "100 % algodón"),
    ("Jean bota ancha", "Jeans", 13490, None, ["negro"], "Tiro alto y bota ancha que cubre el zapato.", "98 % algodón, 2 % elastano"),
    ("Polo de algodón pima", "Polos", 5990, 4990, ["blanco", "negro", "cereza"], "Algodón pima peruano de hilo fino, corte recto.", "100 % algodón pima"),
    ("Polo oversize", "Polos", 5490, None, ["gris", "negro"], "Hombros caídos y largo a la cadera.", "100 % algodón"),
    ("Polo de rayas", "Polos", 6490, None, ["marino", "crudo"], "Rayas finas tejidas, cuello redondo.", "100 % algodón"),
    ("Polo cuello alto", "Polos", 6990, None, ["negro", "crudo"], "Cuello alto de punto liviano.", "95 % algodón, 5 % elastano"),
    ("Polo manga larga", "Polos", 6990, None, ["blanco", "marino"], "Básico de manga larga con puño en rib.", "100 % algodón"),
    ("Vestido camisero", "Vestidos", 15990, None, ["celeste", "blanco"], "Botones al frente y cinturón removible.", "100 % algodón popelina"),
    ("Vestido midi de lino", "Vestidos", 18990, 15990, ["crudo", "verde"], "Largo midi con bolsillos laterales.", "55 % lino, 45 % algodón"),
    ("Vestido tubo", "Vestidos", 12990, None, ["negro"], "Línea recta hasta la rodilla, sin forro.", "95 % poliéster, 5 % elastano"),
    ("Vestido de punto", "Vestidos", 14990, None, ["cereza", "gris"], "Punto canalé con manga tres cuartos.", "70 % viscosa, 30 % poliéster"),
    ("Vestido corto de jean", "Vestidos", 13990, None, ["índigo"], "Denim ligero, cierre de botones y manga corta.", "100 % algodón"),
    ("Casaca de jean", "Casacas", 21990, None, ["índigo", "negro"], "Clásica de denim con dos bolsillos al pecho.", "100 % algodón"),
    ("Casaca bomber", "Casacas", 19990, None, ["verde", "negro"], "Cuello y puños en rib, forro interior.", "100 % poliéster"),
    ("Casaca de cuero vegano", "Casacas", 28990, None, ["negro"], "Cierre diagonal y forro de satén.", "Poliuretano sobre base de poliéster"),
    ("Casaca ligera impermeable", "Casacas", 17990, None, ["mostaza", "marino"], "Capucha plegable y costuras selladas.", "100 % poliéster con recubrimiento"),
    ("Cinturón de cuero", "Accesorios", 6990, None, ["camel", "negro"], "Hebilla metálica mate, ancho de 3 cm.", "Cuero de res curtido"),
    ("Gorra de algodón", "Accesorios", 3990, None, ["negro", "crudo"], "Visera curva y ajuste trasero.", "100 % algodón"),
    ("Bufanda de lana", "Accesorios", 5990, None, ["gris", "cereza"], "Lana tejida de 180 cm con flecos cortos.", "70 % lana, 30 % acrílico"),
    ("Tote de lona", "Accesorios", 4990, None, ["crudo", "negro"], "Lona gruesa con asa larga y bolsillo interior.", "100 % algodón"),
]

STOCK_JEAN_RECTO = {"26": 6, "28": 3, "30": 9, "32": 0, "34": 4}
AGOTADO = {"Casaca de cuero vegano"}


def _tallas(categoria):
    if categoria == "Jeans":
        return TALLAS_JEAN
    if categoria == "Accesorios":
        return TALLAS_UNICA
    return TALLAS_ROPA


def _slug(texto):
    tabla = str.maketrans("áéíóúñ", "aeioun")
    return texto.lower().translate(tabla).replace(" ", "-")


def generar():
    rng = random.Random(SEMILLA)
    catalogo = []
    for n, (nombre, categoria, precio, oferta, colores, descripcion, material) in enumerate(PRODUCTOS, 1):
        if nombre == "Jean recto tiro alto":
            stock = dict(STOCK_JEAN_RECTO)
        elif nombre in AGOTADO:
            stock = {t: 0 for t in _tallas(categoria)}
        else:
            stock = {t: rng.choice([0, 2, 3, 5, 6, 8, 10, 12]) for t in _tallas(categoria)}
            if sum(stock.values()) == 0:
                stock[_tallas(categoria)[0]] = 5
        producto = {
            "id": f"P-{n:02d}",
            "slug": _slug(nombre),
            "nombre": nombre,
            "categoria": categoria,
            "precio": precio,
            "colores": [{"nombre": c, "hex": COLORES[c]} for c in colores],
            "descripcion": descripcion,
            "material": material,
            "stock": stock,
        }
        if oferta:
            producto["oferta"] = oferta
        catalogo.append(producto)
    return catalogo


ESTADOS_PEDIDO = ["Pendiente de pago", "En preparación", "Enviado", "Entregado", "Cancelado"]
CUENTA_DEMO = "Lucía Paredes"


def pedidos_demo(catalogo):
    por_id = {p["id"]: p for p in catalogo}
    rng = random.Random(SEMILLA + 1)
    plan = [("En preparación", 4), ("Enviado", 5), ("Entregado", 9), ("Pendiente de pago", 2), ("Cancelado", 2)]
    nombres = ["Lucía Paredes", "Marco Tello", "Elena Cárdenas", "Pablo Ríos", "Teresa Vega", "Hugo Barreto", "Sofía Ayala"]
    disponibles = [p for p in catalogo if p["nombre"] not in AGOTADO]
    pedidos = []
    numero = 412
    for estado, cuantos in plan:
        for _ in range(cuantos):
            lineas = []
            for _ in range(rng.choice([1, 1, 2, 3])):
                p = rng.choice(disponibles)
                talla = rng.choice(list(p["stock"]))
                color = rng.choice(p["colores"])["nombre"]
                lineas.append({"id": p["id"], "talla": talla, "color": color, "cant": rng.choice([1, 1, 2])})
            pedidos.append({"numero": f"T-{numero:06d}", "estado": estado, "cliente": rng.choice(nombres[1:]), "lineas": lineas})
            numero -= 1
    pedidos[0].update({"cliente": CUENTA_DEMO, "lineas": [
        {"id": "P-01", "talla": "28", "color": "índigo", "cant": 1},
        {"id": "P-07", "talla": "M", "color": "blanco", "cant": 2}]})
    for i in (6, 10, 14):
        pedidos[i]["cliente"] = CUENTA_DEMO
    pedidos.sort(key=lambda x: x["numero"], reverse=True)
    for p in pedidos:
        p["total"] = sum((por_id[l["id"]].get("oferta") or por_id[l["id"]]["precio"]) * l["cant"] for l in p["lineas"])
    return pedidos
