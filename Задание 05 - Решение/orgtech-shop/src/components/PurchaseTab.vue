<script>
import { categories, money, purchaseTotals } from '../shop.js'
import { savePurchase } from '../storage/repository.js'

export default {
  props: { products: { type: Array, required: true } },
  emits: ['changed'],
  data() {
    return {
      productId: '', quantity: 1, cart: [], budget: 30000,
      regularCustomer: false, message: '', isError: false,
    }
  },
  computed: {
    groupedProducts() {
      return categories
        .map(category => ({
          category,
          items: this.products.filter(product => product.category === category),
        }))
        .filter(group => group.items.length > 0)
    },
    items() {
      return this.cart.map(item => {
        const product = this.products.find(product => product.id === item.productId)
        return { ...item, name: product?.name ?? 'Товар удален', price: product?.price ?? 0, missing: !product }
      })
    },
    summary() {
      return purchaseTotals(this.items, this.regularCustomer)
    },
    difference() {
      return typeof this.budget === 'number' && this.budget >= 0
        ? this.budget - this.summary.total : null
    },
    canSave() {
      return this.items.length > 0 && !this.items.some(item => item.missing)
    },
  },
  methods: {
    money,
    addItem() {
      const item = this.cart.find(item => item.productId === this.productId)
      if (item) item.quantity += this.quantity
      else this.cart.push({ productId: this.productId, quantity: this.quantity })
      this.quantity = 1
      this.message = ''
    },
    removeItem(id) {
      this.cart = this.cart.filter(item => item.productId !== id)
    },
    async save() {
      try {
        await savePurchase(this.cart, this.regularCustomer)
        this.cart = []
        this.regularCustomer = false
        this.message = 'Покупка сохранена.'
        this.isError = false
        this.$emit('changed')
      } catch (error) {
        this.message = error.message
        this.isError = true
      }
    },
  },
}
</script>

<template>
  <h2>Подбор покупки</h2>
  <form v-on:submit.prevent="addItem">
    <label for="purchase-product">Товар для покупки</label>
    <select id="purchase-product" v-model="productId" required>
      <option value="" disabled>Выберите товар</option>
      <optgroup v-for="group in groupedProducts" v-bind:key="group.category" v-bind:label="group.category">
        <option v-for="product in group.items" v-bind:key="product.id" v-bind:value="product.id">
          {{ product.name }} - {{ money(product.price) }}
        </option>
      </optgroup>
    </select>
    <label for="quantity">Количество</label>
    <input id="quantity" type="number" min="1" step="1" v-model.number="quantity" required>
    <button type="submit">Добавить позицию</button>
  </form>
  <div class="table-wrap">
    <table>
      <thead><tr><th>Товар</th><th>Кол-во</th><th>Сумма</th><th>Действие</th></tr></thead>
      <tbody>
        <tr v-show="!items.length"><td colspan="4">Добавьте первую позицию.</td></tr>
        <tr v-for="item in items" v-bind:key="item.productId">
          <td>{{ item.name }}</td><td>{{ item.quantity }}</td>
          <td>{{ money(item.price * item.quantity) }}</td>
          <td><button type="button" v-on:click="removeItem(item.productId)">Убрать</button></td>
        </tr>
      </tbody>
    </table>
  </div>
  <h2>Расчет</h2>
  <label for="budget">Бюджет, ₽</label>
  <input id="budget" type="number" min="0" step="1" v-model.number="budget">
  <label><input type="checkbox" v-model="regularCustomer"> Постоянный клиент</label>
  <dl>
    <div><dt>Сумма до скидки</dt><dd>{{ money(summary.subtotal) }}</dd></div>
    <div><dt>Скидка ({{ summary.percent }}%)</dt><dd>{{ money(summary.discount) }}</dd></div>
    <div class="total"><dt>К оплате</dt><dd>{{ money(summary.total) }}</dd></div>
    <template v-if="difference !== null">
      <div>
        <dt>{{ difference >= 0 ? 'Остаток бюджета' : 'Превышение бюджета' }}</dt>
        <dd>{{ money(Math.abs(difference)) }}</dd>
      </div>
    </template>
  </dl>
  <p v-show="items.some(item => item.missing)" class="error">Уберите из покупки удаленный товар.</p>
  <button type="button" v-bind:disabled="!canSave" v-on:click="save">Сохранить покупку</button>
  <p v-show="message" role="status" v-bind:class="{ error: isError }">{{ message }}</p>
</template>
