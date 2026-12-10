<script>
import { exportBackup, importBackup, resetData } from '../storage/repository.js'

export default {
  emits: ['changed'],
  data() { return { message: '', isError: false } },
  methods: {
    async download() {
      try {
        const text = await exportBackup()
        const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
        const today = new Date()
        const date = [
          today.getFullYear(),
          String(today.getMonth() + 1).padStart(2, '0'),
          String(today.getDate()).padStart(2, '0'),
        ].join('-')
        const link = document.createElement('a')
        link.href = url
        link.download = 'backup-' + date + '.json'
        link.click()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
        this.message = 'Резервная копия выгружена.'
        this.isError = false
      } catch (error) {
        this.message = error.message
        this.isError = true
      }
    },
    async restore(event) {
      const input = event.target
      const file = input.files[0]
      if (!file) return
      try {
        if (!window.confirm('Заменить текущие данные выбранной резервной копией?')) return
        await importBackup(await file.text())
        this.message = 'Данные восстановлены.'
        this.isError = false
        this.$emit('changed')
      } catch (error) {
        this.message = error.message
        this.isError = true
      } finally {
        input.value = ''
      }
    },
    async reset() {
      if (!window.confirm('Сбросить каталог и историю к начальному набору?')) return
      try {
        await resetData()
        this.message = 'Загружены начальные данные.'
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
  <h2>Резервная копия</h2>
  <p>В копию входят товары и сохраненные покупки.</p>
  <div class="actions">
    <button type="button" v-on:click="download">Выгрузить JSON</button>
    <button type="button" v-on:click="reset">Сбросить к начальным данным</button>
  </div>
  <label for="backup-file">Загрузить резервную копию</label>
  <input id="backup-file" type="file" accept=".json,application/json" v-on:change="restore">
  <p v-show="message" role="status" v-bind:class="{ error: isError }">{{ message }}</p>
</template>
