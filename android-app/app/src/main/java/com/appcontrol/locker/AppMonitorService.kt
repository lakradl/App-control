package com.appcontrol.locker

import android.accessibilityservice.AccessibilityService
import android.app.ActivityManager
import android.content.Context
import android.content.Intent
import android.view.accessibility.AccessibilityEvent

class AppMonitorService : AccessibilityService() {

    private lateinit var store: RuleStore
    private var lastPromptPackage: String? = null
    private var lastPromptTime: Long = 0L

    override fun onServiceConnected() {
        super.onServiceConnected()
        store = RuleStore(this)
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null || event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            return
        }
        val pkg = event.packageName?.toString() ?: return

        // Ignore App Control itself and core Android system UI
        if (pkg == packageName || pkg == "com.android.systemui" || pkg == "android") {
            return
        }

        if (!::store.isInitialized) {
            store = RuleStore(this)
        }

        store.clearAllowOnceIfDifferent(pkg)

        if (!store.isMasterEnabled()) {
            return
        }

        val rule = store.getRule(pkg)
        if (rule == AppRule.ALWAYS_ALLOW) {
            return
        }

        if (store.isTemporarilyAllowed(pkg) || store.isAllowedOnceActive(pkg)) {
            return
        }

        val now = System.currentTimeMillis()
        if (pkg == lastPromptPackage && now - lastPromptTime < 1500L) {
            return
        }
        lastPromptPackage = pkg
        lastPromptTime = now

        val appName = resolveAppName(pkg)

        // Immediately request background cleanup for Blocked apps
        if (rule == AppRule.BLOCKED) {
            val am = getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
            am?.killBackgroundProcesses(pkg)
        }

        val lockIntent = Intent(this, LockOverlayActivity::class.java).apply {
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_CLEAR_TOP or
                    Intent.FLAG_ACTIVITY_SINGLE_TOP
            )
            putExtra(LockOverlayActivity.EXTRA_PACKAGE_NAME, pkg)
            putExtra(LockOverlayActivity.EXTRA_APP_NAME, appName)
            putExtra(LockOverlayActivity.EXTRA_RULE_NAME, rule.name)
        }
        startActivity(lockIntent)
    }

    override fun onInterrupt() {
        // No-op
    }

    private fun resolveAppName(pkg: String): String {
        return try {
            val info = packageManager.getApplicationInfo(pkg, 0)
            packageManager.getApplicationLabel(info).toString()
        } catch (_: Exception) {
            pkg
        }
    }
}
