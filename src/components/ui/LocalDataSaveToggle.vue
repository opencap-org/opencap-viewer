<template>
  <div :class="{ 'toggle-menu-root': menu }">
    <v-tooltip bottom :disabled="menu">
      <template v-slot:activator="{ on, attrs }">
        <div
          class="local-data-save-toggle"
          :class="{
            'local-data-save-toggle--disabled': isDisabled,
            'local-data-save-toggle--on': saveDataLocally,
            'local-data-save-toggle--menu': menu
          }"
          role="switch"
          tabindex="0"
          :aria-checked="String(saveDataLocally)"
          v-bind="attrs"
          v-on="on"
          @click="requestToggle"
          @keydown.enter.prevent="requestToggle"
          @keydown.space.prevent="requestToggle">
          <v-icon small class="local-data-save-toggle__icon">mdi-content-save-outline</v-icon>
          <span class="local-data-save-toggle__label">Save on phone</span>
          <v-switch
            :input-value="saveDataLocally"
            class="local-data-save-toggle__switch"
            color="blue lighten-1"
            dense
            inset
            hide-details
            readonly
            :aria-label="ariaLabel"
            :disabled="isDisabled || saving"
            @click.native.stop.prevent="requestToggle" />
        </div>
      </template>
      <span>{{ tooltipText }}</span>
    </v-tooltip>

    <v-dialog
      v-model="confirmDialog"
      content-class="app-dialog local-save-dialog"
      attach=".v-application"
      max-width="520"
      :retain-focus="false"
      @input="onConfirmDialogInput"
      @click:outside="cancelLocalSave">
      <v-card>
        <v-card-title class="local-save-dialog__title">
          Save data on phone only?
        </v-card-title>

        <v-card-text>
          <p class="mb-2">
            The data will be saved only on the recording phone(s), not on this computer and not in the cloud during recording.
          </p>
          <p class="mb-2">
            Make sure each recording phone has the OpenCap iOS app version 2.1.2 or later. Save on phone was added in that version.
          </p>
          <p class="mb-2">
            You will need to upload the videos from the iOS app on the phone(s) before OpenCap can process the data and show results.
          </p>
          <p class="mb-0 local-save-dialog__recommendation">
            Use this when you want to record first and upload the videos later, typically when internet connection is slow.
          </p>
        </v-card-text>

        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn text :disabled="saving" @click="cancelLocalSave">Cancel</v-btn>
          <v-btn
            color="blue darken-1"
            text
            :disabled="saving"
            @click="confirmLocalSave">
            <v-progress-circular
              v-if="saving"
              indeterminate
              class="mr-2"
              color="grey"
              size="14"
              width="2" />
            Save on phone
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
import axios from 'axios'
import { mapState } from 'vuex'
import { apiError } from '@/util/ErrorMessage.js'

export default {
  name: 'LocalDataSaveToggle',
  props: {
    menu: {
      type: Boolean,
      default: false
    }
  },
  data () {
    return {
      saveDataLocally: false,
      lastSavedValue: false,
      loadingPreference: false,
      saving: false,
      confirmDialog: false,
      preferenceRequestId: 0
    }
  },
  computed: {
    ...mapState({
      session: state => state.data.session,
      activeCaptureBusy: state => state.data.activeCaptureBusy
    }),
    isDisabled () {
      return !this.hasSession || this.loadingPreference || this.activeCaptureBusy
    },
    ariaLabel () {
      return 'Save recording data on the phone'
    },
    hasSession () {
      return !!this.session?.id
    },
    saveLocalUrl () {
      return this.hasSession ? `/sessions/${this.session.id}/save_local/` : null
    },
    tooltipText () {
      if (!this.hasSession) return 'Session must load before changing local data storage.'
      if (this.loadingPreference) return 'Loading phone save setting.'
      if (this.activeCaptureBusy) return 'Cannot change while recording or uploading.'
      return this.saveDataLocally
        ? 'Recording data will be saved only on the recording phone.'
        : 'Recording data will upload normally instead of being saved only on the phone.'
    }
  },
  watch: {
    'session.id' () {
      this.loadPreference()
    }
  },
  mounted () {
    this.loadPreference()
  },
  methods: {
    parseSaveLocal (value) {
      if (value === true || value === '') return true
      if (value === false || value == null) return false
      return ['true', '1', 'yes', 'on'].includes(String(value).toLowerCase())
    },
    async loadPreference () {
      const sessionId = this.session?.id
      const currentRequestId = this.preferenceRequestId + 1
      this.preferenceRequestId = currentRequestId

      if (!sessionId) {
        this.saveDataLocally = false
        this.lastSavedValue = false
        return
      }

      this.loadingPreference = true

      try {
        const res = await axios.get(`/sessions/${sessionId}/save_local/`)
        if (this.preferenceRequestId !== currentRequestId) return

        const saveLocal = this.parseSaveLocal(res.data.save_local)
        this.saveDataLocally = saveLocal
        this.lastSavedValue = saveLocal
      } catch (error) {
        if (this.preferenceRequestId !== currentRequestId) return

        const sessionPreference = this.getSessionPreference()
        const fallbackValue = sessionPreference !== null ? sessionPreference : false
        this.saveDataLocally = fallbackValue
        this.lastSavedValue = fallbackValue
      } finally {
        if (this.preferenceRequestId === currentRequestId) {
          this.loadingPreference = false
        }
      }
    },
    getSessionPreference () {
      if (!this.session) return null
      if (typeof this.session.save_local !== 'undefined') {
        return this.parseSaveLocal(this.session.save_local)
      }
      if (typeof this.session.saveLocal !== 'undefined') {
        return this.parseSaveLocal(this.session.saveLocal)
      }
      if (typeof this.session.save_data_locally !== 'undefined') {
        return this.parseSaveLocal(this.session.save_data_locally)
      }
      if (typeof this.session.saveDataLocally !== 'undefined') {
        return this.parseSaveLocal(this.session.saveDataLocally)
      }

      return null
    },
    async requestToggle () {
      if (this.isDisabled || this.saving) return

      if (!this.saveDataLocally) {
        this.confirmDialog = true
        return
      }

      await this.applyPreference(false)
    },
    async applyPreference (nextValue) {
      const previousValue = this.lastSavedValue
      this.saveDataLocally = nextValue
      this.saving = true
      try {
        const savedValue = await this.savePreference(nextValue)
        this.saveDataLocally = savedValue
        this.lastSavedValue = savedValue
        return true
      } catch (error) {
        this.saveDataLocally = previousValue
        apiError('Could not update local data storage setting. Please try again.')
        return false
      } finally {
        this.saving = false
      }
    },
    cancelLocalSave () {
      if (this.saving) return

      this.confirmDialog = false
      this.saveDataLocally = this.lastSavedValue
    },
    onConfirmDialogInput (isOpen) {
      if (!isOpen) this.cancelLocalSave()
    },
    async confirmLocalSave () {
      const saved = await this.applyPreference(true)
      if (saved) this.confirmDialog = false
    },
    async savePreference (value) {
      const res = await axios.patch(this.saveLocalUrl, {
        save_local: Boolean(value)
      })

      this.$emit('change', {
        sessionId: this.session?.id,
        saveLocal: this.parseSaveLocal(res.data.save_local),
        saveDataLocally: this.parseSaveLocal(res.data.save_local)
      })

      return this.parseSaveLocal(res.data.save_local)
    }
  }
}
</script>

<style lang="scss" scoped>
.toggle-menu-root {
  width: 100%;
}

.toggle-menu-root ::v-deep > span {
  display: block;
  width: 100%;
}

.local-data-save-toggle {
  align-items: center;
  border: 1px solid var(--app-bar-border, rgba(255, 255, 255, 0.16));
  border-radius: 8px;
  color: var(--app-bar-text, rgba(255, 255, 255, 0.86));
  display: inline-flex;
  gap: 6px;
  height: 32px;
  min-width: 148px;
  padding: 0 8px;
  white-space: nowrap;
}

.local-data-save-toggle--menu {
  width: 100%;
  min-width: 0;
  height: 44px;
  border: none;
  justify-content: flex-start;
  padding: 0 8px;
  box-sizing: border-box;
}

.local-data-save-toggle--menu .local-data-save-toggle__label {
  flex: 1 1 auto;
  font-size: 0.875rem;
  font-weight: 500;
}

.local-data-save-toggle--menu .local-data-save-toggle__switch {
  margin-left: auto;
}

.local-data-save-toggle--on {
  color: var(--app-bar-text, rgba(255, 255, 255, 0.86));
}

.local-data-save-toggle--on::v-deep .v-input--switch__track {
  background-color: green !important;
  border-color: green !important;
  color: green !important;
  opacity: 0.28;
}

.local-data-save-toggle--on::v-deep .v-input--switch__thumb {
  background-color: green !important;
  border-color: green !important;
  color: green !important;
}

.local-data-save-toggle--disabled {
  opacity: 0.62;
}

.local-data-save-toggle__icon {
  color: currentColor;
  flex: 0 0 auto;
}

.local-data-save-toggle__label {
  font-size: 0.78rem;
  font-weight: 600;
  line-height: 1;
}

.local-data-save-toggle__switch {
  flex: 0 0 auto;
}

.local-data-save-toggle ::v-deep .v-input {
  margin-top: 0;
  padding-top: 0;
}

.local-data-save-toggle ::v-deep .v-input__slot {
  margin-bottom: 0;
}

.local-data-save-toggle ::v-deep .v-input--selection-controls__input {
  margin-right: 0;
}

.local-data-save-toggle ::v-deep .v-messages {
  display: none;
}

@media (max-width: 599px) {
  .local-data-save-toggle:not(.local-data-save-toggle--menu) {
    gap: 4px;
    height: 30px;
    min-width: 138px;
    padding: 0 4px;
  }

  .local-data-save-toggle:not(.local-data-save-toggle--menu) .local-data-save-toggle__label {
    font-size: 0.72rem;
  }
}

.local-save-dialog__title {
  word-break: normal;
}

.local-save-dialog__recommendation {
  color: var(--app-text-muted);
  font-weight: 600;
}
</style>
