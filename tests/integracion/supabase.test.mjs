/* Pruebas de integración contra Supabase (punto 3).
   Las del visitante no necesitan cuenta. Las de la cuenta de prueba se saltan si no están los secrets. */
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..", "..")
const main = readFileSync(join(raiz, "js/main.js"), "utf8")
const URL_BASE = main.match(/SUPABASE_URL = "([^"]+)"/)[1]
const CLAVE = main.match(/SUPABASE_CLAVE = "([^"]+)"/)[1]

const consultar = (ruta, token) => fetch(`${URL_BASE}/rest/v1/${ruta}`, {
    headers: token ? { apikey: CLAVE, Authorization: `Bearer ${token}` } : { apikey: CLAVE }
})

/* La consulta debe fallar por permisos, o no devolver ninguna fila */
const sinDatos = async (respuesta) => {
    if (respuesta.status === 200) assert.deepEqual(await respuesta.json(), [])
    else assert.ok([401, 403, 404].includes(respuesta.status), `estado inesperado: ${respuesta.status}`)
}

const hayCuenta = Boolean(process.env.SUPABASE_TEST_EMAIL && process.env.SUPABASE_TEST_PASSWORD)

const iniciarSesion = () => fetch(`${URL_BASE}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: CLAVE, "Content-Type": "application/json" },
    body: JSON.stringify({ email: process.env.SUPABASE_TEST_EMAIL, password: process.env.SUPABASE_TEST_PASSWORD })
})

test("el visitante lee las categorías del catálogo (200)", async () => {
    const respuesta = await consultar("categorias_con_total?select=idcategoria,nombre,total")
    assert.equal(respuesta.status, 200)
    const datos = await respuesta.json()
    assert.ok(Array.isArray(datos) && datos.length > 0, "no hay categorías")
})

test("el visitante lee los productos del catálogo (200)", async () => {
    const respuesta = await consultar("productos?select=idproducto,nombre,precio,stock&limit=5")
    assert.equal(respuesta.status, 200)
    assert.ok((await respuesta.json()).length > 0, "no hay productos")
})

test("el visitante no puede leer los pedidos", async () => {
    await sinDatos(await consultar("pedidos?select=idpedido&limit=1"))
})

test("el visitante no puede leer productos_admin", async () => {
    await sinDatos(await consultar("productos_admin?select=idproducto&limit=1"))
})

test("el visitante no puede leer la columna costo (401)", async () => {
    const respuesta = await consultar("productos?select=costo&limit=1")
    assert.ok([401, 403].includes(respuesta.status), `estado: ${respuesta.status}`)
})

test("la cuenta de prueba inicia sesión", { skip: !hayCuenta && "faltan los secrets de la cuenta de prueba" }, async () => {
    const respuesta = await iniciarSesion()
    assert.equal(respuesta.status, 200)
    assert.ok((await respuesta.json()).access_token, "no llegó el token")
})

test("el cliente de prueba solo ve sus propios pedidos", { skip: !hayCuenta && "faltan los secrets de la cuenta de prueba" }, async () => {
    const sesion = await (await iniciarSesion()).json()
    const respuesta = await consultar("pedidos?select=idusuario", sesion.access_token)
    assert.equal(respuesta.status, 200)
    for (const pedido of await respuesta.json()) assert.equal(pedido.idusuario, sesion.user.id)
})
