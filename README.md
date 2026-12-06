# Telar

Tienda en línea de ropa de ejemplo: catálogo con filtros, ficha de producto con stock por talla, carrito, compra en tres pasos con validación, pago simulado, historial de pedidos y un panel de administración (stock y estados). Funciona de dos maneras:

- **En el navegador** (`web/`): sitio estático sin build. El carrito, el stock editado y los pedidos nuevos se guardan en el propio navegador.
- **En Python** (`src/telar/`): el catálogo con semilla fija y las mismas reglas de precios, envío, validación, filtros y pago, que sirven como referencia de la lógica del navegador.

Los productos, fotos y pedidos son inventados. Las fotos son marcadores con la proporción real y un texto que describe la foto.

## Resultado con los datos de ejemplo

24 productos en 5 categorías (6 jeans, 5 polos, 5 vestidos, 4 casacas, 4 accesorios) y 22 pedidos de ejemplo. El jean recto tiro alto cuesta S/ 129,90 y tiene 22 unidades repartidas en las tallas 26 a 34 (28: 3, 32: agotada). Un carrito con ese jean y 2 polos de pima en oferta (S/ 49,90) suma S/ 229,70; con envío a Lima da S/ 239,70 y faltan S/ 20,30 para el envío gratis. Python y navegador dan las mismas respuestas en filtros, carritos, validaciones y pagos, comprobado en las pruebas.

## Reglas de negocio

| Regla | Valor |
| --- | --- |
| Envío a Lima y Callao | S/ 10 |
| Envío a provincias | S/ 18 |
| Envío gratis | desde S/ 250 de subtotal |
| Sin cobertura | Loreto, Madre de Dios y Ucayali |
| Stock | no se puede agregar más de lo disponible por talla |
| Pago simulado | la tarjeta 4000 0000 0000 0002 simula fondos insuficientes y la 4000 0000 0000 0119, rechazo del banco |

## Cómo usarlo

```
pip install -e ".[dev]"
python -m telar
python -m pytest
node --test tests/
python -m http.server 8000 --directory web
```

## Lo que no hace

- El pago es simulado: no mueve dinero ni usa una pasarela real.
- No hay cuentas reales ni inicio de sesión: la cuenta es de ejemplo.
- No hay envío real ni correos de confirmación.
- No tiene servidor ni base de datos: lo que se compra o edita vive en el navegador y se pierde si se borran sus datos.

## Estructura

```
src/telar/   catálogo, reglas de la tienda y generación de datos
web/         aplicación estática (HTML, CSS y JavaScript) y datos generados
tests/       pruebas en Python y en Node
```
