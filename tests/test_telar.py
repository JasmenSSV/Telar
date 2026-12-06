import json
from pathlib import Path

import pytest

from telar import costo_envio, filtrar, formatear, generar, pagar, pedidos_demo, resumen, validar
from telar.construir import construir
from telar.tienda import agregar, luhn, stock_total

RAIZ = Path(__file__).resolve().parents[1]


@pytest.fixture(scope="module")
def catalogo():
    return generar()


def test_24_productos_en_5_categorias(catalogo):
    assert len(catalogo) == 24
    cuenta = {}
    for p in catalogo:
        cuenta[p["categoria"]] = cuenta.get(p["categoria"], 0) + 1
    assert cuenta == {"Jeans": 6, "Polos": 5, "Vestidos": 5, "Casacas": 4, "Accesorios": 4}


def test_el_jean_recto_del_diseno(catalogo):
    jean = catalogo[0]
    assert jean["nombre"] == "Jean recto tiro alto"
    assert jean["precio"] == 12990
    assert jean["stock"] == {"26": 6, "28": 3, "30": 9, "32": 0, "34": 4}
    assert stock_total(jean) == 22
    assert [c["nombre"] for c in jean["colores"]] == ["índigo", "negro"]


def test_el_polo_pima_tiene_oferta(catalogo):
    polo = next(p for p in catalogo if p["nombre"] == "Polo de algodón pima")
    assert (polo["precio"], polo["oferta"]) == (5990, 4990)


def test_un_producto_agotado(catalogo):
    assert [p["nombre"] for p in catalogo if stock_total(p) == 0] == ["Casaca de cuero vegano"]


def test_carrito_del_diseno(catalogo):
    lineas = [{"id": "P-01", "talla": "28", "color": "índigo", "cant": 1}, {"id": "P-07", "talla": "M", "color": "blanco", "cant": 2}]
    r = resumen(lineas, catalogo, "Lima")
    assert r == {"subtotal": 22970, "envio": 1000, "total": 23970, "faltan": 2030}
    assert formatear(r["total"]) == "S/ 239,70"
    assert resumen(lineas, catalogo, "Cusco")["envio"] == 1800


def test_envio_gratis_desde_250():
    assert costo_envio("Lima", 24999) == 1000
    assert costo_envio("Lima", 25000) == 0
    assert costo_envio("Piura", 24999) == 1800
    assert costo_envio("Callao", 100) == 1000


def test_carrito_vacio(catalogo):
    assert resumen([], catalogo) == {"subtotal": 0, "envio": 0, "total": 0, "faltan": 0}


def test_formato_de_dinero():
    assert formatear(12990) == "S/ 129,90"
    assert formatear(128654) == "S/ 1 286,54"
    assert formatear(5) == "S/ 0,05"


def test_filtros(catalogo):
    assert len(filtrar(catalogo, {"categoria": "Jeans"})) == 6
    con_28 = filtrar(catalogo, {"talla": "28"})
    assert "P-01" in con_28
    assert "P-07" not in con_28
    assert filtrar(catalogo, {"color": "rosa"}) == []
    baratos = filtrar(catalogo, {"categoria": "Polos", "orden": "precio-asc"})
    precios = [next(p for p in catalogo if p["id"] == i) for i in baratos]
    finales = [p.get("oferta") or p["precio"] for p in precios]
    assert finales == sorted(finales)
    assert filtrar(catalogo, {"oferta": True}) == ["P-05", "P-07", "P-13"]


def test_la_talla_agotada_no_aparece_en_el_filtro(catalogo):
    assert "P-01" not in filtrar(catalogo, {"talla": "32"})


@pytest.mark.parametrize("campo,valor,vacio", [
    ("nombre", "Lucía", False), ("nombre", "Lucía Paredes", True),
    ("correo", "a@b", False), ("correo", "a@b.pe", True),
    ("telefono", "912 345 678", True), ("telefono", "812345678", False),
    ("dni", "1234567", False), ("dni", "12345678", True),
    ("departamento", "Loreto", False), ("departamento", "Cusco", True),
    ("tarjeta", "4111 1111 1111 1111", True), ("tarjeta", "4111 1111 1111 1112", False),
    ("vence", "11/26", False), ("vence", "12/26", True), ("vence", "08/29", True), ("vence", "13/29", False),
    ("cvv", "123", True), ("cvv", "1234", False),
])
def test_validaciones(campo, valor, vacio):
    assert (validar(campo, valor) == "") is vacio


def test_el_mensaje_dice_como_corregir():
    assert "9 dígitos" in validar("telefono", "123")
    assert "Todavía no llegamos a Loreto" in validar("departamento", "Loreto")


def test_luhn():
    assert luhn("4111111111111111")
    assert not luhn("4111111111111112")


def test_pago_simulado():
    assert pagar("4111 1111 1111 1111") == {"ok": True, "motivo": ""}
    r = pagar("4000 0000 0000 0002")
    assert r["ok"] is False and "Fondos insuficientes" in r["motivo"]


def test_agregar_respeta_el_stock(catalogo):
    jean = catalogo[0]
    assert agregar([], jean, "32", "negro", 1)["motivo"] == "agotado"
    uno = agregar([], jean, "28", "negro", 2)
    assert uno["ok"] and uno["lineas"][0]["cant"] == 2
    tope = agregar(uno["lineas"], jean, "28", "negro", 2)
    assert not tope["ok"] and tope["lineas"][0]["cant"] == 3


def test_pedidos_de_ejemplo(catalogo):
    pedidos = pedidos_demo(catalogo)
    assert len(pedidos) == 22
    assert pedidos[0]["numero"] == "T-000412" and pedidos[0]["estado"] == "En preparación"
    assert pedidos[0]["total"] == 22970
    mios = [p for p in pedidos if p["cliente"] == "Lucía Paredes"]
    assert len(mios) == 4


def test_los_datos_publicados_son_reproducibles():
    datos, esperado = construir()
    assert json.loads((RAIZ / "web/data.json").read_text(encoding="utf-8")) == json.loads(json.dumps(datos, ensure_ascii=False))
    assert json.loads((RAIZ / "web/esperado.json").read_text(encoding="utf-8")) == esperado


def test_generacion_determinista():
    assert generar() == generar()
