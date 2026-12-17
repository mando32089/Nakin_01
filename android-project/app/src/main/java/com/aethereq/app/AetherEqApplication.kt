package com.aethereq.app

import android.app.Application
import com.aethereq.app.data.repository.EqRepositoryImpl
import com.aethereq.app.settings.SettingsDataStore

class AetherEqApplication : Application() {
    lateinit var repository: EqRepositoryImpl
        private set

    override fun onCreate() {
        super.onCreate()
        repository = EqRepositoryImpl(SettingsDataStore(this))
    }
}
