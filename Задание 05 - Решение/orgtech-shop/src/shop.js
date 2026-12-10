export const categories = ['Принтеры', 'МФУ', 'Сканеры', 'Комплектующие', 'Расходные материалы']
export const discountThreshold = 30000
export const discountRate = 10

const rubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
})

export function money(value) {
  return rubles.format(value)
}

export function purchaseTotals(items, regularCustomer, savedPercent) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const eligible = regularCustomer || subtotal >= discountThreshold
  const percent = savedPercent ?? (eligible ? discountRate : 0)
  const discountKopecks = subtotal * percent

  return {
    subtotal,
    percent,
    discount: discountKopecks / 100,
    total: (subtotal * 100 - discountKopecks) / 100,
  }
}
