import json
from pathlib import Path

from .catalogo import ESTADOS_PEDIDO, CUENTA_DEMO, generar, pedidos_demo
from .tienda import (DEPARTAMENTOS, ENVIO_LIMA, ENVIO_PROVINCIAS, GRATIS_DESDE, SIN_COBERTURA, agregar, filtrar,
                     formatear, pagar, resumen, validar)

RAIZ = Path(__file__).resolve().parents[2]

FILTROS = [
    {},
    {"categoria": "Jeans"},
    {"categoria": "Polos", "orden": "precio-asc"},
    {"talla": "28"},
    {"talla": "M", "color": "negro"},
    {"color": "índigo", "orden": "precio-desc"},
    {"min": 5000, "max": 10000},
    {"oferta": True},
    {"categoria": "Vestidos", "talla": "XL", "orden": "novedades"},
    {"categoria": "Casacas", "talla": "S"},
    {"talla": "Única", "min": 4000},
    {"color": "rosa"},
]

CARRITOS = [
    {"lineas": [], "departamento": "Lima"},
    {"lineas": [{"id": "P-01", "talla": "28", "color": "índigo", "cant": 1}, {"id": "P-07", "talla": "M", "color": "blanco", "cant": 2}], "departamento": "Lima"},
    {"lineas": [{"id": "P-01", "talla": "28", "color": "índigo", "cant": 1}, {"id": "P-07", "talla": "M", "color": "blanco", "cant": 2}], "departamento": "Cusco"},
    {"lineas": [{"id": "P-01", "talla": "30", "color": "negro", "cant": 2}], "departamento": "Arequipa"},
    {"lineas": [{"id": "P-17", "talla": "M", "color": "índigo", "cant": 1}, {"id": "P-05", "talla": "28", "color": "celeste", "cant": 1}], "departamento": "Callao"},
    {"lineas": [{"id": "P-22", "talla": "Única", "color": "negro", "cant": 1}], "departamento": "Piura"},
]

VALIDACIONES = [
    ("nombre", "Lucía"), ("nombre", "Lucía Paredes"), ("correo", "lucia@correo"), ("correo", "lucia@correo.com"),
    ("telefono", "912 345 678"), ("telefono", "812345678"), ("telefono", "91234"), ("dni", "7654321"), ("dni", "76543210"),
    ("direccion", "Av. Sol 12"), ("direccion", "Calle Los Pinos 245, dpto. 301"), ("departamento", "Lima"),
    ("departamento", "Loreto"), ("departamento", "Narnia"), ("distrito", "Su"), ("distrito", "Miraflores"),
    ("tarjeta", "4111 1111 1111 1111"), ("tarjeta", "4111 1111 1111 1112"), ("tarjeta", "4000 0000 0000 0002"),
    ("vence", "08/29"), ("vence", "11/26"), ("vence", "12/26"), ("vence", "13/29"), ("vence", "0829"),
    ("cvv", "123"), ("cvv", "12"),
]

PAGOS = ["4111 1111 1111 1111", "4000 0000 0000 0002", "4000000000000119", "5555 5555 5555 4444"]

FORMATOS = [0, 5, 990, 4990, 12990, 22970, 25000, 128654, 100000000]


def construir():
    catalogo = generar()
    pedidos = pedidos_demo(catalogo)
    datos = {
        "catalogo": catalogo,
        "pedidos": pedidos,
        "estados": ESTADOS_PEDIDO,
        "cuenta": CUENTA_DEMO,
        "departamentos": DEPARTAMENTOS,
        "sinCobertura": SIN_COBERTURA,
        "envio": {"lima": ENVIO_LIMA, "provincias": ENVIO_PROVINCIAS, "gratisDesde": GRATIS_DESDE},
    }
    agregados = []
    jean = catalogo[0]
    agregados.append({"caso": "talla 32 agotada", "r": agregar([], jean, "32", "negro", 1)})
    agregados.append({"caso": "2 unidades de la talla 28", "r": agregar([], jean, "28", "negro", 2)})
    previo = agregar([], jean, "28", "negro", 2)["lineas"]
    agregados.append({"caso": "tope en la talla 28", "r": agregar(previo, jean, "28", "negro", 2)})
    esperado = {
        "filtros": [{"filtro": f, "ids": filtrar(catalogo, f)} for f in FILTROS],
        "carritos": [dict(c, resumen=resumen(c["lineas"], catalogo, c["departamento"])) for c in CARRITOS],
        "validaciones": [{"campo": c, "valor": v, "mensaje": validar(c, v)} for c, v in VALIDACIONES],
        "pagos": [{"numero": n, "r": pagar(n)} for n in PAGOS],
        "formatos": [{"centimos": c, "texto": formatear(c)} for c in FORMATOS],
        "agregar": agregados,
        "totales": {
            "productos": len(catalogo),
            "por_categoria": {c: sum(1 for p in catalogo if p["categoria"] == c) for c in ["Jeans", "Polos", "Vestidos", "Casacas", "Accesorios"]},
            "pedidos": {e: sum(1 for p in pedidos if p["estado"] == e) for e in ESTADOS_PEDIDO},
        },
    }
    return datos, esperado


def escribir(destino=None):
    destino = Path(destino) if destino else RAIZ / "web"
    datos, esperado = construir()
    (destino / "data.json").write_text(json.dumps(datos, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (destino / "esperado.json").write_text(json.dumps(esperado, ensure_ascii=False, indent=1), encoding="utf-8")
    return datos, esperado


def main(argv=None):
    datos, esperado = escribir()
    print(esperado["totales"])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
