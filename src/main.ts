import { createApp } from 'vue'
import router from './router'
import './style.css'
import App from './App.vue'
import vReveal from './directives/vReveal'

createApp(App).use(router).directive('reveal', vReveal).mount('#app')
