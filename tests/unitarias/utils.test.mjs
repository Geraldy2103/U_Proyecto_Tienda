import { test } from "node:test"
import assert from "node:assert/strict"
import utils from "../../js/utils.js"

const { escaparHTML, soles, tarjetaValida, precioFinal, estadoStock,
    cantidadEnCarrito, puedeAgregar, agregarAlCarrito, totalUnidades, productosMayoristas } = utils

test("tarjeta de prueba 4111 1111 1111 1111 es válida", () => {
    assert.equal(tarjetaValida("4111111111111111"), true)
})

test("la tarjeta se valida aunque tenga espacios", () => {
    assert.equal(tarjetaValida("4111 1111 1111 1111"), true)
})

test("tarjeta MasterCard de prueba es válida", () => {
    assert.equal(tarjetaValida("5500000000000004"), true)
})

test("tarjeta con dígito de control incorrecto es inválida", () => {
    assert.equal(tarjetaValida("4111111111111112"), false)
})

test("tarjeta muy corta, larga o con letras es inválida", () => {
    assert.equal(tarjetaValida("1234"), false)
    assert.equal(tarjetaValida("41111111111111111111"), false)
    assert.equal(tarjetaValida("abcd"), false)
    assert.equal(tarjetaValida(null), false)
})

test("un intento de inyección de HTML queda neutralizado", () => {
    const resultado = escaparHTML("<script>alert(1)</script>")
    assert.ok(!resultado.includes("<script>"))
    assert.equal(resultado, "&lt;script&gt;alert(1)&lt;/script&gt;")
})

test("escaparHTML escapa comillas y ampersand, y tolera null", () => {
    assert.equal(escaparHTML(`"a" & 'b'`), "&quot;a&quot; &amp; &#39;b&#39;")
    assert.equal(escaparHTML(null), "")
})

test("soles da formato de moneda con 2 decimales", () => {
    assert.equal(soles(70), "S/ 70.00")
    assert.equal(soles(5425.05), "S/ 5,425.05")
    assert.equal(soles("1234.5"), "S/ 1,234.50")
})

test("precioFinal usa la rebaja si existe", () => {
    assert.equal(precioFinal({ precio: 20, preciorebajado: 15 }), 15)
    assert.equal(precioFinal({ precio: 20, preciorebajado: null }), 20)
})

test("estadoStock: agotado, por reponer y disponible", () => {
    assert.equal(estadoStock(0, 20), "agotado")
    assert.equal(estadoStock(3, 20), "por reponer")
    assert.equal(estadoStock(20, 20), "por reponer")
    assert.equal(estadoStock(21, 20), "disponible")
})

test("el carrito no pasa del tope de stock", () => {
    const carrito = [{ idproducto: 1, cantidad: 5 }]
    assert.equal(puedeAgregar(carrito, 1, 1, 6), true)
    assert.equal(puedeAgregar(carrito, 1, 2, 6), false)
    assert.equal(puedeAgregar([], 9, 3, 3), true)
    assert.equal(cantidadEnCarrito(carrito, 1), 5)
})

test("agregar un producto que ya está suma la cantidad sin tocar el carrito original", () => {
    const carrito = [{ idproducto: 1, nombre: "Té", cantidad: 2 }, { idproducto: 2, nombre: "Café", cantidad: 1 }]
    const nuevo = agregarAlCarrito(carrito, { idproducto: 1, nombre: "Té" }, 3)
    assert.equal(nuevo[0].cantidad, 5)
    assert.equal(nuevo[1].cantidad, 1)
    assert.equal(carrito[0].cantidad, 2)
})

test("agregar un producto nuevo lo añade al carrito", () => {
    const nuevo = agregarAlCarrito([], { idproducto: 7, nombre: "Queso" }, 2)
    assert.equal(nuevo.length, 1)
    assert.equal(nuevo[0].cantidad, 2)
})

test("totalUnidades suma las cantidades y detecta compra mayorista", () => {
    const carrito = [{ idproducto: 1, cantidad: 2 }, { idproducto: 2, cantidad: 12 }]
    assert.equal(totalUnidades(carrito), 14)
    assert.equal(totalUnidades([]), 0)
    assert.deepEqual(productosMayoristas(carrito), [{ idproducto: 2, cantidad: 12 }])
})
