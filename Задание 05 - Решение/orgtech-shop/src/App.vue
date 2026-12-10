<script>
import CatalogTab from './components/CatalogTab.vue'
import PurchaseTab from './components/PurchaseTab.vue'
import HistoryTab from './components/HistoryTab.vue'
import DataTab from './components/DataTab.vue'
import HelpTab from './components/HelpTab.vue'
import { listData, storageKey } from './storage/repository.js'

export default {
  components: { CatalogTab, PurchaseTab, HistoryTab, DataTab, HelpTab },
  data() {
    return {
      tabs: ['Каталог', 'Покупка', 'История', 'Данные', 'Справка'],
      tab: 'Каталог',
      products: [],
      purchases: [],
      ready: false,
      loadError: '',
    }
  },
  mounted() {
    this.refresh()
    window.addEventListener('storage', this.onStorage)
  },
  beforeUnmount() {
    window.removeEventListener('storage', this.onStorage)
  },
  methods: {
    async refresh() {
      try {
        const data = await listData()
        this.products = data.products
        this.purchases = data.purchases
        this.loadError = ''
        this.ready = true
      } catch (error) {
        this.ready = false
        this.loadError = error.message
      }
    },
    onStorage(event) {
      if (event.key === storageKey || event.key === null) this.refresh()
    },
  },
}
</script>

<template>
  <h1>Магазин оргтехники</h1>
  <main>
    <nav class="tabs" aria-label="Разделы магазина">
      <button v-for="name in tabs" v-bind:key="name" v-on:click="tab = name"
        v-bind:aria-current="tab === name ? 'page' : null">{{ name }}</button>
    </nav>
    <p v-show="loadError" role="alert" class="error">
      {{ loadError }} На вкладке «Данные» можно загрузить копию или сбросить данные.
    </p>
    <template v-if="ready">
      <section v-show="tab === 'Каталог'">
        <CatalogTab v-bind:products="products" v-on:changed="refresh" />
      </section>
      <section v-show="tab === 'Покупка'">
        <PurchaseTab v-bind:products="products" v-on:changed="refresh" />
      </section>
      <section v-show="tab === 'История'">
        <HistoryTab v-bind:products="products" v-bind:purchases="purchases" />
      </section>
    </template>
    <section v-show="tab === 'Данные'"><DataTab v-on:changed="refresh" /></section>
    <section v-show="tab === 'Справка'"><HelpTab /></section>
  </main>
</template>
