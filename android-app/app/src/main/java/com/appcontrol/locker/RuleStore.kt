package com.appcontrol.locker

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject

enum class AppRule(val label: String) {
    ALWAYS_ALLOW("Always Allow"),
    ALWAYS_ASK("Always Ask"),
    BLOCKED("Blocked")
}

data class ActivityLogEntry(
    val timestamp: Long,
    val message: String
)

class RuleStore(context: Context) {

    private val prefs: SharedPreferences =
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun getPin(): String? = prefs.getString(KEY_PIN, null)

    fun setPin(pin: String, isChange: Boolean) {
        prefs.edit().putString(KEY_PIN, pin).apply()
        addActivity(if (isChange) "Changed 4-digit security PIN" else "Created 4-digit security PIN")
    }

    fun isMasterEnabled(): Boolean = prefs.getBoolean(KEY_MASTER_ENABLED, true)

    fun setMasterEnabled(enabled: Boolean) {
        prefs.edit().putBoolean(KEY_MASTER_ENABLED, enabled).apply()
        addActivity(
            if (enabled) "Turned App Control protection ON"
            else "Paused App Control protection"
        )
    }

    fun isBackgroundMonitorEnabled(): Boolean = prefs.getBoolean(KEY_BG_MONITOR, true)

    fun setBackgroundMonitorEnabled(enabled: Boolean) {
        prefs.edit().putBoolean(KEY_BG_MONITOR, enabled).apply()
        addActivity(
            if (enabled) "Turned Background Monitor ON"
            else "Paused Background Monitor"
        )
    }

    fun getRule(packageName: String): AppRule {
        val raw = prefs.getString(KEY_RULE_PREFIX + packageName, null)
        return try {
            if (raw != null) AppRule.valueOf(raw) else AppRule.ALWAYS_ALLOW
        } catch (_: IllegalArgumentException) {
            AppRule.ALWAYS_ALLOW
        }
    }

    fun setRule(packageName: String, appName: String, rule: AppRule) {
        val editor = prefs.edit().putString(KEY_RULE_PREFIX + packageName, rule.name)
        if (rule == AppRule.ALWAYS_ALLOW) {
            editor.remove(KEY_TEMP_PREFIX + packageName)
            editor.remove(KEY_DENIED_PREFIX + packageName)
        }
        editor.apply()
        addActivity("Changed $appName rule to ${rule.label}")
    }

    fun isDenied(packageName: String): Boolean =
        prefs.getBoolean(KEY_DENIED_PREFIX + packageName, false)

    fun isBackgroundRestricted(packageName: String): Boolean =
        getRule(packageName) == AppRule.BLOCKED || isDenied(packageName)

    fun getTempAllowedUntil(packageName: String): Long =
        prefs.getLong(KEY_TEMP_PREFIX + packageName, 0L)

    fun isTemporarilyAllowed(packageName: String): Boolean =
        getTempAllowedUntil(packageName) > System.currentTimeMillis()

    fun allowOnce(packageName: String, appName: String) {
        prefs.edit()
            .putString(KEY_ALLOW_ONCE_PKG, packageName)
            .putLong(KEY_ALLOW_ONCE_UNTIL, System.currentTimeMillis() + 30_000L)
            .remove(KEY_DENIED_PREFIX + packageName)
            .apply()
        addActivity("Allowed $appName once from lock prompt")
    }

    fun isAllowedOnceActive(packageName: String): Boolean {
        val allowedPkg = prefs.getString(KEY_ALLOW_ONCE_PKG, null)
        val until = prefs.getLong(KEY_ALLOW_ONCE_UNTIL, 0L)
        return allowedPkg == packageName && until > System.currentTimeMillis()
    }

    fun clearAllowOnceIfDifferent(currentForegroundPackage: String) {
        val allowedPkg = prefs.getString(KEY_ALLOW_ONCE_PKG, null)
        if (allowedPkg != null && allowedPkg != currentForegroundPackage) {
            prefs.edit()
                .remove(KEY_ALLOW_ONCE_PKG)
                .remove(KEY_ALLOW_ONCE_UNTIL)
                .apply()
        }
    }

    fun allowFor15Minutes(packageName: String, appName: String) {
        val expiresAt = System.currentTimeMillis() + 15L * 60L * 1000L
        prefs.edit()
            .putLong(KEY_TEMP_PREFIX + packageName, expiresAt)
            .remove(KEY_DENIED_PREFIX + packageName)
            .apply()
        addActivity("Allowed $appName for 15 minutes")
    }

    fun markDenied(packageName: String, appName: String) {
        prefs.edit()
            .putBoolean(KEY_DENIED_PREFIX + packageName, true)
            .remove(KEY_TEMP_PREFIX + packageName)
            .remove(KEY_ALLOW_ONCE_PKG)
            .apply()
        addActivity("Denied launch of $appName")
    }

    fun getBackgroundBlocksCount(packageName: String): Int =
        prefs.getInt(KEY_BG_COUNT_PREFIX + packageName, 0)

    fun recordBackgroundBlock(packageName: String, appName: String) {
        val nextCount = getBackgroundBlocksCount(packageName) + 1
        prefs.edit()
            .putInt(KEY_BG_COUNT_PREFIX + packageName, nextCount)
            .putLong(KEY_BG_LAST_PREFIX + packageName, System.currentTimeMillis())
            .apply()
        addActivity("Blocked in background — $appName")
    }

    fun getAllManagedBlockedPackages(): Set<String> {
        val result = mutableSetOf<String>()
        for ((key, value) in prefs.all) {
            if (key.startsWith(KEY_RULE_PREFIX) && value == AppRule.BLOCKED.name) {
                result.add(key.removePrefix(KEY_RULE_PREFIX))
            } else if (key.startsWith(KEY_DENIED_PREFIX) && value == true) {
                result.add(key.removePrefix(KEY_DENIED_PREFIX))
            }
        }
        return result
    }

    fun getActivityLog(): List<ActivityLogEntry> {
        val raw = prefs.getString(KEY_ACTIVITY_LOG, null) ?: return emptyList()
        return try {
            val arr = JSONArray(raw)
            val list = mutableListOf<ActivityLogEntry>()
            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                list.add(
                    ActivityLogEntry(
                        timestamp = obj.optLong("t", System.currentTimeMillis()),
                        message = obj.optString("m", "")
                    )
                )
            }
            list
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun addActivity(message: String) {
        val current = getActivityLog().toMutableList()
        current.add(0, ActivityLogEntry(System.currentTimeMillis(), message))
        val trimmed = current.take(MAX_ACTIVITY_EVENTS)
        val arr = JSONArray()
        for (entry in trimmed) {
            val obj = JSONObject()
            obj.put("t", entry.timestamp)
            obj.put("m", entry.message)
            arr.put(obj)
        }
        prefs.edit().putString(KEY_ACTIVITY_LOG, arr.toString()).apply()
    }

    fun clearActivity() {
        prefs.edit().remove(KEY_ACTIVITY_LOG).apply()
    }

    companion object {
        private const val PREFS_NAME = "app_control_prefs_v1"
        private const val KEY_PIN = "security_pin"
        private const val KEY_MASTER_ENABLED = "master_enabled"
        private const val KEY_BG_MONITOR = "bg_monitor_enabled"
        private const val KEY_ACTIVITY_LOG = "activity_log_json"
        private const val KEY_RULE_PREFIX = "rule_"
        private const val KEY_TEMP_PREFIX = "temp_"
        private const val KEY_DENIED_PREFIX = "denied_"
        private const val KEY_BG_COUNT_PREFIX = "bg_count_"
        private const val KEY_BG_LAST_PREFIX = "bg_last_"
        private const val KEY_ALLOW_ONCE_PKG = "allow_once_pkg"
        private const val KEY_ALLOW_ONCE_UNTIL = "allow_once_until"
        private const val MAX_ACTIVITY_EVENTS = 10
    }
}
