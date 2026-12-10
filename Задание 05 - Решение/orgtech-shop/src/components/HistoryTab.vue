<script>
import { money, purchaseTotals } from '../shop.js'

export default {
  props: {
    products: { type: Array, required: true },
    purchases: { type: Array, required: true },
  },
  data() { return { selectedId: '' } },
  computed: {
    ordered() {
      return [...this.purchases].sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    },
    current() {
      return this.ordered.find(purchase => purchase.id === this.selectedId) ?? this.ordered[0]
    },
    summary() {
      const { items, regularCustomer, discountPercent } = this.current
      return purchaseTotals(items, regularCustomer, discountPercent)
    },
  },
  methods: {
    money,
    dateLabel(value) { return new Date(value).toLocaleString('ru-RU') },
    productName(id) { return this.products.find(product => product.id === id)?.name },
    purchaseTotal(purchase) {
      return purchaseTotals(purchase.items, purchase.regularCustomer, purchase.discountPercent).total
    },
  },
}
</script>

<template>
  <h2>История покупок</h2>
  <p v-show="!current">Сохраненных покупок пока нет.</p>
  <template v-if="current">
    <label for="saved-purchase">Сохраненная покупка</label>
    <select id="saved-purchase" v-bind:value="current.id" v-on:change="selectedId = $event.target.value">
      <option v-for="purchase in ordered" v-bind:key="purchase.id" v-bind:value="purchase.id">
        {{ dateLabel(purchase.date) }} - {{ money(purchaseTotal(purchase)) }}
      </option>
    </select>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Товар</th><th>Количество</th><th>Цена при покупке</th></tr></thead>
        <tbody>
          <tr v-for="item in current.items" v-bind:key="item.productId">
            <td>{{ productName(item.productId) }}</td><td>{{ item.quantity }}</td><td>{{ money(item.price) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <dl>
      <div><dt>Сумма до скидки</dt><dd>{{ money(summary.subtotal) }}</dd></div>
      <div><dt>Скидка ({{ summary.percent }}%)</dt><dd>{{ money(summary.discount) }}</dd></div>
      <div class="total"><dt>К оплате</dt><dd>{{ money(summary.total) }}</dd></div>
    </dl>
  </template>
</template>
