package com.appcontrol.locker

import android.app.AppOpsManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.os.Process
import android.provider.Settings
import android.text.TextUtils
import androidx.core.app.NotificationManagerCompat

data class PermissionStatus(
    val title: String,
    val description: String,
    val granted: Boolean,
    val openSettings: () -> Unit
)

object PermissionHelper {

    fun hasUsageAccess(context: Context): Boolean {
        val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as? AppOpsManager
            ?: return false
        val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            appOps.unsafeCheckOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.packageName
            )
        } else {
            @Suppress("DEPRECATION")
            appOps.checkOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.packageName
            )
        }
        return mode == AppOpsManager.MODE_ALLOWED
    }

    fun hasOverlayPermission(context: Context): Boolean =
        Settings.canDrawOverlays(context)

    fun hasAccessibilityEnabled(context: Context): Boolean {
        val expected = ComponentName(context, AppMonitorService::class.java).flattenToString()
        val enabled = Settings.Secure.getString(
            context.contentResolver,
            Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
        ) ?: return false
        val splitter = TextUtils.SimpleStringSplitter(':')
        splitter.setString(enabled)
        while (splitter.hasNext()) {
            if (splitter.next().equals(expected, ignoreCase = true)) {
                return true
            }
        }
        return false
    }

    fun hasNotificationsEnabled(context: Context): Boolean =
        NotificationManagerCompat.from(context).areNotificationsEnabled()

    fun hasBatteryOptimizationIgnored(context: Context): Boolean {
        val pm = context.getSystemService(Context.POWER_SERVICE) as? PowerManager
            ?: return false
        return pm.isIgnoringBatteryOptimizations(context.packageName)
    }

    fun getAllPermissions(context: Context): List<PermissionStatus> = listOf(
        PermissionStatus(
            title = "Usage Access",
            description = "Detects when a protected app moves to the foreground.",
            granted = hasUsageAccess(context),
            openSettings = {
                safeStart(context, Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))
            }
        ),
        PermissionStatus(
            title = "Display Over Other Apps",
            description = "Shows the full-screen lock prompt above locked apps.",
            granted = hasOverlayPermission(context),
            openSettings = {
                val intent = Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:${context.packageName}")
                )
                safeStart(context, intent)
            }
        ),
        PermissionStatus(
            title = "Accessibility Service",
            description = "Enforces real-time app launch interception reliably.",
            granted = hasAccessibilityEnabled(context),
            openSettings = {
                safeStart(context, Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
            }
        ),
        PermissionStatus(
            title = "Notifications",
            description = "Displays protection status and background guard service.",
            granted = hasNotificationsEnabled(context),
            openSettings = {
                val intent = Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).apply {
                    putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
                }
                safeStart(context, intent)
            }
        ),
        PermissionStatus(
            title = "Battery Optimisation",
            description = "Prevents Android from pausing App Control in the background.",
            granted = hasBatteryOptimizationIgnored(context),
            openSettings = {
                val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
                    data = Uri.parse("package:${context.packageName}")
                }
                safeStart(
                    context,
                    intent,
                    fallback = Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
                )
            }
        )
    )

    private fun safeStart(context: Context, primary: Intent, fallback: Intent? = null) {
        try {
            primary.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(primary)
        } catch (_: Exception) {
            if (fallback != null) {
                try {
                    fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    context.startActivity(fallback)
                } catch (_: Exception) {
                }
            }
        }
    }
}
