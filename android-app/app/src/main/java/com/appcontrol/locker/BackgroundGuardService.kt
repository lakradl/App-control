package com.appcontrol.locker

import android.app.ActivityManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat

class BackgroundGuardService : Service() {

    private val handler = Handler(Looper.getMainLooper())
    private lateinit var store: RuleStore

    private val sweepRunnable = object : Runnable {
        override fun run() {
            if (store.isMasterEnabled() && store.isBackgroundMonitorEnabled()) {
                enforceBackgroundBlocks()
            }
            handler.postDelayed(this, SWEEP_INTERVAL_MS)
        }
    }

    override fun onCreate() {
        super.onCreate()
        store = RuleStore(this)
        createChannel()
        val notification = buildNotification()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
        handler.post(sweepRunnable)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_SWEEP_NOW) {
            enforceBackgroundBlocks()
        }
        return START_STICKY
    }

    override fun onDestroy() {
        handler.removeCallbacks(sweepRunnable)
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun enforceBackgroundBlocks() {
        val blockedPackages = store.getAllManagedBlockedPackages()
        if (blockedPackages.isEmpty()) return

        val am = getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager ?: return
        val recentActive = getRecentlyActivePackages()

        for (pkg in blockedPackages) {
            if (store.isTemporarilyAllowed(pkg) || store.isAllowedOnceActive(pkg)) {
                continue
            }
            am.killBackgroundProcesses(pkg)
            if (recentActive.contains(pkg)) {
                val appName = resolveAppName(pkg)
                store.recordBackgroundBlock(pkg, appName)
            }
        }
    }

    private fun getRecentlyActivePackages(): Set<String> {
        if (!PermissionHelper.hasUsageAccess(this)) return emptySet()
        val usm = getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager
            ?: return emptySet()
        val end = System.currentTimeMillis()
        val start = end - SWEEP_INTERVAL_MS
        val stats = usm.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, start, end)
            ?: return emptySet()
        return stats
            .filter { it.lastTimeUsed >= start }
            .map { it.packageName }
            .toSet()
    }

    private fun resolveAppName(pkg: String): String {
        return try {
            val info = packageManager.getApplicationInfo(pkg, 0)
            packageManager.getApplicationLabel(info).toString()
        } catch (_: Exception) {
            pkg
        }
    }

    private fun createChannel() {
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val channel = NotificationChannel(
            CHANNEL_ID,
            "App Control Background Guard",
            NotificationManager.IMPORTANCE_LOW
        ).apply {
            description = "Keeps blocked and denied apps from running in the background."
        }
        manager.createNotificationChannel(channel)
    }

    private fun buildNotification(): Notification {
        val launchIntent = Intent(this, MainActivity::class.java)
        val pendingIntent = PendingIntent.getActivity(
            this,
            0,
            launchIntent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("App Control Active")
            .setContentText("Monitoring foreground and background app rules")
            .setSmallIcon(R.drawable.ic_launcher_foreground)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .build()
    }

    companion object {
        private const val CHANNEL_ID = "app_control_guard"
        private const val NOTIFICATION_ID = 1001
        private const val SWEEP_INTERVAL_MS = 15_000L
        const val ACTION_SWEEP_NOW = "com.appcontrol.locker.SWEEP_NOW"
    }
}
