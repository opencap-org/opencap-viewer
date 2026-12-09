import axios from 'axios'
import Vue from 'vue'
import App from './App.vue'
import vuetify from './plugins/vuetify'
import router from '@/router'
import store from '@/store/store.js'
import 'roboto-fontface/css/roboto/roboto-fontface.css'
import '@mdi/font/css/materialdesignicons.css'
import '@/assets/scss/main.scss'

import registerFilters from './util/Filters';
registerFilters(Vue)

// vee-validate 3
import { ValidationProvider, ValidationObserver, extend } from "vee-validate";
import { required, confirmed, min, email, alpha_dash } from "vee-validate/dist/rules";
import { digits } from "vee-validate/dist/rules";

// fa-icons
import '@fortawesome/fontawesome-free/css/all.css';

import VueSocialSharing from 'vue-social-sharing'

Vue.use(VueSocialSharing);

// Add rules
extend('required', required)
extend('confirmed', confirmed)
extend('min', min)
extend('email', email)
extend('alpha_dash', alpha_dash)
extend('digits', {
  ...digits,
  message: 'Must be exactly 6 digits.'
})

// Custom rules
extend('no_spaces', {
  validate (value) {
    if (typeof value !== 'string') return false
    return value.indexOf(' ') < 0
  },
  message: 'Spaces not allowed'
})
extend('alpha_dash_custom', {
  validate (value) {
    if (typeof value !== 'string') return false
    var regexp = /^[a-zA-Z0-9-_]+$/;
    return regexp.test(value)
  },
  message: 'Only alphanumeric, hyphen and underscore characters allowed.'
})
extend('unique_trial_name', {
  validate (value, { trials, ignore_name }) {
    let trial_names = trials.map(trial => trial.name)
    if (ignore_name && value === ignore_name) {
      return true
    }
    return trial_names.indexOf(value) === -1
  },
  params: ['trials', 'ignore_name'],
  message: 'A trial with this name already exists in the session. Please choose a different name.'
})

Vue.component("ValidationProvider", ValidationProvider);
Vue.component("ValidationObserver", ValidationObserver);

Vue.config.productionTip = false

axios.defaults.baseURL = process.env.VUE_APP_API_SERVER //"https://api.opencap.ai/"
// axios.defaults.baseURL = "http://34.219.192.107/"
// axios.defaults.baseURL = "http://localhost:8000/"

// Disable native history restoration before the async app bootstrap. In
// particular, Mobile Safari can otherwise restore a stale scroll position
// after the routed content has rendered beneath the fixed app bar.
if ('scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual'
}

store.dispatch('auth/checkToken').catch(() => {}).finally(() => {
  new Vue({
    vuetify,
    router,
    store,
    render: h => h(App)
  }).$mount('#app')  
})
