import seed from '../../seed.json'
import { categories, purchaseTotals } from '../shop.js'

export const storageKey = 'web05.orgtech-shop'
const version = 1

function fail(field, message) {
  const error = new Error(message)
  error.field = field
  throw error
}

function positiveInteger(value) {
  return Number.isSafeInteger(value) && value > 0
}

function productFields(product) {
  const name = typeof product?.name === 'string' ? product.name.trim() : ''
  if (!name) fail('name', 'Укажите название товара.')
  if (!categories.includes(product?.category)) fail('category', 'Выберите вид товара.')
  if (!positiveInteger(product?.price)) fail('price', 'Введите цену в целых рублях больше нуля.')
  return { name, category: product.category, price: product.price }
}

function collectIds(records) {
  const ids = new Set()
  for (const record of records) {
    if (typeof record?.id !== 'string' || !record.id.trim() || ids.has(record.id)) {
      fail('id', 'В данных есть пустой или повторяющийся идентификатор.')
    }
    ids.add(record.id)
  }
  return ids
}

function validate(data) {
  if (data?.version !== version) fail('version', 'Эта версия данных не поддерживается.')
  if (!Array.isArray(data.products) || !Array.isArray(data.purchases)) {
    fail('data', 'В копии должны быть списки товаров и покупок.')
  }

  const productIds = collectIds(data.products)
  const productNames = new Set()
  for (const product of data.products) {
    const { name, category } = productFields(product)
    const key = category + ':' + name.toLocaleLowerCase('ru')
    if (productNames.has(key)) fail('name', 'В этом виде товаров уже есть такое название.')
    productNames.add(key)
  }

  collectIds(data.purchases)
  for (const purchase of data.purchases) {
    if (typeof purchase.date !== 'string' || !Number.isFinite(Date.parse(purchase.date)) ||
        typeof purchase.regularCustomer !== 'boolean' ||
        !Number.isInteger(purchase.discountPercent) ||
        purchase.discountPercent < 0 || purchase.discountPercent > 100) {
      fail('purchase', 'У сохраненной покупки неверная дата или скидка.')
    }
    if (!Array.isArray(purchase.items) || !purchase.items.length) {
      fail('items', 'В покупке должна быть хотя бы одна позиция.')
    }
    const seen = new Set()
    for (const item of purchase.items) {
      if (!productIds.has(item?.productId) || seen.has(item.productId)) {
        fail('productId', 'В покупке есть отсутствующий или повторяющийся товар.')
      }
      if (!positiveInteger(item.quantity) || !positiveInteger(item.price)) {
        fail('items', 'У позиции неверная цена или количество.')
      }
      seen.add(item.productId)
    }
    const { subtotal } = purchaseTotals(purchase.items, purchase.regularCustomer)
    if (!Number.isSafeInteger(subtotal * 100)) fail('items', 'Сумма покупки слишком велика.')
  }
}

function migrate(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return data
  if (data.version === undefined || data.version === 0) {
    return { ...data, version }
  }
  return data
}

function parseBackup(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    fail('json', 'Не удалось прочитать JSON. Проверьте файл резервной копии.')
  }
  data = migrate(data)
  validate(data)
  return data
}

function writeData(data) {
  validate(data)
  try {
    localStorage.setItem(storageKey, JSON.stringify(data))
  } catch (error) {
    if (error.name === 'QuotaExceededError') fail('storage', 'В localStorage закончилось место.')
    fail('storage', 'Хранилище браузера недоступно.')
  }
}

function readData() {
  let text
  try {
    text = localStorage.getItem(storageKey)
  } catch {
    fail('storage', 'Хранилище браузера недоступно.')
  }
  if (text !== null) return parseBackup(text)
  const data = structuredClone(seed)
  writeData(data)
  return data
}

export async function listData() {
  return readData()
}

export async function createProduct(fields) {
  const data = readData()
  const item = { id: crypto.randomUUID(), ...productFields(fields) }
  data.products.push(item)
  writeData(data)
  return item
}

export async function updateProduct(id, fields) {
  const data = readData()
  const index = data.products.findIndex(product => product.id === id)
  if (index === -1) fail('id', 'Товар уже удален.')
  const item = { id, ...productFields(fields) }
  data.products[index] = item
  writeData(data)
  return item
}

export async function removeProduct(id) {
  const data = readData()
  if (data.purchases.some(purchase => purchase.items.some(item => item.productId === id))) {
    fail('id', 'Товар входит в сохраненную покупку. Удаление недоступно.')
  }
  data.products = data.products.filter(product => product.id !== id)
  writeData(data)
}

export async function savePurchase(cart, regularCustomer) {
  const data = readData()
  const items = cart.map(({ productId, quantity }) => {
    const product = data.products.find(item => item.id === productId)
    if (!product) fail('productId', 'Один из товаров уже удален. Проверьте состав покупки.')
    return { productId, quantity, price: product.price }
  })
  const { percent } = purchaseTotals(items, regularCustomer)
  const purchase = {
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    regularCustomer,
    discountPercent: percent,
    items,
  }
  data.purchases.push(purchase)
  writeData(data)
}

export async function exportBackup() {
  return JSON.stringify(readData(), null, 2) + '\n'
}

export async function importBackup(text) {
  writeData(parseBackup(text))
}

export async function resetData() {
  const data = structuredClone(seed)
  writeData(data)
  return data
}
