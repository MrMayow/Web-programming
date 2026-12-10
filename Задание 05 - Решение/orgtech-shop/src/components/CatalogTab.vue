<script>
import { categories, money } from '../shop.js'
import { createProduct, updateProduct, removeProduct } from '../storage/repository.js'

export default {
  props: { products: { type: Array, required: true } },
  emits: ['changed'],
  data() {
    return {
      categories, filter: '', selectedId: '',
      form: { name: '', category: '', price: '' },
      message: '', isError: false,
    }
  },
  computed: {
    visibleProducts() {
      return this.products.filter(product => !this.filter || product.category === this.filter)
    },
  },
  watch: {
    products(products, previousProducts) {
      if (!this.selectedId) return
      const product = products.find(item => item.id === this.selectedId)
      if (!product) {
        this.newProduct()
        return
      }

      const previous = previousProducts.find(item => item.id === this.selectedId)
      if (!previous) return

      for (const field of ['name', 'category', 'price']) {
        if (this.form[field] === previous[field]) this.form[field] = product[field]
      }
      if (this.filter && product.category !== previous.category) {
        this.filter = product.category
      }
    },
  },
  methods: {
    money,
    newProduct() {
      this.selectedId = ''
      this.form = { name: '', category: this.filter, price: '' }
      this.message = ''
    },
    openProduct() {
      const product = this.products.find(item => item.id === this.selectedId)
      if (product) this.form = { ...product }
      this.message = ''
    },
    async save() {
      const editing = Boolean(this.selectedId)
      try {
        const item = editing
          ? await updateProduct(this.selectedId, this.form)
          : await createProduct(this.form)
        if (this.filter) this.filter = item.category
        this.selectedId = item.id
        this.form = { ...item }
        this.message = editing ? 'Изменения сохранены.' : 'Товар добавлен.'
        this.isError = false
        this.$emit('changed')
      } catch (error) {
        this.message = error.message
        this.isError = true
      }
    },
    async remove() {
      if (!window.confirm('Удалить выбранный товар?')) return
      try {
        await removeProduct(this.selectedId)
        this.newProduct()
        this.message = 'Товар удален.'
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
  <h2>Каталог</h2>
  <label for="category-filter">Категория каталога</label>
  <select id="category-filter" v-model="filter" v-on:change="newProduct">
    <option value="">Все виды</option>
    <option v-for="category in categories" v-bind:key="category">{{ category }}</option>
  </select>
  <label for="catalog-product">Товар</label>
  <select id="catalog-product" size="5" v-model="selectedId" v-on:change="openProduct">
    <option v-for="product in visibleProducts" v-bind:key="product.id" v-bind:value="product.id">
      {{ product.name }} - {{ money(product.price) }}
    </option>
  </select>
  <p v-show="visibleProducts.length === 0">В выбранной категории пока нет товаров.</p>
  <form v-on:submit.prevent="save">
    <h2>{{ selectedId ? 'Карточка товара' : 'Новый товар' }}</h2>
    <label for="product-name">Название</label>
    <input id="product-name" v-model.trim="form.name" required>
    <label for="product-category">Вид товара</label>
    <select id="product-category" v-model="form.category" required>
      <option disabled value="">Выберите вид</option>
      <option v-for="category in categories" v-bind:key="category">{{ category }}</option>
    </select>
    <label for="product-price">Цена, ₽</label>
    <input id="product-price" type="number" min="1" step="1" v-model.number="form.price" required>
    <div class="actions">
      <template v-if="selectedId">
        <button type="submit">Сохранить товар</button>
        <button type="button" v-on:click="remove">Удалить товар</button>
        <button type="button" v-on:click="newProduct">Новый товар</button>
      </template>
      <button v-else type="submit">Добавить товар</button>
    </div>
    <p v-show="message" role="status" v-bind:class="{ error: isError }">{{ message }}</p>
  </form>
</template>
